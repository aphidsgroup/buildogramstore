import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { canManageFulfilment, canTransitionOrder } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { apiError, verifySameOrigin } from "@/server/http";

const StatusSchema = z.object({
  status: z.enum(["CONFIRMED", "SCHEDULED", "DISPATCHED", "CLOSED"]),
  note: z.string().max(240).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  if (!canManageFulfilment(actor.globalRole)) {
    return apiError("FORBIDDEN", "Fulfilment staff role required.", 403);
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = StatusSchema.safeParse(body);
  if (!parsed.success) return apiError("INVALID_INPUT", "Invalid order status.", 422);

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return apiError("NOT_FOUND", "Order not found.", 404);
  if (!canTransitionOrder(order.status, parsed.data.status)) {
    return apiError(
      "INVALID_STATE",
      `Cannot transition order from ${order.status} to ${parsed.data.status}.`,
      409,
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.order.update({
      where: { id: order.id },
      data: { status: parsed.data.status, version: { increment: 1 } },
    });
    await tx.auditEvent.create({
      data: {
        actorId: actor.userId,
        organisationId: order.organisationId,
        action: "ORDER_STATUS_UPDATED",
        entityType: "Order",
        entityId: order.id,
        summary: `${order.reference}: ${order.status} → ${parsed.data.status}${parsed.data.note ? ` (${parsed.data.note})` : ""}`,
      },
    });
    return o;
  });

  return NextResponse.json({ order: { id: updated.id, status: updated.status } });
}
