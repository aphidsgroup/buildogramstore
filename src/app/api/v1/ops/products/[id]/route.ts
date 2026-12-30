import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement, isStaffRole } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { normaliseSearchTerm } from "@/modules/catalog/domain/search";
import { apiError, verifySameOrigin } from "@/server/http";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  if (!isStaffRole(actor.globalRole)) return apiError("FORBIDDEN", "Staff access required.", 403);
  const { id } = await context.params;

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      media: { orderBy: { isPrimary: "desc" } },
      aliases: true,
      variants: {
        include: {
          offers: { where: { active: true }, include: { zone: true }, orderBy: { version: "desc" } },
          stockItems: { include: { zone: true } },
        },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  if (!product) return apiError("NOT_FOUND", "Product not found.", 404);
  return NextResponse.json({ product }, { headers: { "Cache-Control": "no-store" } });
}

const PatchProductSchema = z.object({
  nameEn: z.string().min(2).max(160).optional(),
  nameTa: z.string().min(1).max(160).optional(),
  summaryEn: z.string().min(2).max(1000).optional(),
  summaryTa: z.string().max(1000).optional(),
  categoryId: z.string().min(1).optional(),
  grade: z.string().max(80).nullable().optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  imageUrl: z.string().max(500).optional(),
  imagePublicId: z.string().max(200).optional(),
  aliasesText: z.string().max(1000).optional(),
  metaTitleEn: z.string().max(160).nullable().optional(),
  metaTitleTa: z.string().max(160).nullable().optional(),
  metaDescriptionEn: z.string().max(320).nullable().optional(),
  metaDescriptionTa: z.string().max(320).nullable().optional(),
  faqJson: z.array(z.object({ question: z.string(), answer: z.string() })).optional(),
  keyFactsJson: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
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
  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = PatchProductSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid product update.", 422);
  }

  const d = parsed.data;
  const updated = await prisma.$transaction(async (tx) => {
    const prod = await tx.product.update({
      where: { id },
      data: {
        ...(d.nameEn !== undefined ? { nameEn: d.nameEn } : {}),
        ...(d.nameTa !== undefined ? { nameTa: d.nameTa } : {}),
        ...(d.summaryEn !== undefined ? { summaryEn: d.summaryEn } : {}),
        ...(d.summaryTa !== undefined ? { summaryTa: d.summaryTa } : {}),
        ...(d.categoryId !== undefined ? { categoryId: d.categoryId } : {}),
        ...(d.grade !== undefined ? { grade: d.grade } : {}),
        ...(d.active !== undefined ? { active: d.active } : {}),
        ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
        ...(d.metaTitleEn !== undefined ? { metaTitleEn: d.metaTitleEn } : {}),
        ...(d.metaTitleTa !== undefined ? { metaTitleTa: d.metaTitleTa } : {}),
        ...(d.metaDescriptionEn !== undefined ? { metaDescriptionEn: d.metaDescriptionEn } : {}),
        ...(d.metaDescriptionTa !== undefined ? { metaDescriptionTa: d.metaDescriptionTa } : {}),
        ...(d.faqJson !== undefined ? { faqJson: d.faqJson as Prisma.InputJsonValue } : {}),
        ...(d.keyFactsJson !== undefined ? { keyFactsJson: d.keyFactsJson as Prisma.InputJsonValue } : {}),
      },
    });

    if (d.imageUrl && d.imageUrl.trim()) {
      await tx.mediaAsset.updateMany({ where: { productId: id }, data: { isPrimary: false } });
      await tx.mediaAsset.create({
        data: {
          productId: id,
          publicId: d.imagePublicId || `ops_img_${id}_${Date.now()}`,
          url: d.imageUrl.trim(),
          altEn: prod.nameEn,
          altTa: prod.nameTa,
          isPrimary: true,
          isDemo: prod.isDemo,
        },
      });
    }

    if (d.aliasesText !== undefined) {
      await tx.productAlias.deleteMany({ where: { productId: id } });
      const terms = d.aliasesText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (terms.length > 0) {
        await tx.productAlias.createMany({
          data: terms.map((term) => ({
            productId: id,
            term,
            normalisedTerm: normaliseSearchTerm(term),
            locale: /[\u0B80-\u0BFF]/.test(term) ? "ta" : "en",
          })),
        });
      }
    }

    await tx.auditEvent.create({
      data: {
        actorId: actor.userId,
        action: "PRODUCT_UPDATED",
        entityType: "Product",
        entityId: prod.id,
        summary: `Updated product ${prod.nameEn} (content/media/SEO/AEO/GEO).`,
      },
    });

    return prod;
  });

  return NextResponse.json({ product: updated });
}
