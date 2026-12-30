import { Prisma } from "@prisma/client";
import Decimal from "decimal.js";
import { prisma } from "@/server/db";
import { serverEnv } from "@/server/env";
import { calculateLinePrice, validateQuantity } from "@/modules/pricing/domain/money";
import { hashPayload, makeReference } from "@/server/http";
import type { ActorContext } from "@/server/context";

export interface CartReviewItemInput {
  variantId: string;
  qty: string;
}

export interface ReviewedDirectLine {
  variantId: string;
  sku: string;
  productName: string;
  variantLabel: string;
  unit: string;
  qty: string;
  unitRatePaise: string;
  offerVersion: number;
  taxBasis: "EXCLUSIVE" | "INCLUSIVE";
  taxPercent: string;
  freightPaise: number;
  loadingPaise: number;
  unloadingPaise: number;
  lineNetPaise: number;
  lineTaxPaise: number;
  includedTaxPaise: number;
  lineTotalPaise: number;
  sellerId: string;
  sellerName: string;
  codAllowed: boolean;
}

export interface ReviewedRfqLine {
  variantId: string;
  sku: string;
  productName: string;
  variantLabel: string;
  unit: string;
  qty: string;
  reason: string;
}

export interface CartReviewSummary {
  reviewId: string;
  pinCode: string;
  zoneId: string;
  zoneName: string;
  directLines: ReviewedDirectLine[];
  rfqLines: ReviewedRfqLine[];
  errors: { variantId: string; sku: string; code: string; message: string }[];
  itemsSubtotalPaise: number;
  freightPaise: number;
  loadingPaise: number;
  unloadingPaise: number;
  taxPaise: number;
  includedTaxPaise: number;
  totalPaise: number;
  codAllowed: boolean;
  expiresAt: string;
}

/**
 * Computes authoritative server-side pricing for a buyer's basket against a target Chennai PIN.
 * Separates Direct Order items and RFQ items cleanly. Unpriced items are NEVER billed as ₹0.
 * Persists a short-lived CartReview snapshot (15 min) for tamper-evident checkout.
 */
export async function reviewCartForSite(params: {
  actor: ActorContext;
  siteId: string;
  slotId?: string | null;
  items: CartReviewItemInput[];
}): Promise<{ ok: true; review: CartReviewSummary } | { ok: false; code: string; message: string; status: number }> {
  if (params.items.length === 0) {
    return { ok: false, code: "EMPTY_CART", message: "Add at least one item to review.", status: 422 };
  }

  const site = await prisma.site.findFirst({
    where: {
      id: params.siteId,
      organisationId: params.actor.organisationId,
      active: true,
    },
    include: { zone: true },
  });
  if (!site) {
    return { ok: false, code: "SITE_NOT_FOUND", message: "Selected site not found in your workspace.", status: 404 };
  }

  const zp = await prisma.zonePin.findUnique({
    where: { pinCode: site.pinCode },
    include: { zone: true },
  });
  if (!zp || !zp.active || !zp.zone.active) {
    return {
      ok: false,
      code: "SITE_UNSUPPORTED",
      message: `PIN ${site.pinCode} is currently outside Chennai delivery coverage. You may submit an enquiry/RFQ instead.`,
      status: 422,
    };
  }

  const variantIds = [...new Set(params.items.map((i) => i.variantId))];
  const variants = await prisma.variant.findMany({
    where: {
      id: { in: variantIds },
      active: true,
      ...(serverEnv.enableDemoData ? {} : { isDemo: false }),
    },
    include: {
      product: true,
      offers: {
        where: {
          zoneId: zp.zoneId,
          active: true,
          ...(serverEnv.enableDemoData ? {} : { isDemo: false }),
        },
        orderBy: { version: "desc" },
        take: 1,
        include: { seller: true },
      },
      stockItems: {
        where: { zoneId: zp.zoneId },
        take: 1,
      },
    },
  });

  const variantMap = new Map(variants.map((v) => [v.id, v]));
  const directLines: ReviewedDirectLine[] = [];
  const rfqLines: ReviewedRfqLine[] = [];
  const errors: CartReviewSummary["errors"] = [];

  for (const reqItem of params.items) {
    const v = variantMap.get(reqItem.variantId);
    if (!v) {
      errors.push({
        variantId: reqItem.variantId,
        sku: "UNKNOWN",
        code: "NOT_FOUND",
        message: "Product variant is no longer available.",
      });
      continue;
    }

    const offer = v.offers[0];
    const minStr = offer ? offer.minQty.toString() : v.minQty.toString();
    const stepStr = offer ? offer.stepQty.toString() : v.stepQty.toString();

    const qtyCheck = validateQuantity(reqItem.qty, minStr, stepStr);
    if (!qtyCheck.ok) {
      errors.push({
        variantId: v.id,
        sku: v.sku,
        code: qtyCheck.code,
        message: `${v.product.nameEn} (${v.sku}): ${qtyCheck.message}`,
      });
      continue;
    }

    const expired = !offer || offer.validUntil.getTime() < Date.now();
    if (
      expired ||
      offer.mode === "RFQ" ||
      offer.unitPricePaise === null ||
      offer.freightPaise === null ||
      offer.taxBasis === "UNKNOWN" ||
      offer.taxPercent === null
    ) {
      rfqLines.push({
        variantId: v.id,
        sku: v.sku,
        productName: v.product.nameEn,
        variantLabel: v.labelEn,
        unit: v.unit,
        qty: qtyCheck.qty.toString(),
        reason: expired ? "Active offer expired — requires fresh quote" : "Delivered rate or freight quoted per site",
      });
      continue;
    }

    const stock = v.stockItems[0];
    if (!stock || new Decimal(stock.availableQty.toString()).lt(qtyCheck.qty)) {
      errors.push({
        variantId: v.id,
        sku: v.sku,
        code: "OUT_OF_STOCK",
        message: `${v.product.nameEn} (${v.sku}): Only ${stock?.availableQty.toString() ?? "0"} ${v.unit} available in ${zp.zone.nameEn}.`,
      });
      continue;
    }

    const calc = calculateLinePrice({
      qty: qtyCheck.qty.toString(),
      minQty: minStr,
      stepQty: stepStr,
      unitPaise: offer.unitPricePaise.toString(),
      taxBasis: offer.taxBasis,
      taxPercent: offer.taxPercent.toString(),
      freightInclusivePaise: offer.freightPaise,
      loadingPaise: offer.loadingPaise,
      unloadingPaise: offer.unloadingPaise,
    });

    if (!calc.ok) {
      rfqLines.push({
        variantId: v.id,
        sku: v.sku,
        productName: v.product.nameEn,
        variantLabel: v.labelEn,
        unit: v.unit,
        qty: qtyCheck.qty.toString(),
        reason: calc.message,
      });
      continue;
    }

    directLines.push({
      variantId: v.id,
      sku: v.sku,
      productName: v.product.nameEn,
      variantLabel: v.labelEn,
      unit: v.unit,
      qty: qtyCheck.qty.toString(),
      unitRatePaise: offer.unitPricePaise.toString(),
      offerVersion: offer.version,
      taxBasis: offer.taxBasis,
      taxPercent: offer.taxPercent.toString(),
      freightPaise: calc.freightPaise,
      loadingPaise: calc.loadingPaise,
      unloadingPaise: calc.unloadingPaise,
      lineNetPaise: calc.netPaise,
      lineTaxPaise: calc.taxPaise,
      includedTaxPaise: calc.includedTaxPaise,
      lineTotalPaise: calc.totalPaise,
      sellerId: offer.sellerId,
      sellerName: offer.seller.legalName,
      codAllowed: offer.codAllowed,
    });
  }

  const itemsSubtotalPaise = directLines.reduce((s, l) => s + l.lineNetPaise, 0);
  const freightPaise = directLines.reduce((s, l) => s + l.freightPaise, 0);
  const loadingPaise = directLines.reduce((s, l) => s + l.loadingPaise, 0);
  const unloadingPaise = directLines.reduce((s, l) => s + l.unloadingPaise, 0);
  const taxPaise = directLines.reduce((s, l) => s + l.lineTaxPaise, 0);
  const includedTaxPaise = directLines.reduce((s, l) => s + l.includedTaxPaise, 0);
  const totalPaise = directLines.reduce((s, l) => s + l.lineTotalPaise, 0);
  const codAllowed =
    directLines.length > 0 &&
    directLines.every((l) => l.codAllowed) &&
    (zp.codMaxPaise === null || totalPaise <= zp.codMaxPaise);

  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  const snapshot: Omit<CartReviewSummary, "reviewId"> = {
    pinCode: site.pinCode,
    zoneId: zp.zoneId,
    zoneName: zp.zone.nameEn,
    directLines,
    rfqLines,
    errors,
    itemsSubtotalPaise,
    freightPaise,
    loadingPaise,
    unloadingPaise,
    taxPaise,
    includedTaxPaise,
    totalPaise,
    codAllowed,
    expiresAt: expiresAt.toISOString(),
  };

  const saved = await prisma.cartReview.create({
    data: {
      organisationId: params.actor.organisationId,
      userId: params.actor.userId,
      siteId: site.id,
      pinCode: site.pinCode,
      slotId: params.slotId ?? null,
      snapshotJson: snapshot as unknown as Prisma.InputJsonValue,
      totalPaise,
      expiresAt,
    },
  });

  return {
    ok: true,
    review: {
      reviewId: saved.id,
      ...snapshot,
    },
  };
}

/**
 * Transactional, idempotent, race-safe order placement from a validated CartReview.
 * Handles:
 * - Idempotency replay (B06)
 * - Price/freight/offer-version change detection => PRICE_CHANGED conflict (B05)
 * - Conditional atomic stock decrement => no negative stock under concurrent checkout (B07)
 * - AuditEvent + OutboxEvent (disabled when Civil Tracker flag off)
 */
export async function placeDirectOrder(params: {
  actor: ActorContext;
  reviewId: string;
  siteId: string;
  paymentMethod: "COD" | "OFFLINE_PENDING";
  slotLabel?: string | null;
  idempotencyKey: string;
}) {
  const reqHash = hashPayload({
    reviewId: params.reviewId,
    siteId: params.siteId,
    paymentMethod: params.paymentMethod,
  });

  // Check idempotency BEFORE creating a new order
  const existingIdem = await prisma.idempotencyRecord.findUnique({
    where: {
      actorId_organisationId_operation_key: {
        actorId: params.actor.userId,
        organisationId: params.actor.organisationId,
        operation: "PLACE_ORDER",
        key: params.idempotencyKey,
      },
    },
  });

  if (existingIdem) {
    if (existingIdem.requestHash !== reqHash) {
      return {
        ok: false as const,
        code: "ALREADY_PROCESSED",
        message: "Idempotency key was already used with different request details.",
        status: 409,
      };
    }
    return {
      ok: true as const,
      replayed: true,
      data: existingIdem.responseJson as {
        orderId: string;
        reference: string;
        totalPaise: number;
        status: string;
        paymentStatus: string;
      },
    };
  }

  return prisma.$transaction(async (tx) => {
    const review = await tx.cartReview.findFirst({
      where: {
        id: params.reviewId,
        organisationId: params.actor.organisationId,
        userId: params.actor.userId,
        siteId: params.siteId,
      },
    });
    if (!review) {
      return { ok: false as const, code: "REVIEW_NOT_FOUND", message: "Price review not found.", status: 404 };
    }
    if (review.consumedAt) {
      return { ok: false as const, code: "ALREADY_PROCESSED", message: "This review has already been submitted.", status: 409 };
    }
    if (review.expiresAt.getTime() < Date.now()) {
      return { ok: false as const, code: "PRICE_CHANGED", message: "Price review expired. Please review updated rates.", status: 409 };
    }

    const site = await tx.site.findFirst({
      where: { id: params.siteId, organisationId: params.actor.organisationId, active: true },
    });
    if (!site || site.pinCode !== review.pinCode) {
      return { ok: false as const, code: "SITE_UNSUPPORTED", message: "Site PIN changed since review. Please re-review.", status: 409 };
    }

    const snapshot = review.snapshotJson as unknown as CartReviewSummary;
    if (!snapshot.directLines || snapshot.directLines.length === 0) {
      return { ok: false as const, code: "NO_DIRECT_ITEMS", message: "No priced items available to order.", status: 422 };
    }
    if (snapshot.errors && snapshot.errors.length > 0) {
      return { ok: false as const, code: "INVALID_CART", message: "Resolve cart errors before placing order.", status: 422 };
    }
    if (params.paymentMethod === "COD" && !snapshot.codAllowed) {
      return { ok: false as const, code: "COD_NOT_ALLOWED", message: "Cash on delivery is not eligible for this order.", status: 422 };
    }

    // Revalidate EVERY line against current DB OfferRevision AND lock StockItems in deterministic order!
    const sortedLines = [...snapshot.directLines].sort((a, b) => a.variantId.localeCompare(b.variantId));
    for (const line of sortedLines) {
      const currentOffer = await tx.offerRevision.findFirst({
        where: {
          variantId: line.variantId,
          zoneId: snapshot.zoneId,
          active: true,
        },
        orderBy: { version: "desc" },
      });
      if (
        !currentOffer ||
        currentOffer.validUntil.getTime() < Date.now() ||
        currentOffer.version !== line.offerVersion ||
        currentOffer.unitPricePaise?.toString() !== line.unitRatePaise ||
        currentOffer.freightPaise !== line.freightPaise ||
        currentOffer.loadingPaise !== line.loadingPaise ||
        currentOffer.unloadingPaise !== line.unloadingPaise ||
        currentOffer.taxPercent?.toString() !== line.taxPercent
      ) {
        return {
          ok: false as const,
          code: "PRICE_CHANGED",
          message: `Price or freight for ${line.sku} changed since review. Please confirm the updated quote.`,
          status: 409,
        };
      }

      // Atomic conditional stock decrement (B07: prevents overselling & negative stock under concurrency!)
      const affected = await tx.$executeRaw`
        UPDATE "StockItem"
        SET "availableQty" = "availableQty" - ${line.qty}::numeric,
            "reservedQty" = "reservedQty" + ${line.qty}::numeric,
            "status" = CASE
              WHEN ("availableQty" - ${line.qty}::numeric) <= 0 THEN 'OUT_OF_STOCK'::"StockStatus"
              WHEN ("availableQty" - ${line.qty}::numeric) <= 20 THEN 'LOW_STOCK'::"StockStatus"
              ELSE 'IN_STOCK'::"StockStatus"
            END,
            "updatedAt" = NOW()
        WHERE "variantId" = ${line.variantId}
          AND "zoneId" = ${snapshot.zoneId}
          AND "availableQty" >= ${line.qty}::numeric
      `;
      if (Number(affected) !== 1) {
        return {
          ok: false as const,
          code: "OUT_OF_STOCK",
          message: `Insufficient stock remaining for ${line.productName} (${line.sku}).`,
          status: 409,
        };
      }
    }

    const reference = makeReference("BGS");
    const firstSellerId = sortedLines[0]!.sellerId;
    const addressSnapshot = [site.label, site.addressLine1, site.addressLine2, site.landmark, site.locality, site.city, site.pinCode]
      .filter(Boolean)
      .join(", ");

    const order = await tx.order.create({
      data: {
        reference,
        organisationId: params.actor.organisationId,
        siteId: site.id,
        placedById: params.actor.userId,
        sellerId: firstSellerId,
        sourceType: "DIRECT",
        cartReviewId: review.id,
        status: "PLACED",
        paymentStatus: "UNPAID",
        paymentMethod: params.paymentMethod,
        pinCodeSnapshot: site.pinCode,
        addressSnapshot,
        slotLabelSnapshot: params.slotLabel ?? null,
        itemsSubtotalPaise: snapshot.itemsSubtotalPaise,
        discountPaise: 0,
        freightPaise: snapshot.freightPaise,
        loadingPaise: snapshot.loadingPaise,
        unloadingPaise: snapshot.unloadingPaise,
        taxPaise: snapshot.taxPaise,
        totalPaise: snapshot.totalPaise,
        termsSnapshotJson: snapshot as unknown as Prisma.InputJsonValue,
        isDemo: serverEnv.enableDemoData,
        lines: {
          create: sortedLines.map((l) => ({
            variantId: l.variantId,
            skuSnapshot: l.sku,
            nameSnapshot: `${l.productName} — ${l.variantLabel}`,
            unit: l.unit,
            qtyOrdered: l.qty,
            qtyDelivered: "0",
            unitRatePaise: l.unitRatePaise,
            discountPaise: 0,
            taxBasis: l.taxBasis,
            taxPercent: l.taxPercent,
            lineNetPaise: l.lineNetPaise,
            lineTaxPaise: l.lineTaxPaise,
            lineTotalPaise: l.lineTotalPaise,
          })),
        },
        charges: {
          create: [
            ...(snapshot.freightPaise > 0
              ? [{ kind: "FREIGHT" as const, label: "Delivery freight", amountPaise: snapshot.freightPaise, taxPercent: "0", taxPaise: 0, totalPaise: snapshot.freightPaise }]
              : []),
            ...(snapshot.loadingPaise > 0
              ? [{ kind: "LOADING" as const, label: "Loading charges", amountPaise: snapshot.loadingPaise, taxPercent: "0", taxPaise: 0, totalPaise: snapshot.loadingPaise }]
              : []),
            ...(snapshot.unloadingPaise > 0
              ? [{ kind: "UNLOADING" as const, label: "Unloading charges", amountPaise: snapshot.unloadingPaise, taxPercent: "0", taxPaise: 0, totalPaise: snapshot.unloadingPaise }]
              : []),
          ],
        },
      },
    });

    // Record stock movement audit rows
    for (const l of sortedLines) {
      await tx.stockMovement.create({
        data: {
          variantId: l.variantId,
          zoneId: snapshot.zoneId,
          orderId: order.id,
          deltaAvailable: `-${l.qty}`,
          deltaReserved: l.qty,
          reason: `ORDER_RESERVED:${reference}`,
          referenceKey: `reserve:${order.id}:${l.variantId}`,
          actorId: params.actor.userId,
        },
      });
    }

    // Mark review consumed
    await tx.cartReview.update({
      where: { id: review.id },
      data: { consumedAt: new Date() },
    });

    // Clear ONLY direct items from server cart if present (mixed cart keeps RFQ items intact! B04)
    const cart = await tx.cart.findUnique({
      where: {
        organisationId_userId: {
          organisationId: params.actor.organisationId,
          userId: params.actor.userId,
        },
      },
    });
    if (cart) {
      await tx.cartLine.deleteMany({
        where: {
          cartId: cart.id,
          variantId: { in: sortedLines.map((l) => l.variantId) },
        },
      });
    }

    // Audit & future Civil Tracker outbox event
    await tx.auditEvent.create({
      data: {
        actorId: params.actor.userId,
        organisationId: params.actor.organisationId,
        action: "ORDER_PLACED",
        entityType: "Order",
        entityId: order.id,
        summary: `Direct order ${reference} placed (₹${(order.totalPaise / 100).toFixed(2)}, ${params.paymentMethod}).`,
      },
    });

    await tx.outboxEvent.create({
      data: {
        eventId: `evt_${order.id}_placed`,
        eventType: "order.placed.v1",
        aggregateType: "Order",
        aggregateId: order.id,
        status: serverEnv.enableCivilTracker ? "PENDING" : "DISABLED",
        payloadJson: { orderRef: reference, totalPaise: order.totalPaise, pinCode: site.pinCode },
      },
    });

    const responseData = {
      orderId: order.id,
      reference: order.reference,
      totalPaise: order.totalPaise,
      status: order.status,
      paymentStatus: order.paymentStatus,
    };

    await tx.idempotencyRecord.create({
      data: {
        actorId: params.actor.userId,
        organisationId: params.actor.organisationId,
        operation: "PLACE_ORDER",
        key: params.idempotencyKey,
        requestHash: reqHash,
        statusCode: 201,
        responseJson: responseData,
      },
    });

    return { ok: true as const, replayed: false, data: responseData };
  });
}

/**
 * Cancel an un-dispatched order and release reserved stock EXACTLY ONCE (B18).
 */
export async function cancelOrderAndReleaseStock(params: {
  actor: ActorContext;
  orderId: string;
  reason: string;
  isStaffOverride?: boolean;
}) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: params.orderId },
      include: { lines: true, site: true },
    });
    if (!order) {
      return { ok: false as const, code: "NOT_FOUND", message: "Order not found.", status: 404 };
    }
    if (!params.isStaffOverride && order.organisationId !== params.actor.organisationId) {
      return { ok: false as const, code: "FORBIDDEN", message: "Not authorised.", status: 403 };
    }
    if (!["PLACED", "CONFIRMED", "SCHEDULED"].includes(order.status)) {
      return {
        ok: false as const,
        code: "INVALID_STATE",
        message: "Orders already dispatched or delivered cannot be automatically cancelled.",
        status: 409,
      };
    }

    const updated = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: { status: "CANCELLED", version: { increment: 1 } },
    });
    if (updated.count !== 1) {
      return { ok: false as const, code: "ALREADY_PROCESSED", message: "Order state changed concurrently.", status: 409 };
    }

    // Release reserved stock idempotently via unique referenceKey on StockMovement
    const terms = order.termsSnapshotJson as { zoneId?: string } | null;
    const zoneId = terms?.zoneId ?? order.site.zoneId;
    if (zoneId && order.sourceType === "DIRECT") {
      for (const line of order.lines) {
        if (!line.variantId) continue;
        const refKey = `release:${order.id}:${line.variantId}`;
        const exists = await tx.stockMovement.findUnique({ where: { referenceKey: refKey } });
        if (exists) continue;
        await tx.$executeRaw`
          UPDATE "StockItem"
          SET "availableQty" = "availableQty" + ${line.qtyOrdered.toString()}::numeric,
              "reservedQty" = GREATEST(0, "reservedQty" - ${line.qtyOrdered.toString()}::numeric),
              "status" = 'IN_STOCK'::"StockStatus",
              "updatedAt" = NOW()
          WHERE "variantId" = ${line.variantId} AND "zoneId" = ${zoneId}
        `;
        await tx.stockMovement.create({
          data: {
            variantId: line.variantId,
            zoneId,
            orderId: order.id,
            deltaAvailable: line.qtyOrdered.toString(),
            deltaReserved: `-${line.qtyOrdered.toString()}`,
            reason: `ORDER_CANCELLED:${order.reference}`,
            referenceKey: refKey,
            actorId: params.actor.userId,
          },
        });
      }
    }

    await tx.auditEvent.create({
      data: {
        actorId: params.actor.userId,
        organisationId: order.organisationId,
        action: "ORDER_CANCELLED",
        entityType: "Order",
        entityId: order.id,
        summary: `Order ${order.reference} cancelled. Reason: ${params.reason}`,
      },
    });

    return { ok: true as const, reference: order.reference };
  });
}
