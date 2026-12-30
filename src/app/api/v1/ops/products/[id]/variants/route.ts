import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { apiError, verifySameOrigin } from "@/server/http";

const UpdateVariantOfferSchema = z.object({
  variantId: z.string().min(1),
  zoneId: z.string().min(1),
  mode: z.enum(["DIRECT", "RFQ"]),
  unitPriceRupees: z.string().optional().nullable(),
  costRupees: z.string().optional().nullable(),
  freightRupees: z.string().optional().nullable(),
  taxBasis: z.enum(["EXCLUSIVE", "INCLUSIVE", "UNKNOWN"]),
  taxPercent: z.string().optional().nullable(),
  minQty: z.string().min(1),
  stepQty: z.string().min(1),
  stockQty: z.string().min(1),
  active: z.boolean().default(true),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  if (!canManageProcurement(actor.globalRole)) {
    return apiError("FORBIDDEN", "Procurement or Admin role required.", 403);
  }
  await context.params;

  const body = await req.json().catch(() => null);
  const parsed = UpdateVariantOfferSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid variant update.", 422);
  }
  const d = parsed.data;
  const seller = await prisma.seller.findFirst({ where: { active: true } });
  if (!seller) return apiError("SELLER_MISSING", "No active seller configured.", 500);

  const unitPricePaise = d.unitPriceRupees ? String(Math.round(Number(d.unitPriceRupees) * 100)) : null;
  const costPaise = d.costRupees ? String(Math.round(Number(d.costRupees) * 100)) : null;
  const freightPaise =
    d.freightRupees !== null && d.freightRupees !== undefined && d.freightRupees !== ""
      ? Math.round(Number(d.freightRupees) * 100)
      : null;

  await prisma.$transaction(async (tx) => {
    const variant = await tx.variant.update({
      where: { id: d.variantId },
      data: { minQty: d.minQty, stepQty: d.stepQty, defaultMode: d.mode, active: d.active },
    });

    const latest = await tx.offerRevision.findFirst({
      where: { variantId: d.variantId, zoneId: d.zoneId },
      orderBy: { version: "desc" },
    });
    const nextVersion = (latest?.version ?? 0) + 1;
    await tx.offerRevision.updateMany({
      where: { variantId: d.variantId, zoneId: d.zoneId, active: true },
      data: { active: false },
    });

    await tx.offerRevision.create({
      data: {
        variantId: d.variantId,
        zoneId: d.zoneId,
        sellerId: latest?.sellerId ?? seller.id,
        supplierId: latest?.supplierId ?? null,
        version: nextVersion,
        mode: d.mode,
        unitPricePaise,
        costPaise,
        taxBasis: d.taxBasis,
        taxPercent: d.taxPercent || null,
        freightPaise,
        minQty: d.minQty,
        stepQty: d.stepQty,
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        active: true,
        isDemo: variant.isDemo,
      },
    });

    const qtyNum = Math.max(0, Number(d.stockQty));
    await tx.stockItem.upsert({
      where: { variantId_zoneId: { variantId: d.variantId, zoneId: d.zoneId } },
      update: {
        availableQty: String(qtyNum),
        status: d.mode === "RFQ" ? "ON_REQUEST" : qtyNum <= 0 ? "OUT_OF_STOCK" : qtyNum <= 20 ? "LOW_STOCK" : "IN_STOCK",
      },
      create: {
        variantId: d.variantId,
        zoneId: d.zoneId,
        availableQty: String(qtyNum),
        reservedQty: "0",
        status: d.mode === "RFQ" ? "ON_REQUEST" : qtyNum <= 0 ? "OUT_OF_STOCK" : qtyNum <= 20 ? "LOW_STOCK" : "IN_STOCK",
      },
    });

    await tx.auditEvent.create({
      data: {
        actorId: actor.userId,
        action: "OFFER_REVISION_CREATED",
        entityType: "Variant",
        entityId: variant.id,
        summary: `Updated ${variant.sku} (${d.mode}) offer rev #${nextVersion} & stock (${qtyNum}).`,
      },
    });
  });

  return NextResponse.json({ ok: true });
}
