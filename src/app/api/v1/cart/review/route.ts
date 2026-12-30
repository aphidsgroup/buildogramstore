import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { reviewCartForSite } from "@/modules/commerce/application/commerce-service";
import { apiError, verifySameOrigin } from "@/server/http";

const ReviewSchema = z.object({
  siteId: z.string().min(1),
  slotId: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        qty: z.string().min(1),
      }),
    )
    .min(1)
    .max(50),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in to review delivered prices and fees.", 401);

  const body = await req.json().catch(() => null);
  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid cart payload.", 422);
  }

  const result = await reviewCartForSite({
    actor,
    siteId: parsed.data.siteId,
    slotId: parsed.data.slotId,
    items: parsed.data.items,
  });

  if (!result.ok) {
    return apiError(result.code, result.message, result.status);
  }
  return NextResponse.json(result.review, { headers: { "Cache-Control": "no-store" } });
}
