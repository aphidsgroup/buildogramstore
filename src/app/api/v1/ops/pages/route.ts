import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { getOptionalActor } from "@/server/context";
import { isAdminRole, isStaffRole } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { apiError, verifySameOrigin } from "@/server/http";

export async function GET(req: NextRequest) {
  const actor = await getOptionalActor(req.headers);
  if (!actor || !isStaffRole(actor.globalRole)) return apiError("FORBIDDEN", "Staff required.", 403);
  const pages = await prisma.cmsPage.findMany({ orderBy: { slug: "asc" } });
  return NextResponse.json({ pages }, { headers: { "Cache-Control": "no-store" } });
}

const PageSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(80),
  titleEn: z.string().min(2).max(160),
  titleTa: z.string().max(160).default(""),
  summaryEn: z.string().max(500).default(""),
  summaryTa: z.string().max(500).default(""),
  bodyEn: z.string().max(20000).default(""),
  bodyTa: z.string().max(20000).default(""),
  metaTitleEn: z.string().max(160).nullable().optional(),
  metaTitleTa: z.string().max(160).nullable().optional(),
  metaDescriptionEn: z.string().max(320).nullable().optional(),
  metaDescriptionTa: z.string().max(320).nullable().optional(),
  canonicalUrl: z.string().max(300).nullable().optional(),
  ogImageUrl: z.string().max(500).nullable().optional(),
  robotsIndex: z.boolean().default(true),
  faqJson: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
  keyFactsJson: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
  llmsSummaryEn: z.string().max(1000).default(""),
  published: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor || !isAdminRole(actor.globalRole)) return apiError("FORBIDDEN", "Admin role required.", 403);
  const parsed = PageSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid page.", 422);

  const d = parsed.data;
  const page = await prisma.cmsPage.upsert({
    where: { slug: d.slug },
    update: { ...d, faqJson: d.faqJson as Prisma.InputJsonValue, keyFactsJson: d.keyFactsJson as Prisma.InputJsonValue, updatedById: actor.userId },
    create: { ...d, faqJson: d.faqJson as Prisma.InputJsonValue, keyFactsJson: d.keyFactsJson as Prisma.InputJsonValue, updatedById: actor.userId },
  });
  await prisma.auditEvent.create({
    data: { actorId: actor.userId, action: "CMS_PAGE_SAVED", entityType: "CmsPage", entityId: page.id, summary: `Saved CMS/SEO/AEO/GEO page /${page.slug} (published=${page.published}).` },
  });
  return NextResponse.json({ page });
}
