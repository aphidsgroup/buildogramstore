import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { isAdminRole } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { apiError, verifySameOrigin } from "@/server/http";

export async function GET(req: NextRequest) {
  const actor = await getOptionalActor(req.headers);
  if (!actor || !isAdminRole(actor.globalRole)) return apiError("FORBIDDEN", "Admin role required.", 403);
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, globalRole: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ users }, { headers: { "Cache-Control": "no-store" } });
}

const RoleSchema = z.object({
  userId: z.string().min(1),
  globalRole: z.enum(["USER", "PROCUREMENT_STAFF", "FULFILMENT_STAFF", "ADMIN"]),
});

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor || !isAdminRole(actor.globalRole)) return apiError("FORBIDDEN", "Admin role required.", 403);
  const parsed = RoleSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError("INVALID_INPUT", "Invalid role change.", 422);

  if (parsed.data.userId === actor.userId && parsed.data.globalRole !== "ADMIN") {
    return apiError("SELF_DEMOTION_BLOCKED", "You cannot remove your own ADMIN role.", 409);
  }
  const updated = await prisma.user.update({
    where: { id: parsed.data.userId },
    data: { globalRole: parsed.data.globalRole },
    select: { id: true, email: true, globalRole: true },
  });
  await prisma.auditEvent.create({
    data: { actorId: actor.userId, action: "USER_ROLE_UPDATED", entityType: "User", entityId: updated.id, summary: `Set ${updated.email} role to ${updated.globalRole}.` },
  });
  return NextResponse.json({ user: updated });
}
