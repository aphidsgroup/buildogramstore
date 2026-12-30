import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { canManageFulfilment } from "@/modules/orders/domain/lifecycle";
import { recordDeliveryMovement } from "@/modules/ops/application/ops-service";
import { apiError, verifySameOrigin } from "@/server/http";

const DeliverySchema = z.object({
  dispatchRef: z.string().max(80).optional(),
  vehicleNo: z.string().max(40).optional(),
  notes: z.string().max(400).optional(),
  lines: z
    .array(
      z.object({
        orderLineId: z.string().min(1),
        qtyDelivered: z.string().min(1),
        measuredNote: z.string().max(200).optional(),
      }),
    )
    .min(1),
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
  const parsed = DeliverySchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid delivery data.", 422);
  }

  const res = await recordDeliveryMovement({
    staffActor: actor,
    orderId: id,
    ...parsed.data,
  });
  if (!res.ok) return apiError(res.code, res.message, res.status);
  return NextResponse.json({ delivery: res.delivery, nextStatus: res.nextStatus }, { status: 201 });
}
