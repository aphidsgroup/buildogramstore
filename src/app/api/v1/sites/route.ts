import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor, PIN_COOKIE_NAME } from "@/server/context";
import { prisma } from "@/server/db";
import { apiError, verifySameOrigin } from "@/server/http";

const CreateSiteSchema = z.object({
  label: z.string().min(2).max(80),
  recipientName: z.string().min(2).max(80),
  contactPhone: z.string().min(8).max(20),
  addressLine1: z.string().min(4).max(160),
  addressLine2: z.string().max(160).optional(),
  landmark: z.string().max(120).optional(),
  locality: z.string().min(2).max(80),
  pinCode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code."),
});

export async function GET(req: NextRequest) {
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);

  const sites = await prisma.site.findMany({
    where: { organisationId: actor.organisationId, active: true },
    include: { zone: { select: { code: true, nameEn: true, nameTa: true } } },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ sites }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);

  const body = await req.json().catch(() => null);
  const parsed = CreateSiteSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid site details.", 422);
  }

  const zp = await prisma.zonePin.findUnique({ where: { pinCode: parsed.data.pinCode } });
  const existingCount = await prisma.site.count({
    where: { organisationId: actor.organisationId, active: true },
  });

  const site = await prisma.site.create({
    data: {
      organisationId: actor.organisationId,
      zoneId: zp?.zoneId ?? null,
      label: parsed.data.label,
      recipientName: parsed.data.recipientName,
      contactPhone: parsed.data.contactPhone,
      addressLine1: parsed.data.addressLine1,
      addressLine2: parsed.data.addressLine2 ?? null,
      landmark: parsed.data.landmark ?? null,
      locality: parsed.data.locality,
      pinCode: parsed.data.pinCode,
      isDefault: existingCount === 0,
    },
  });

  const res = NextResponse.json({ site }, { status: 201, headers: { "Cache-Control": "no-store" } });
  res.cookies.set(PIN_COOKIE_NAME, site.pinCode, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
