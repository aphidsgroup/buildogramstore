import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement, isStaffRole } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { apiError, verifySameOrigin } from "@/server/http";

export async function GET(req: NextRequest) {
  const actor = await getOptionalActor(req.headers);
  if (!actor || !isStaffRole(actor.globalRole)) return apiError("FORBIDDEN", "Staff required.", 403);
  const [zones, pins] = await Promise.all([
    prisma.zone.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.zonePin.findMany({ include: { zone: true }, orderBy: { pinCode: "asc" } }),
  ]);
  return NextResponse.json({ zones, pins }, { headers: { "Cache-Control": "no-store" } });
}

const PinSchema = z.object({
  pinCode: z.string().regex(/^\d{6}$/),
  zoneId: z.string().min(1),
  localityEn: z.string().min(2).max(100),
  localityTa: z.string().min(1).max(100),
  expressEligible: z.boolean().default(false),
  codMaxRupees: z.number().int().min(0).nullable().optional(),
  active: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor || !canManageProcurement(actor.globalRole)) {
    return apiError("FORBIDDEN", "Procurement or Admin role required.", 403);
  }
  const parsed = PinSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid PIN.", 422);
  const d = parsed.data;
  const pin = await prisma.zonePin.upsert({
    where: { pinCode: d.pinCode },
    update: { zoneId: d.zoneId, localityEn: d.localityEn, localityTa: d.localityTa, expressEligible: d.expressEligible, codMaxPaise: d.codMaxRupees !== null && d.codMaxRupees !== undefined ? d.codMaxRupees * 100 : null, active: d.active },
    create: { pinCode: d.pinCode, zoneId: d.zoneId, localityEn: d.localityEn, localityTa: d.localityTa, expressEligible: d.expressEligible, codMaxPaise: d.codMaxRupees !== null && d.codMaxRupees !== undefined ? d.codMaxRupees * 100 : null, active: d.active },
  });
  await prisma.auditEvent.create({
    data: { actorId: actor.userId, action: "ZONE_PIN_SAVED", entityType: "ZonePin", entityId: pin.pinCode, summary: `PIN ${pin.pinCode} (${pin.localityEn}) active=${pin.active}` },
  });
  return NextResponse.json({ pin });
}
