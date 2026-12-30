import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement, isStaffRole } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { apiError, verifySameOrigin } from "@/server/http";

export async function GET(req: NextRequest) {
  const actor = await getOptionalActor(req.headers);
  if (!actor || !isStaffRole(actor.globalRole)) return apiError("FORBIDDEN", "Staff required.", 403);
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({ categories }, { headers: { "Cache-Control": "no-store" } });
}

const CatSchema = z.object({
  id: z.string().optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(60),
  nameEn: z.string().min(2).max(80),
  nameTa: z.string().min(1).max(80),
  descriptionEn: z.string().max(240).default(""),
  descriptionTa: z.string().max(240).default(""),
  iconKey: z.string().default("hardware"),
  sortOrder: z.number().int().default(10),
  active: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor || !canManageProcurement(actor.globalRole)) {
    return apiError("FORBIDDEN", "Procurement or Admin role required.", 403);
  }
  const parsed = CatSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid category.", 422);

  const d = parsed.data;
  const cat = d.id
    ? await prisma.category.update({
        where: { id: d.id },
        data: { slug: d.slug, nameEn: d.nameEn, nameTa: d.nameTa, descriptionEn: d.descriptionEn, descriptionTa: d.descriptionTa, iconKey: d.iconKey, sortOrder: d.sortOrder, active: d.active },
      })
    : await prisma.category.create({
        data: { slug: d.slug, nameEn: d.nameEn, nameTa: d.nameTa, descriptionEn: d.descriptionEn, descriptionTa: d.descriptionTa, iconKey: d.iconKey, sortOrder: d.sortOrder, active: d.active },
      });

  await prisma.auditEvent.create({
    data: { actorId: actor.userId, action: d.id ? "CATEGORY_UPDATED" : "CATEGORY_CREATED", entityType: "Category", entityId: cat.id, summary: `${cat.nameEn} (${cat.slug})` },
  });
  return NextResponse.json({ category: cat }, { status: d.id ? 200 : 201 });
}
