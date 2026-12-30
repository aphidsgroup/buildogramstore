import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { acceptQuoteRevision } from "@/modules/quotes/application/quote-service";
import { apiError, verifySameOrigin } from "@/server/http";

const AcceptSchema = z.object({
  revisionNo: z.number().int().positive(),
  siteId: z.string().min(1),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);

  const key = req.headers.get("idempotency-key")?.trim();
  if (!key || key.length < 8) {
    return apiError("IDEMPOTENCY_KEY_REQUIRED", "A unique Idempotency-Key header is required.", 422);
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = AcceptSchema.safeParse(body);
  if (!parsed.success) return apiError("INVALID_INPUT", "Invalid quote acceptance payload.", 422);

  const res = await acceptQuoteRevision({
    actor,
    customerQuoteId: id,
    revisionNo: parsed.data.revisionNo,
    siteId: parsed.data.siteId,
    idempotencyKey: key,
  });
  if (!res.ok) return apiError(res.code, res.message, res.status);
  return NextResponse.json({ order: res.data, replayed: res.replayed }, { status: res.replayed ? 200 : 201 });
}
