import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import type { Prisma } from "@prisma/client";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { apiError, verifySameOrigin } from "@/server/http";

export const dynamic = "force-dynamic";

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("REVIEW_CANDIDATES"),
    candidateIds: z.array(z.string().min(1)).min(1).max(100),
    decision: z.enum(["APPROVED", "REJECTED", "PENDING"]),
    note: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("IMPORT_APPROVED_DRAFTS"),
  }),
  z.object({
    action: z.literal("ROLLBACK_BATCH"),
  }),
]);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  if (!canManageProcurement(actor.globalRole)) {
    return apiError("FORBIDDEN", "Procurement staff role required.", 403);
  }
  const { id } = await context.params;
  const batch = await prisma.importBatch.findUnique({
    where: { id },
    include: {
      candidates: { orderBy: [{ status: "asc" }, { categorySlug: "asc" }, { externalKey: "asc" }] },
      approvalEvents: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  });
  if (!batch) return apiError("NOT_FOUND", "Import batch not found.", 404);
  return NextResponse.json({ batch }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  if (!canManageProcurement(actor.globalRole)) {
    return apiError("FORBIDDEN", "Procurement staff role required.", 403);
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) return apiError("INVALID_INPUT", "Invalid action payload.", 422);

  const batch = await prisma.importBatch.findUnique({ where: { id } });
  if (!batch) return apiError("NOT_FOUND", "Import batch not found.", 404);

  if (parsed.data.action === "REVIEW_CANDIDATES") {
    const { candidateIds, decision, note } = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.importCandidate.updateMany({
        where: { batchId: id, id: { in: candidateIds } },
        data: {
          reviewerDecision: decision,
          reviewedById: actor.userId,
          reviewedAt: new Date(),
          reviewNote: note ?? null,
          ...(decision === "APPROVED" ? { status: "APPROVED" } : decision === "REJECTED" ? { status: "REJECTED" } : {}),
        },
      });
      await tx.importApprovalEvent.create({
        data: {
          batchId: id,
          actorId: actor.userId,
          action: `BULK_${decision}`,
          note: note ?? `Updated ${res.count} candidate(s) to ${decision}`,
          payloadJson: { candidateIds, count: res.count },
        },
      });
      return res.count;
    });
    return NextResponse.json({ ok: true, updated }, { headers: { "Cache-Control": "no-store" } });
  }

  if (parsed.data.action === "IMPORT_APPROVED_DRAFTS") {
    if (process.env.APP_ENV === "production") {
      return apiError("FORBIDDEN_ENV", "Automatic draft promotion from staging batch is blocked when APP_ENV=production.", 403);
    }
    const candidates = await prisma.importCandidate.findMany({
      where: { batchId: id, reviewerDecision: "APPROVED", importedVariantId: null },
    });

    const outcome = await prisma.$transaction(async (tx) => {
      let imported = 0;
      let skipped = 0;
      for (const c of candidates) {
        const media = (c.mediaJson as { status?: string } | null) ?? null;
        if (media?.status !== "APPROVED") {
          skipped++;
          continue;
        }
        const cat = await tx.category.findUnique({ where: { slug: c.categorySlug } });
        if (!cat) {
          skipped++;
          continue;
        }
        const gen = (c.generatedJson as {
          titleEn?: string;
          titleTa?: string;
          summaryEn?: string;
          summaryTa?: string;
          variantLabelEn?: string;
          variantLabelTa?: string;
        } | null) ?? {};
        const slug = `draft-${c.variantKey.replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 72)}`;
        const sku = `IMP-${crypto.createHash("sha1").update(c.variantKey).digest("hex").slice(0, 10).toUpperCase()}`;

        const existingVariant = await tx.variant.findUnique({ where: { sku } });
        if (existingVariant) {
          skipped++;
          continue;
        }

        const prod = await tx.product.create({
          data: {
            slug,
            categoryId: cat.id,
            nameEn: gen.titleEn || c.productFamily || sku,
            nameTa: gen.titleTa || c.productFamily || sku,
            summaryEn: gen.summaryEn || "",
            summaryTa: gen.summaryTa || "",
            grade: c.grade,
            specsJson: (c.rawSpecsJson as Prisma.InputJsonValue) ?? {},
            isDemo: c.isFixture,
            active: false, // Draft only — never publish automatically
          },
        });
        const variant = await tx.variant.create({
          data: {
            sku,
            productId: prod.id,
            labelEn: gen.variantLabelEn || c.grade || sku,
            labelTa: gen.variantLabelTa || c.grade || sku,
            unit: c.sellingUnit || "nos",
            baseUnit: c.baseUnit || c.sellingUnit || "nos",
            minQty: "1",
            stepQty: "1",
            defaultMode: "RFQ", // Missing selling price -> RFQ only (never ₹0!)
            isDemo: c.isFixture,
            active: false,
          },
        });
        await tx.importCandidate.update({
          where: { id: c.id },
          data: {
            status: "IMPORTED",
            importedProductId: prod.id,
            importedVariantId: variant.id,
            importedProductStamp: prod.updatedAt,
            importedVariantStamp: variant.updatedAt,
          },
        });
        imported++;
      }
      await tx.importBatch.update({
        where: { id },
        data: { status: imported > 0 ? "IMPORTED" : "PARTIAL", appliedAt: new Date() },
      });
      await tx.importApprovalEvent.create({
        data: {
          batchId: id,
          actorId: actor.userId,
          action: "BATCH_IMPORTED_DRAFTS",
          note: `Imported ${imported} draft product(s); skipped ${skipped}.`,
          payloadJson: { imported, skipped },
        },
      });
      return { imported, skipped };
    });
    return NextResponse.json({ ok: true, ...outcome }, { headers: { "Cache-Control": "no-store" } });
  }

  // ROLLBACK_BATCH (preserves any product manually edited after import)
  const outcome = await prisma.$transaction(async (tx) => {
    const importedRows = await tx.importCandidate.findMany({
      where: { batchId: id, importedProductId: { not: null } },
    });
    let removed = 0;
    let preserved = 0;
    for (const c of importedRows) {
      if (!c.importedProductId) continue;
      const prod = await tx.product.findUnique({ where: { id: c.importedProductId } });
      if (!prod) continue;
      if (c.importedProductStamp && prod.updatedAt.getTime() !== c.importedProductStamp.getTime()) {
        preserved++;
        continue;
      }
      await tx.product.delete({ where: { id: prod.id } });
      await tx.importCandidate.update({
        where: { id: c.id },
        data: { status: "ROLLED_BACK", importedProductId: null, importedVariantId: null },
      });
      removed++;
    }
    await tx.importBatch.update({
      where: { id },
      data: { status: "ROLLED_BACK", rolledBackAt: new Date() },
    });
    await tx.importApprovalEvent.create({
      data: {
        batchId: id,
        actorId: actor.userId,
        action: "BATCH_ROLLED_BACK",
        note: `Removed ${removed} unmodified draft(s); preserved ${preserved} manually edited item(s).`,
        payloadJson: { removed, preserved },
      },
    });
    return { removed, preserved };
  });
  return NextResponse.json({ ok: true, ...outcome }, { headers: { "Cache-Control": "no-store" } });
}
