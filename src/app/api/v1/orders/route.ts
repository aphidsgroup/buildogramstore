import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { prisma } from "@/server/db";
import { placeDirectOrder } from "@/modules/commerce/application/commerce-service";
import { apiError, verifySameOrigin } from "@/server/http";

const CreateOrderSchema = z.object({
  reviewId: z.string().min(1),
  siteId: z.string().min(1),
  paymentMethod: z.enum(["COD", "OFFLINE_PENDING"]).default("COD"),
  slotLabel: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);

  const orders = await prisma.order.findMany({
    where: { organisationId: actor.organisationId },
    include: { lines: true, deliveries: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ orders }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required to place an order.", 401);

  const idempotencyKey = req.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey || idempotencyKey.length < 8) {
    return apiError("IDEMPOTENCY_KEY_REQUIRED", "A unique Idempotency-Key header is required.", 422);
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid order request.", 422);
  }

  const result = await placeDirectOrder({
    actor,
    reviewId: parsed.data.reviewId,
    siteId: parsed.data.siteId,
    paymentMethod: parsed.data.paymentMethod,
    slotLabel: parsed.data.slotLabel,
    idempotencyKey,
  });

  if (!result.ok) {
    return apiError(result.code, result.message, result.status);
  }
  return NextResponse.json(
    { ...result.data, replayed: result.replayed },
    { status: result.replayed ? 200 : 201, headers: { "Cache-Control": "no-store" } },
  );
}
