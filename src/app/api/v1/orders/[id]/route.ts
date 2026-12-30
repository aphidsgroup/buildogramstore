import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { prisma } from "@/server/db";
import { cancelOrderAndReleaseStock } from "@/modules/commerce/application/commerce-service";
import { isStaffRole } from "@/modules/orders/domain/lifecycle";
import { apiError, verifySameOrigin } from "@/server/http";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  const { id } = await context.params;

  const order = await prisma.order.findFirst({
    where: {
      id,
      ...(isStaffRole(actor.globalRole) ? {} : { organisationId: actor.organisationId }),
    },
    include: {
      lines: true,
      charges: true,
      deliveries: { include: { lines: true }, orderBy: { createdAt: "desc" } },
      discrepancies: { orderBy: { createdAt: "desc" } },
      seller: { select: { legalName: true, address: true, gstin: true } },
    },
  });
  if (!order) return apiError("NOT_FOUND", "Order not found.", 404);
  return NextResponse.json({ order }, { headers: { "Cache-Control": "no-store" } });
}

const CancelSchema = z.object({
  action: z.literal("cancel"),
  reason: z.string().min(3).max(240),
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
  const parsed = CancelSchema.safeParse(body);
  if (!parsed.success) return apiError("INVALID_INPUT", "Provide a cancellation reason.", 422);

  const res = await cancelOrderAndReleaseStock({
    actor,
    orderId: id,
    reason: parsed.data.reason,
    isStaffOverride: isStaffRole(actor.globalRole),
  });
  if (!res.ok) return apiError(res.code, res.message, res.status);
  return NextResponse.json({ cancelled: true, reference: res.reference }, { headers: { "Cache-Control": "no-store" } });
}
