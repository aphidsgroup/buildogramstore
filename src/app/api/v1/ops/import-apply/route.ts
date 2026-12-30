import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement } from "@/modules/orders/domain/lifecycle";
import { parseAndValidateCatalogCsv } from "@/modules/ops/application/ops-service";
import { prisma } from "@/server/db";
import { apiError, verifySameOrigin } from "@/server/http";

const ApplySchema = z.object({
  zoneCode: z.string().min(2).max(40).default("CHN-WEST"),
  csv: z.string().min(1).max(200_000),
});

/**
 * Atomic CSV bulk apply-after-preview (B17).
 * Refuses the ENTIRE batch if ANY row has validation errors (zero silent partial writes).
 * Increments OfferRevision.version safely so in-flight CartReviews detect PRICE_CHANGED.
 */
export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  if (!canManageProcurement(actor.globalRole)) {
    return apiError("FORBIDDEN", "Procurement staff role required.", 403);
  }

  const body = await req.json().catch(() => null);
  const parsed = ApplySchema.safeParse(body);
  if (!parsed.success) return apiError("INVALID_INPUT", "Provide valid zoneCode and CSV text.", 422);

  const preview = parseAndValidateCatalogCsv(parsed.data.csv);
  if (preview.rows.length === 0 || preview.hasErrors) {
    return apiError(
      "CSV_VALIDATION_FAILED",
      "Fix all CSV validation errors before applying. Zero rows were modified.",
      422,
      { rows: preview.rows },
    );
  }

  const zone = await prisma.zone.findUnique({ where: { code: parsed.data.zoneCode } });
  if (!zone) return apiError("ZONE_NOT_FOUND", `Zone ${parsed.data.zoneCode} not found.`, 404);

  const seller = await prisma.seller.findFirst({ where: { active: true } });
  if (!seller) return apiError("SELLER_MISSING", "No active seller configured.", 500);

  const result = await prisma.$transaction(async (tx) => {
    let updatedCount = 0;
    const validUntil = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    for (const row of preview.rows) {
      const variant = await tx.variant.findUnique({ where: { sku: row.sku } });
      if (!variant) {
        throw new Error(`UNKNOWN_SKU:${row.sku}`);
      }

      if (row.unitPricePaise !== "") {
        const latest = await tx.offerRevision.findFirst({
          where: { variantId: variant.id, zoneId: zone.id },
          orderBy: { version: "desc" },
        });
        const nextVersion = (latest?.version ?? 0) + 1;
        await tx.offerRevision.updateMany({
          where: { variantId: variant.id, zoneId: zone.id, active: true },
          data: { active: false },
        });
        await tx.offerRevision.create({
          data: {
            variantId: variant.id,
            zoneId: zone.id,
            sellerId: latest?.sellerId ?? seller.id,
            supplierId: latest?.supplierId ?? null,
            version: nextVersion,
            mode: "DIRECT",
            unitPricePaise: row.unitPricePaise,
            costPaise: latest?.costPaise ?? null,
            taxBasis: latest?.taxBasis && latest.taxBasis !== "UNKNOWN" ? latest.taxBasis : "EXCLUSIVE",
            taxPercent: row.taxPercent || latest?.taxPercent?.toString() || "18",
            freightPaise: row.freightPaise !== "" ? parseInt(row.freightPaise, 10) : latest?.freightPaise ?? 0,
            loadingPaise: latest?.loadingPaise ?? 0,
            unloadingPaise: latest?.unloadingPaise ?? 0,
            minQty: latest?.minQty ?? variant.minQty,
            stepQty: latest?.stepQty ?? variant.stepQty,
            expressEligible: latest?.expressEligible ?? false,
            codAllowed: latest?.codAllowed ?? true,
            validUntil,
            active: true,
            isDemo: variant.isDemo,
          },
        });
      }

      if (row.stockQty !== "") {
        const qtyNum = Number(row.stockQty);
        await tx.stockItem.upsert({
          where: { variantId_zoneId: { variantId: variant.id, zoneId: zone.id } },
          update: {
            availableQty: row.stockQty,
            status: qtyNum <= 0 ? "OUT_OF_STOCK" : qtyNum <= 20 ? "LOW_STOCK" : "IN_STOCK",
          },
          create: {
            variantId: variant.id,
            zoneId: zone.id,
            availableQty: row.stockQty,
            reservedQty: "0",
            status: qtyNum <= 0 ? "OUT_OF_STOCK" : qtyNum <= 20 ? "LOW_STOCK" : "IN_STOCK",
          },
        });
      }
      updatedCount++;
    }

    await tx.auditEvent.create({
      data: {
        actorId: actor.userId,
        action: "CSV_IMPORT_APPLIED",
        entityType: "Zone",
        entityId: zone.id,
        summary: `Applied ${updatedCount} validated CSV row(s) to zone ${zone.code}.`,
      },
    });

    return updatedCount;
  }).catch((err: Error) => {
    if (err.message.startsWith("UNKNOWN_SKU:")) {
      return { error: err.message.replace("UNKNOWN_SKU:", "") };
    }
    throw err;
  });

  if (typeof result === "object" && "error" in result) {
    return apiError("UNKNOWN_SKU", `SKU not found in catalogue: ${result.error}. Zero rows applied.`, 422);
  }

  return NextResponse.json({ applied: true, updatedCount: result }, { headers: { "Cache-Control": "no-store" } });
}
