import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { prisma } from "@/server/db";
import { isStaffRole } from "@/modules/orders/domain/lifecycle";
import { apiError, verifySameOrigin } from "@/server/http";

const DiscrepancySchema = z.object({
  orderLineId: z.string().optional().nullable(),
  kind: z.enum(["SHORTAGE", "DAMAGE", "WRONG_ITEM", "QUALITY", "OTHER"]),
  qtyAffected: z.string().optional().nullable(),
  notes: z.string().min(5, "Describe the issue clearly (at least 5 characters).").max(600),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  const { id } = await context.params;

  const body = await req.json().catch(() => null);
  const parsed = DiscrepancySchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid report.", 422);
  }

  const order = await prisma.order.findFirst({
    where: {
      id,
      ...(isStaffRole(actor.globalRole) ? {} : { organisationId: actor.organisationId }),
    },
    include: { lines: true },
  });
  if (!order) return apiError("NOT_FOUND", "Order not found.", 404);

  if (parsed.data.orderLineId && !order.lines.some((l) => l.id === parsed.data.orderLineId)) {
    return apiError("LINE_NOT_FOUND", "Order line does not belong to this order.", 404);
  }

  const discrepancy = await prisma.$transaction(async (tx) => {
    const created = await tx.discrepancy.create({
      data: {
        orderId: order.id,
        orderLineId: parsed.data.orderLineId ?? null,
        kind: parsed.data.kind,
        qtyAffected: parsed.data.qtyAffected?.trim() || null,
        notes: parsed.data.notes.trim(),
        status: "OPEN",
        reportedById: actor.userId,
      },
    });
    await tx.auditEvent.create({
      data: {
        actorId: actor.userId,
        organisationId: order.organisationId,
        action: "DISCREPANCY_REPORTED",
        entityType: "Order",
        entityId: order.id,
        summary: `${parsed.data.kind} reported on ${order.reference}: ${parsed.data.notes.slice(0, 80)}`,
      },
    });
    return created;
  });

  return NextResponse.json({ discrepancy }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
