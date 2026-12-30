import Decimal from "decimal.js";
import { prisma } from "@/server/db";
import { makeReference } from "@/server/http";
import { serverEnv } from "@/server/env";
import type { ActorContext } from "@/server/context";

/**
 * Record partial or full delivery movement against an order (B10: no duplicate or over-receipt).
 */
export async function recordDeliveryMovement(params: {
  staffActor: ActorContext;
  orderId: string;
  dispatchRef?: string;
  vehicleNo?: string;
  notes?: string;
  lines: { orderLineId: string; qtyDelivered: string; measuredNote?: string }[];
}) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: params.orderId },
      include: { lines: true },
    });
    if (!order) {
      return { ok: false as const, code: "NOT_FOUND", message: "Order not found.", status: 404 };
    }
    if (order.status === "CANCELLED" || order.status === "CLOSED") {
      return { ok: false as const, code: "INVALID_STATE", message: "Cannot record delivery on closed/cancelled order.", status: 409 };
    }

    const lineMap = new Map(order.lines.map((l) => [l.id, l]));
    for (const entry of params.lines) {
      const ol = lineMap.get(entry.orderLineId);
      if (!ol) {
        return { ok: false as const, code: "LINE_NOT_FOUND", message: "Order line not found.", status: 404 };
      }
      const addQty = new Decimal(entry.qtyDelivered);
      const ordered = new Decimal(ol.qtyOrdered.toString());
      const already = new Decimal(ol.qtyDelivered.toString());
      if (!addQty.isFinite() || addQty.lte(0)) {
        return { ok: false as const, code: "INVALID_QUANTITY", message: "Delivered quantity must be positive.", status: 422 };
      }
      if (already.plus(addQty).gt(ordered)) {
        return {
          ok: false as const,
          code: "OVER_RECEIPT",
          message: `${ol.skuSnapshot}: Cannot receive ${addQty.toString()} — only ${ordered.minus(already).toString()} ${ol.unit} remaining.`,
          status: 409,
        };
      }
    }

    const deliveryRef = makeReference("DLV");
    const delivery = await tx.delivery.create({
      data: {
        orderId: order.id,
        reference: deliveryRef,
        dispatchRef: params.dispatchRef ?? null,
        vehicleNo: params.vehicleNo ?? null,
        notes: params.notes ?? null,
        status: "DELIVERED",
        dispatchedAt: new Date(),
        receivedAt: new Date(),
        recordedById: params.staffActor.userId,
        lines: {
          create: params.lines.map((l) => ({
            orderLineId: l.orderLineId,
            qtyDelivered: l.qtyDelivered,
            measuredNote: l.measuredNote ?? null,
          })),
        },
      },
    });

    for (const entry of params.lines) {
      const ol = lineMap.get(entry.orderLineId)!;
      const newTotal = new Decimal(ol.qtyDelivered.toString()).plus(entry.qtyDelivered);
      await tx.orderLine.update({
        where: { id: ol.id },
        data: { qtyDelivered: newTotal.toString() },
      });
    }

    // Recompute overall order delivery status
    const refreshedLines = await tx.orderLine.findMany({ where: { orderId: order.id } });
    const allDelivered = refreshedLines.every((l) =>
      new Decimal(l.qtyDelivered.toString()).gte(l.qtyOrdered.toString()),
    );
    const anyDelivered = refreshedLines.some((l) => new Decimal(l.qtyDelivered.toString()).gt(0));
    const nextStatus = allDelivered ? "DELIVERED" : anyDelivered ? "PARTIALLY_DELIVERED" : order.status;

    await tx.order.update({
      where: { id: order.id },
      data: { status: nextStatus, version: { increment: 1 } },
    });

    await tx.auditEvent.create({
      data: {
        actorId: params.staffActor.userId,
        organisationId: order.organisationId,
        action: "DELIVERY_RECORDED",
        entityType: "Order",
        entityId: order.id,
        summary: `Delivery ${deliveryRef} recorded — status now ${nextStatus}.`,
      },
    });

    await tx.outboxEvent.create({
      data: {
        eventId: `evt_${delivery.id}_received`,
        eventType: "delivery.received.v1",
        aggregateType: "Delivery",
        aggregateId: delivery.id,
        status: serverEnv.enableCivilTracker ? "PENDING" : "DISABLED",
        payloadJson: { orderRef: order.reference, deliveryRef, nextStatus },
      },
    });

    return { ok: true as const, delivery, nextStatus };
  });
}

export interface CsvImportRow {
  rowNo: number;
  sku: string;
  unitPricePaise: string;
  freightPaise: string;
  taxPercent: string;
  stockQty: string;
  valid: boolean;
  errors: string[];
}

/**
 * Validates CSV bulk price/stock preview rows strictly BEFORE any DB mutation (B17).
 * Rejects duplicate SKUs, negative/non-numeric numbers, and formula injection prefixes.
 */
export function parseAndValidateCatalogCsv(csvText: string): {
  rows: CsvImportRow[];
  hasErrors: boolean;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return { rows: [], hasErrors: true };
  }

  const seenSkus = new Set<string>();
  const rows: CsvImportRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const raw = lines[i]!.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const [sku = "", unitPricePaise = "", freightPaise = "", taxPercent = "", stockQty = ""] = raw;
    const errors: string[] = [];

    if (/^[=+\-@\t\r]/.test(sku) || /^[=+\-@\t\r]/.test(unitPricePaise)) {
      errors.push("Formula injection prefix detected");
    }
    if (!sku || !/^[A-Za-z0-9_-]{2,40}$/.test(sku)) {
      errors.push("Invalid SKU format");
    } else if (seenSkus.has(sku.toUpperCase())) {
      errors.push(`Duplicate SKU: ${sku}`);
    } else {
      seenSkus.add(sku.toUpperCase());
    }

    for (const [label, val] of [
      ["unitPricePaise", unitPricePaise],
      ["freightPaise", freightPaise],
      ["taxPercent", taxPercent],
      ["stockQty", stockQty],
    ] as const) {
      if (val !== "") {
        try {
          const d = new Decimal(val);
          if (!d.isFinite() || d.lt(0)) {
            errors.push(`${label} must be >= 0`);
          }
        } catch {
          errors.push(`${label} must be numeric`);
        }
      }
    }

    rows.push({
      rowNo: i + 1,
      sku,
      unitPricePaise,
      freightPaise,
      taxPercent,
      stockQty,
      valid: errors.length === 0,
      errors,
    });
  }

  return { rows, hasErrors: rows.some((r) => !r.valid) };
}
