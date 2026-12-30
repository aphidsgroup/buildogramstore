import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement } from "@/modules/orders/domain/lifecycle";
import { issueCustomerQuoteRevision } from "@/modules/quotes/application/quote-service";
import { prisma } from "@/server/db";
import { apiError, verifySameOrigin } from "@/server/http";

const RevisionSchema = z.object({
  freightPaise: z.number().int().min(0),
  loadingPaise: z.number().int().min(0).default(0),
  unloadingPaise: z.number().int().min(0).default(0),
  discountPaise: z.number().int().min(0).default(0),
  validHours: z.number().int().min(1).max(720).default(48),
  termsNote: z.string().max(500).optional(),
  lines: z
    .array(
      z.object({
        variantId: z.string().optional().nullable(),
        skuSnapshot: z.string().min(1),
        nameSnapshot: z.string().min(1),
        unit: z.string().min(1),
        qty: z.string().min(1),
        unitRatePaise: z.string().min(1),
        taxBasis: z.enum(["EXCLUSIVE", "INCLUSIVE"]).default("EXCLUSIVE"),
        taxPercent: z.string().default("18"),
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
  if (!canManageProcurement(actor.globalRole)) {
    return apiError("FORBIDDEN", "Procurement staff role required.", 403);
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = RevisionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid revision data.", 422);
  }

  const seller = await prisma.seller.findFirst({ where: { active: true } });
  if (!seller) return apiError("SELLER_MISSING", "No active seller configured.", 500);

  const res = await issueCustomerQuoteRevision({
    staffActor: actor,
    quoteRequestId: id,
    sellerId: seller.id,
    ...parsed.data,
  });
  if (!res.ok) return apiError(res.code, res.message, res.status);
  return NextResponse.json({ quote: res.quote, revision: res.revision }, { status: 201 });
}
