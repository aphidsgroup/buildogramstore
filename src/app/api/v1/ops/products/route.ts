import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement, isStaffRole } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { normaliseSearchTerm } from "@/modules/catalog/domain/search";
import { apiError, verifySameOrigin } from "@/server/http";

export async function GET(req: NextRequest) {
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  if (!isStaffRole(actor.globalRole)) return apiError("FORBIDDEN", "Staff access required.", 403);

  const products = await prisma.product.findMany({
    include: {
      category: { select: { id: true, nameEn: true, slug: true } },
      media: { where: { isPrimary: true }, take: 1, select: { url: true } },
      variants: {
        select: {
          id: true,
          sku: true,
          labelEn: true,
          unit: true,
          minQty: true,
          defaultMode: true,
          active: true,
        },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ products }, { headers: { "Cache-Control": "no-store" } });
}

const CreateProductSchema = z.object({
  nameEn: z.string().min(2).max(160),
  nameTa: z.string().min(1).max(160).optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(120),
  categoryId: z.string().min(1),
  grade: z.string().max(60).optional(),
  summaryEn: z.string().min(4).max(600),
  summaryTa: z.string().max(600).optional(),
  imageUrl: z.string().max(500).optional(),
  aliasesText: z.string().max(500).optional(),
  sku: z.string().regex(/^[A-Za-z0-9_-]{2,40}$/),
  variantLabelEn: z.string().min(2).max(120),
  unit: z.string().min(1).max(24),
  minQty: z.string().min(1),
  stepQty: z.string().min(1).default("1"),
  mode: z.enum(["DIRECT", "RFQ"]).default("RFQ"),
  unitPriceRupees: z.string().optional(),
  freightRupees: z.string().optional(),
  taxBasis: z.enum(["EXCLUSIVE", "INCLUSIVE", "UNKNOWN"]).default("UNKNOWN"),
  taxPercent: z.string().optional(),
  stockQty: z.string().optional(),
  isDemo: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  if (!canManageProcurement(actor.globalRole)) {
    return apiError("FORBIDDEN", "Procurement or Admin role required.", 403);
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateProductSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid product data.", 422);
  }
  const d = parsed.data;

  const seller = await prisma.seller.findFirst({ where: { active: true } });
  const zones = await prisma.zone.findMany({ where: { active: true } });
  if (!seller) return apiError("SELLER_MISSING", "Configure a seller first.", 500);

  const pricePaise =
    d.mode === "DIRECT" && d.unitPriceRupees && Number(d.unitPriceRupees) > 0
      ? String(Math.round(Number(d.unitPriceRupees) * 100))
      : null;
  const freightPaise =
    d.mode === "DIRECT" && d.freightRupees !== undefined && d.freightRupees !== ""
      ? Math.round(Number(d.freightRupees) * 100)
      : null;

  try {
    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          slug: d.slug,
          categoryId: d.categoryId,
          nameEn: d.nameEn,
          nameTa: d.nameTa?.trim() || d.nameEn,
          summaryEn: d.summaryEn,
          summaryTa: d.summaryTa?.trim() || d.summaryEn,
          grade: d.grade?.trim() || null,
          isDemo: d.isDemo,
          active: true,
        },
      });

      const imgUrl = d.imageUrl?.trim() || "/catalog/hardware.svg";
      await tx.mediaAsset.create({
        data: {
          productId: product.id,
          publicId: `ops_img_${product.id}`,
          url: imgUrl,
          altEn: d.nameEn,
          altTa: d.nameTa?.trim() || d.nameEn,
          isPrimary: true,
          isDemo: d.isDemo,
        },
      });

      const aliasList = (d.aliasesText || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (aliasList.length > 0) {
        await tx.productAlias.createMany({
          data: aliasList.map((term) => ({
            productId: product.id,
            term,
            normalisedTerm: normaliseSearchTerm(term),
            locale: /[\u0B80-\u0BFF]/.test(term) ? "ta" : "en",
          })),
        });
      }

      const variant = await tx.variant.create({
        data: {
          sku: d.sku.toUpperCase(),
          productId: product.id,
          labelEn: d.variantLabelEn,
          labelTa: d.variantLabelEn,
          unit: d.unit,
          baseUnit: d.unit,
          minQty: d.minQty,
          stepQty: d.stepQty,
          defaultMode: d.mode,
          isDemo: d.isDemo,
          active: true,
        },
      });

      const validUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      for (const z of zones) {
        await tx.offerRevision.create({
          data: {
            variantId: variant.id,
            zoneId: z.id,
            sellerId: seller.id,
            version: 1,
            mode: pricePaise !== null && freightPaise !== null ? d.mode : "RFQ",
            unitPricePaise: pricePaise,
            taxBasis: d.taxBasis,
            taxPercent: d.taxPercent || null,
            freightPaise,
            minQty: d.minQty,
            stepQty: d.stepQty,
            validUntil,
            active: true,
            isDemo: d.isDemo,
          },
        });
        const qtyNum = Number(d.stockQty || 0);
        await tx.stockItem.create({
          data: {
            variantId: variant.id,
            zoneId: z.id,
            availableQty: String(Math.max(0, qtyNum)),
            reservedQty: "0",
            status: d.mode === "RFQ" ? "ON_REQUEST" : qtyNum <= 0 ? "OUT_OF_STOCK" : qtyNum <= 20 ? "LOW_STOCK" : "IN_STOCK",
          },
        });
      }

      await tx.auditEvent.create({
        data: {
          actorId: actor.userId,
          action: "PRODUCT_CREATED",
          entityType: "Product",
          entityId: product.id,
          summary: `Created product ${d.nameEn} (${variant.sku}).`,
        },
      });

      return product;
    });
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Create failed";
    if (msg.includes("Unique constraint")) {
      return apiError("DUPLICATE", "A product with that slug or SKU already exists.", 409);
    }
    return apiError("CREATE_FAILED", msg, 500);
  }
}
