import { describe, expect, it, afterAll } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { prisma } from "@/server/db";
import {
  cancelOrderAndReleaseStock,
  placeDirectOrder,
  reviewCartForSite,
} from "@/modules/commerce/application/commerce-service";
import {
  acceptQuoteRevision,
  createQuoteRequest,
  issueCustomerQuoteRevision,
} from "@/modules/quotes/application/quote-service";
import { recordDeliveryMovement } from "@/modules/ops/application/ops-service";
import type { ActorContext } from "@/server/context";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const eq = line.indexOf("=");
    if (eq > 0) {
      const k = line.slice(0, eq).trim();
      const v = line.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

loadEnvLocal();

const runTag = `itest_${crypto.randomBytes(4).toString("hex")}`;
const createdUserIds: string[] = [];
const createdOrgIds: string[] = [];
const createdOrderIds: string[] = [];
const createdRfqIds: string[] = [];
const createdQuoteIds: string[] = [];

afterAll(async () => {
  // Restore demo stock back to clean baseline (150 bags) if touched
  const c01 = await prisma.variant.findUnique({ where: { sku: "DEMO-C01" } });
  const west = await prisma.zone.findUnique({ where: { code: "CHN-WEST" } });
  if (c01 && west) {
    await prisma.stockItem.updateMany({
      where: { variantId: c01.id, zoneId: west.id },
      data: { availableQty: "150", reservedQty: "0", status: "IN_STOCK" },
    });
  }

  for (const oid of createdOrderIds) {
    await prisma.deliveryLine.deleteMany({ where: { delivery: { orderId: oid } } });
    await prisma.delivery.deleteMany({ where: { orderId: oid } });
    await prisma.stockMovement.deleteMany({ where: { orderId: oid } });
    await prisma.outboxEvent.deleteMany({ where: { aggregateId: oid } });
    await prisma.order.deleteMany({ where: { id: oid } });
  }
  for (const qid of createdQuoteIds) {
    await prisma.customerQuote.deleteMany({ where: { id: qid } });
  }
  for (const rid of createdRfqIds) {
    await prisma.outboxEvent.deleteMany({ where: { aggregateId: rid } });
    await prisma.quoteRequest.deleteMany({ where: { id: rid } });
  }
  for (const orgId of createdOrgIds) {
    await prisma.auditEvent.deleteMany({ where: { organisationId: orgId } });
    await prisma.idempotencyRecord.deleteMany({ where: { organisationId: orgId } });
    await prisma.cartReview.deleteMany({ where: { organisationId: orgId } });
    await prisma.organisation.deleteMany({ where: { id: orgId } });
  }
  for (const uid of createdUserIds) {
    await prisma.user.deleteMany({ where: { id: uid } });
  }
  await prisma.$disconnect();
});

async function createTestBuyer(label: string): Promise<{ actor: ActorContext; siteId: string }> {
  const user = await prisma.user.create({
    data: {
      name: `Test ${label}`,
      email: `${runTag}_${label}@example.invalid`,
      globalRole: label === "staff" ? "ADMIN" : "USER",
    },
  });
  createdUserIds.push(user.id);

  const org = await prisma.organisation.create({
    data: {
      name: `Test Org ${label}`,
      type: "PERSONAL",
      isDemo: true,
      memberships: { create: { userId: user.id, role: "OWNER" } },
    },
  });
  createdOrgIds.push(org.id);

  const zp = await prisma.zonePin.findUniqueOrThrow({ where: { pinCode: "600089" } });
  const site = await prisma.site.create({
    data: {
      organisationId: org.id,
      zoneId: zp.zoneId,
      label: `${label} Porur Site`,
      recipientName: `Test ${label}`,
      contactPhone: "9000000000",
      addressLine1: "12 Sample Street",
      locality: "Porur",
      pinCode: "600089",
      isDefault: true,
    },
  });

  return {
    actor: {
      userId: user.id,
      email: user.email,
      name: user.name,
      globalRole: user.globalRole,
      organisationId: org.id,
      organisationName: org.name,
      membershipRole: "OWNER",
    },
    siteId: site.id,
  };
}

describe("Neon PostgreSQL transactional commerce invariants", () => {
  it("supports idempotent checkout (B06), mixed cart separation (B04), partial delivery (B10), and cancel stock release (B18)", async () => {
    const buyerA = await createTestBuyer("buyerA");
    const buyerB = await createTestBuyer("buyerB");
    const staff = await createTestBuyer("staff");

    const cement = await prisma.variant.findUniqueOrThrow({ where: { sku: "DEMO-C01" } });
    const steel = await prisma.variant.findUniqueOrThrow({ where: { sku: "DEMO-S12" } });

    // Review mixed cart: 10 bags cement (DIRECT) + 500 kg steel (RFQ)
    const revRes = await reviewCartForSite({
      actor: buyerA.actor,
      siteId: buyerA.siteId,
      items: [
        { variantId: cement.id, qty: "10" },
        { variantId: steel.id, qty: "500" },
      ],
    });
    expect(revRes.ok).toBe(true);
    if (!revRes.ok) return;

    // Mixed cart separation (B04): steel must be in rfqLines, NOT billed as ₹0 in directLines!
    expect(revRes.review.directLines).toHaveLength(1);
    expect(revRes.review.rfqLines).toHaveLength(1);
    expect(revRes.review.rfqLines[0]?.sku).toBe("DEMO-S12");

    // Place order with same Idempotency-Key twice (B06)
    const idemKey = `key_${runTag}_order1`;
    const o1 = await placeDirectOrder({
      actor: buyerA.actor,
      reviewId: revRes.review.reviewId,
      siteId: buyerA.siteId,
      paymentMethod: "COD",
      idempotencyKey: idemKey,
    });
    const o2 = await placeDirectOrder({
      actor: buyerA.actor,
      reviewId: revRes.review.reviewId,
      siteId: buyerA.siteId,
      paymentMethod: "COD",
      idempotencyKey: idemKey,
    });
    expect(o1.ok && o2.ok).toBe(true);
    if (!o1.ok || !o2.ok) return;
    createdOrderIds.push(o1.data.orderId);
    expect(o2.replayed).toBe(true);
    expect(o1.data.reference).toBe(o2.data.reference);
    expect(o1.data.paymentStatus).toBe("UNPAID"); // COD starts unpaid (B18)

    // Tenant isolation check (B09): buyerB cannot cancel buyerA's order
    const forbidden = await cancelOrderAndReleaseStock({
      actor: buyerB.actor,
      orderId: o1.data.orderId,
      reason: "Unauthorized attempt",
    });
    expect(forbidden.ok).toBe(false);
    if (!forbidden.ok) expect(forbidden.status).toBe(403);

    // Partial deliveries: 6 of 10, then 4 of 10, and reject over-receipt (B10)
    const orderLines = await prisma.orderLine.findMany({ where: { orderId: o1.data.orderId } });
    const lineId = orderLines[0]!.id;

    const d1 = await recordDeliveryMovement({
      staffActor: staff.actor,
      orderId: o1.data.orderId,
      lines: [{ orderLineId: lineId, qtyDelivered: "6" }],
    });
    expect(d1.ok && d1.nextStatus === "PARTIALLY_DELIVERED").toBe(true);

    const over = await recordDeliveryMovement({
      staffActor: staff.actor,
      orderId: o1.data.orderId,
      lines: [{ orderLineId: lineId, qtyDelivered: "5" }],
    });
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.code).toBe("OVER_RECEIPT");

    const d2 = await recordDeliveryMovement({
      staffActor: staff.actor,
      orderId: o1.data.orderId,
      lines: [{ orderLineId: lineId, qtyDelivered: "4" }],
    });
    expect(d2.ok && d2.nextStatus === "DELIVERED").toBe(true);

    // RFQ -> quote Rev #1 -> supersede with Rev #2 -> reject old Rev #1 -> accept Rev #2 once (B08)
    const rfqRes = await createQuoteRequest(buyerA.actor, {
      siteId: buyerA.siteId,
      lines: [{ customName: "TMT Fe500D 12mm", unit: "kg", qty: "500" }],
    });
    expect(rfqRes.ok).toBe(true);
    if (!rfqRes.ok) return;
    createdRfqIds.push(rfqRes.rfq.id);

    const seller = await prisma.seller.findFirstOrThrow({ where: { active: true } });
    const q1 = await issueCustomerQuoteRevision({
      staffActor: staff.actor,
      quoteRequestId: rfqRes.rfq.id,
      sellerId: seller.id,
      freightPaise: 100000,
      loadingPaise: 0,
      unloadingPaise: 0,
      discountPaise: 0,
      validHours: 24,
      lines: [{ skuSnapshot: "DEMO-S12", nameSnapshot: "TMT Fe500D 12mm", unit: "kg", qty: "500", unitRatePaise: "6000", taxBasis: "EXCLUSIVE", taxPercent: "18" }],
    });
    expect(q1.ok).toBe(true);
    if (!q1.ok) return;
    createdQuoteIds.push(q1.quote.id);

    const q2 = await issueCustomerQuoteRevision({
      staffActor: staff.actor,
      quoteRequestId: rfqRes.rfq.id,
      sellerId: seller.id,
      freightPaise: 120000,
      loadingPaise: 0,
      unloadingPaise: 0,
      discountPaise: 0,
      validHours: 24,
      lines: [{ skuSnapshot: "DEMO-S12", nameSnapshot: "TMT Fe500D 12mm", unit: "kg", qty: "500", unitRatePaise: "6100", taxBasis: "EXCLUSIVE", taxPercent: "18" }],
    });
    expect(q2.ok).toBe(true);

    const staleAccept = await acceptQuoteRevision({
      actor: buyerA.actor,
      customerQuoteId: q1.quote.id,
      revisionNo: 1,
      siteId: buyerA.siteId,
      idempotencyKey: `qstale_${runTag}`,
    });
    expect(staleAccept.ok).toBe(false);
    if (!staleAccept.ok) expect(staleAccept.code).toBe("PRICE_CHANGED");

    const goodAccept = await acceptQuoteRevision({
      actor: buyerA.actor,
      customerQuoteId: q1.quote.id,
      revisionNo: 2,
      siteId: buyerA.siteId,
      idempotencyKey: `qgood_${runTag}`,
    });
    expect(goodAccept.ok).toBe(true);
    if (goodAccept.ok) {
      createdOrderIds.push((goodAccept.data as { orderId: string }).orderId);
    }
  });

  it("enforces concurrent last-unit checkout safety (B07), price-change conflict (B05), and single stock release on double cancel (B18)", async () => {
    const buyer1 = await createTestBuyer("race1");
    const buyer2 = await createTestBuyer("race2");
    const west = await prisma.zone.findUniqueOrThrow({ where: { code: "CHN-WEST" } });
    const cement = await prisma.variant.findUniqueOrThrow({ where: { sku: "DEMO-C01" } });

    // Set EXACTLY 10 bags available (1 minimum order!)
    await prisma.stockItem.update({
      where: { variantId_zoneId: { variantId: cement.id, zoneId: west.id } },
      data: { availableQty: "10", reservedQty: "0", status: "LOW_STOCK" },
    });

    const [rev1, rev2] = await Promise.all([
      reviewCartForSite({ actor: buyer1.actor, siteId: buyer1.siteId, items: [{ variantId: cement.id, qty: "10" }] }),
      reviewCartForSite({ actor: buyer2.actor, siteId: buyer2.siteId, items: [{ variantId: cement.id, qty: "10" }] }),
    ]);
    expect(rev1.ok && rev2.ok).toBe(true);
    if (!rev1.ok || !rev2.ok) return;

    // Two buyers race simultaneously for the final 10 bags (B07)
    const [r1, r2] = await Promise.all([
      placeDirectOrder({ actor: buyer1.actor, reviewId: rev1.review.reviewId, siteId: buyer1.siteId, paymentMethod: "COD", idempotencyKey: `race1_${runTag}` }),
      placeDirectOrder({ actor: buyer2.actor, reviewId: rev2.review.reviewId, siteId: buyer2.siteId, paymentMethod: "COD", idempotencyKey: `race2_${runTag}` }),
    ]);

    const winners = [r1, r2].filter((r) => r.ok);
    const losers = [r1, r2].filter((r) => !r.ok);
    expect(winners).toHaveLength(1);
    expect(losers).toHaveLength(1);
    if (!losers[0]!.ok) {
      expect(losers[0]!.code).toBe("OUT_OF_STOCK");
    }

    const winnerOrder = winners[0]!;
    if (!winnerOrder.ok) return;
    createdOrderIds.push(winnerOrder.data.orderId);

    const stockAfterRace = await prisma.stockItem.findUniqueOrThrow({
      where: { variantId_zoneId: { variantId: cement.id, zoneId: west.id } },
    });
    expect(Number(stockAfterRace.availableQty)).toBe(0); // NEVER negative!
    expect(Number(stockAfterRace.reservedQty)).toBe(10);

    // Cancel twice -> stock MUST be released EXACTLY ONCE (B18)
    const winnerActor = r1.ok ? buyer1.actor : buyer2.actor;
    const c1 = await cancelOrderAndReleaseStock({ actor: winnerActor, orderId: winnerOrder.data.orderId, reason: "Changed site schedule" });
    const c2 = await cancelOrderAndReleaseStock({ actor: winnerActor, orderId: winnerOrder.data.orderId, reason: "Duplicate cancel tap" });
    expect(c1.ok).toBe(true);
    expect(c2.ok).toBe(false);

    const stockAfterCancel = await prisma.stockItem.findUniqueOrThrow({
      where: { variantId_zoneId: { variantId: cement.id, zoneId: west.id } },
    });
    expect(Number(stockAfterCancel.availableQty)).toBe(10);
    expect(Number(stockAfterCancel.reservedQty)).toBe(0);

    // Price change conflict (B05): create review, mutate active offer freight, verify checkout rejects with PRICE_CHANGED!
    const rev3 = await reviewCartForSite({ actor: buyer1.actor, siteId: buyer1.siteId, items: [{ variantId: cement.id, qty: "10" }] });
    expect(rev3.ok).toBe(true);
    if (!rev3.ok) return;

    const origOffer = await prisma.offerRevision.findFirstOrThrow({
      where: { variantId: cement.id, zoneId: west.id, active: true },
      orderBy: { version: "desc" },
    });
    await prisma.offerRevision.update({
      where: { id: origOffer.id },
      data: { freightPaise: (origOffer.freightPaise ?? 0) + 10000 },
    });
    try {
      const staleCheckout = await placeDirectOrder({
        actor: buyer1.actor,
        reviewId: rev3.review.reviewId,
        siteId: buyer1.siteId,
        paymentMethod: "COD",
        idempotencyKey: `staleprice_${runTag}`,
      });
      expect(staleCheckout.ok).toBe(false);
      if (!staleCheckout.ok) expect(staleCheckout.code).toBe("PRICE_CHANGED");
    } finally {
      await prisma.offerRevision.update({
        where: { id: origOffer.id },
        data: { freightPaise: origOffer.freightPaise },
      });
    }
  });
});
