import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { isAdminRole, isStaffRole } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { getSiteConfig } from "@/lib/cms";
import { apiError, verifySameOrigin } from "@/server/http";

export async function GET(req: NextRequest) {
  const actor = await getOptionalActor(req.headers);
  if (!actor || !isStaffRole(actor.globalRole)) return apiError("FORBIDDEN", "Staff required.", 403);
  const config = await getSiteConfig();
  return NextResponse.json({ config }, { headers: { "Cache-Control": "no-store" } });
}

const ConfigSchema = z.object({
  brandName: z.string().min(2).max(80).optional(),
  taglineEn: z.string().max(120).optional(),
  taglineTa: z.string().max(120).optional(),
  announcementEnabled: z.boolean().optional(),
  announcementEn: z.string().max(240).optional(),
  announcementTa: z.string().max(240).optional(),
  sellerLegalName: z.string().max(160).optional(),
  sellerGstin: z.string().max(24).optional(),
  sellerAddress: z.string().max(300).optional(),
  supportPhone: z.string().max(30).optional(),
  supportEmail: z.string().max(120).optional(),
  serviceCity: z.string().max(80).optional(),
  serviceAreasText: z.string().max(500).optional(),
  defaultMetaTitle: z.string().max(160).optional(),
  defaultMetaDescription: z.string().max(320).optional(),
  llmsSummaryEn: z.string().max(1000).optional(),
  llmsExtraNotes: z.string().max(2000).optional(),
});

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor || !isAdminRole(actor.globalRole)) return apiError("FORBIDDEN", "Admin role required.", 403);
  const parsed = ConfigSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid config.", 422);

  const config = await prisma.siteConfig.upsert({
    where: { id: "default" },
    update: parsed.data,
    create: { id: "default", ...parsed.data },
  });
  await prisma.auditEvent.create({
    data: { actorId: actor.userId, action: "SITE_CONFIG_UPDATED", entityType: "SiteConfig", entityId: "default", summary: "Updated global store content / SEO / GEO / AIO settings." },
  });
  return NextResponse.json({ config });
}
