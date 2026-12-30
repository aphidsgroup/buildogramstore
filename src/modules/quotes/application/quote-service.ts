import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db";
import { serverEnv } from "@/server/env";
import { calculateLinePrice } from "@/modules/pricing/domain/money";
import { hashPayload, makeReference } from "@/server/http";
import type { ActorContext } from "@/server/context";

export interface CreateRfqInput {
  siteId: string;
  notes?: string;
  neededByDate?: string;
  lines: {
    variantId?: string | null;
    customName: string;
    specification?: string;
    unit: string;
    qty: string;
    notes?: string;
  }[];
}

export async function createQuoteRequest(actor: ActorContext, input: CreateRfqInput) {
  if (input.lines.length === 0) {
    return { ok: false as const, code: "EMPTY_RFQ", message: "Add at least one material line.", status: 422 };
  }
  const site = await prisma.site.findFirst({
    where: { id: input.siteId, organisationId: actor.organisationId, active: true },
  });
  if (!site) {
    return { ok: false as const, code: "SITE_NOT_FOUND", message: "Delivery site not found.", status: 404 };
  }

  const reference = makeReference("RFQ");
  const rfq = await prisma.$transaction(async (tx) => {
    const created = await tx.quoteRequest.create({
      data: {
        reference,
        organisationId: actor.organisationId,
        siteId: site.id,
        requestedById: actor.userId,
        status: "SUBMITTED",
        notes: input.notes ?? null,
        neededByDate: input.neededByDate ? new Date(input.neededByDate) : null,
        lines: {
          create: input.lines.map((l) => ({
            variantId: l.variantId ?? null,
            customName: l.customName,
            specification: l.specification ?? null,
            unit: l.unit,
            qty: l.qty,
            notes: l.notes ?? null,
          })),
        },
      },
      include: { lines: true },
    });

    await tx.auditEvent.create({
      data: {
        actorId: actor.userId,
        organisationId: actor.organisationId,
        action: "RFQ_SUBMITTED",
        entityType: "QuoteRequest",
        entityId: created.id,
        summary: `Quote request ${reference} submitted with ${input.lines.length} line(s).`,
      },
    });

    await tx.outboxEvent.create({
      data: {
        eventId: `evt_${created.id}_requested`,
        eventType: "material.requested.v1",
        aggregateType: "QuoteRequest",
        aggregateId: created.id,
        status: serverEnv.enableCivilTracker ? "PENDING" : "DISABLED",
        payloadJson: { rfqRef: reference, pinCode: site.pinCode, lineCount: input.lines.length },
      },
    });

    return created;
  });

  return { ok: true as const, rfq };
}

/**
 * Staff action: issue a new immutable QuoteRevision on a CustomerQuote (superseding any prior ISSUED revision).
 */
export async function issueCustomerQuoteRevision(params: {
  staffActor: ActorContext;
  quoteRequestId: string;
  sellerId: string;
  freightPaise: number;
  loadingPaise: number;
  unloadingPaise: number;
  discountPaise: number;
  validHours: number;
  termsNote?: string;
  lines: {
    variantId?: string | null;
    skuSnapshot: string;
    nameSnapshot: string;
    unit: string;
    qty: string;
    unitRatePaise: string;
    taxBasis: "EXCLUSIVE" | "INCLUSIVE";
    taxPercent: string;
  }[];
}) {
  return prisma.$transaction(async (tx) => {
    const rfq = await tx.quoteRequest.findUnique({
      where: { id: params.quoteRequestId },
      include: { customerQuotes: true },
    });
    if (!rfq) {
      return { ok: false as const, code: "NOT_FOUND", message: "RFQ not found.", status: 404 };
    }

    let cq = rfq.customerQuotes[0];
    if (!cq) {
      cq = await tx.customerQuote.create({
        data: {
          reference: makeReference("QTE"),
          quoteRequestId: rfq.id,
          organisationId: rfq.organisationId,
          siteId: rfq.siteId,
          status: "OPEN",
          latestRevisionNo: 0,
        },
      });
    }

    const computedLines = params.lines.map((l) => {
      const calc = calculateLinePrice({
        qty: l.qty,
        minQty: "0.0001",
        stepQty: "0.0001",
        unitPaise: l.unitRatePaise,
        taxBasis: l.taxBasis,
        taxPercent: l.taxPercent,
        freightInclusivePaise: 0,
      });
      if (!calc.ok) {
        throw new Error(`Invalid quote line ${l.skuSnapshot}: ${calc.message}`);
      }
      return {
        ...l,
        lineNetPaise: calc.netPaise,
        lineTaxPaise: calc.taxPaise,
        lineTotalPaise: calc.totalPaise,
      };
    });

    const itemsSubtotalPaise = computedLines.reduce((s, l) => s + l.lineNetPaise, 0);
    const taxPaise = computedLines.reduce((s, l) => s + l.lineTaxPaise, 0);
    const rawTotal =
      computedLines.reduce((s, l) => s + l.lineTotalPaise, 0) -
      params.discountPaise +
      params.freightPaise +
      params.loadingPaise +
      params.unloadingPaise;
    const totalPaise = Math.max(0, rawTotal);

    const nextRevNo = cq.latestRevisionNo + 1;

    // Supersede all prior ISSUED revisions so buyer can only accept the latest! (B08)
    await tx.quoteRevision.updateMany({
      where: { customerQuoteId: cq.id, status: "ISSUED" },
      data: { status: "SUPERSEDED" },
    });

    const validUntil = new Date(Date.now() + params.validHours * 60 * 60 * 1000);
    const rev = await tx.quoteRevision.create({
      data: {
        customerQuoteId: cq.id,
        revisionNo: nextRevNo,
        sellerId: params.sellerId,
        status: "ISSUED",
        itemsSubtotalPaise,
        discountPaise: params.discountPaise,
        freightPaise: params.freightPaise,
        loadingPaise: params.loadingPaise,
        unloadingPaise: params.unloadingPaise,
        taxPaise,
        totalPaise,
        termsNote: params.termsNote ?? null,
        validUntil,
        issuedById: params.staffActor.userId,
        lines: {
          create: computedLines.map((l) => ({
            variantId: l.variantId ?? null,
            skuSnapshot: l.skuSnapshot,
            nameSnapshot: l.nameSnapshot,
            unit: l.unit,
            qty: l.qty,
            unitRatePaise: l.unitRatePaise,
            discountPaise: 0,
            taxBasis: l.taxBasis,
            taxPercent: l.taxPercent,
            lineNetPaise: l.lineNetPaise,
            lineTaxPaise: l.lineTaxPaise,
            lineTotalPaise: l.lineTotalPaise,
          })),
        },
      },
      include: { lines: true },
    });

    await tx.customerQuote.update({
      where: { id: cq.id },
      data: { latestRevisionNo: nextRevNo, status: "OPEN" },
    });

    await tx.quoteRequest.update({
      where: { id: rfq.id },
      data: { status: "QUOTED" },
    });

    await tx.auditEvent.create({
      data: {
        actorId: params.staffActor.userId,
        organisationId: rfq.organisationId,
        action: "QUOTE_REVISION_ISSUED",
        entityType: "CustomerQuote",
        entityId: cq.id,
        summary: `Issued ${cq.reference} Rev #${nextRevNo} total ₹${(totalPaise / 100).toFixed(2)}.`,
      },
    });

    return { ok: true as const, quote: cq, revision: rev };
  });
}

/**
 * Buyer accepts the LATEST valid quote revision — enforces exactly ONE order via unique constraint (B08).
 */
export async function acceptQuoteRevision(params: {
  actor: ActorContext;
  customerQuoteId: string;
  revisionNo: number;
  siteId: string;
  idempotencyKey: string;
}) {
  const reqHash = hashPayload({
    customerQuoteId: params.customerQuoteId,
    revisionNo: params.revisionNo,
    siteId: params.siteId,
  });

  const existingIdem = await prisma.idempotencyRecord.findUnique({
    where: {
      actorId_organisationId_operation_key: {
        actorId: params.actor.userId,
        organisationId: params.actor.organisationId,
        operation: "ACCEPT_QUOTE",
        key: params.idempotencyKey,
      },
    },
  });
  if (existingIdem) {
    if (existingIdem.requestHash !== reqHash) {
      return { ok: false as const, code: "ALREADY_PROCESSED", message: "Key reused with different payload.", status: 409 };
    }
    return { ok: true as const, replayed: true, data: existingIdem.responseJson };
  }

  return prisma.$transaction(async (tx) => {
    const cq = await tx.customerQuote.findFirst({
      where: {
        id: params.customerQuoteId,
        organisationId: params.actor.organisationId,
        siteId: params.siteId,
      },
      include: { site: true },
    });
    if (!cq) {
      return { ok: false as const, code: "NOT_FOUND", message: "Quote not found in your workspace.", status: 404 };
    }
    if (cq.status !== "OPEN") {
      return { ok: false as const, code: "ALREADY_PROCESSED", message: `Quote is already ${cq.status.toLowerCase()}.`, status: 409 };
    }
    if (cq.latestRevisionNo !== params.revisionNo) {
      return {
        ok: false as const,
        code: "PRICE_CHANGED",
        message: `A newer revision (Rev #${cq.latestRevisionNo}) has been issued. Please review it before accepting.`,
        status: 409,
      };
    }

    const rev = await tx.quoteRevision.findUnique({
      where: {
        customerQuoteId_revisionNo: {
          customerQuoteId: cq.id,
          revisionNo: params.revisionNo,
        },
      },
      include: { lines: true },
    });
    if (!rev || rev.status !== "ISSUED") {
      return { ok: false as const, code: "QUOTE_EXPIRED", message: "This quote revision is no longer active.", status: 409 };
    }
    if (rev.validUntil.getTime() < Date.now()) {
      await tx.quoteRevision.update({ where: { id: rev.id }, data: { status: "EXPIRED" } });
      await tx.customerQuote.update({ where: { id: cq.id }, data: { status: "EXPIRED" } });
      return { ok: false as const, code: "QUOTE_EXPIRED", message: "This quote has expired. Request a refreshed revision.", status: 409 };
    }

    const reference = makeReference("BGS");
    const addressSnapshot = [cq.site.label, cq.site.addressLine1, cq.site.locality, cq.site.city, cq.site.pinCode]
      .filter(Boolean)
      .join(", ");

    const order = await tx.order.create({
      data: {
        reference,
        organisationId: cq.organisationId,
        siteId: cq.siteId,
        placedById: params.actor.userId,
        sellerId: rev.sellerId,
        sourceType: "QUOTE",
        quoteRevisionId: rev.id, // UNIQUE constraint prevents duplicate order!
        status: "PLACED",
        paymentStatus: "UNPAID",
        paymentMethod: "COD",
        pinCodeSnapshot: cq.site.pinCode,
        addressSnapshot,
        itemsSubtotalPaise: rev.itemsSubtotalPaise,
        discountPaise: rev.discountPaise,
        freightPaise: rev.freightPaise,
        loadingPaise: rev.loadingPaise,
        unloadingPaise: rev.unloadingPaise,
        taxPaise: rev.taxPaise,
        totalPaise: rev.totalPaise,
        termsSnapshotJson: { quoteRef: cq.reference, revisionNo: rev.revisionNo, termsNote: rev.termsNote } as Prisma.InputJsonValue,
        isDemo: serverEnv.enableDemoData,
        lines: {
          create: rev.lines.map((l) => ({
            variantId: l.variantId,
            skuSnapshot: l.skuSnapshot,
            nameSnapshot: l.nameSnapshot,
            unit: l.unit,
            qtyOrdered: l.qty,
            qtyDelivered: "0",
            unitRatePaise: l.unitRatePaise,
            discountPaise: l.discountPaise,
            taxBasis: l.taxBasis,
            taxPercent: l.taxPercent,
            lineNetPaise: l.lineNetPaise,
            lineTaxPaise: l.lineTaxPaise,
            lineTotalPaise: l.lineTotalPaise,
          })),
        },
      },
    });

    await tx.quoteRevision.update({ where: { id: rev.id }, data: { status: "ACCEPTED" } });
    await tx.customerQuote.update({ where: { id: cq.id }, data: { status: "ACCEPTED" } });
    await tx.auditEvent.create({
      data: {
        actorId: params.actor.userId,
        organisationId: cq.organisationId,
        action: "QUOTE_ACCEPTED",
        entityType: "Order",
        entityId: order.id,
        summary: `Accepted ${cq.reference} Rev #${rev.revisionNo} as order ${reference}.`,
      },
    });

    const data = { orderId: order.id, reference: order.reference, totalPaise: order.totalPaise };
    await tx.idempotencyRecord.create({
      data: {
        actorId: params.actor.userId,
        organisationId: params.actor.organisationId,
        operation: "ACCEPT_QUOTE",
        key: params.idempotencyKey,
        requestHash: reqHash,
        statusCode: 201,
        responseJson: data,
      },
    });

    return { ok: true as const, replayed: false, data };
  });
}
