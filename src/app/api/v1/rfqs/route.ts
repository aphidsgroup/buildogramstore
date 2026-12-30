import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { prisma } from "@/server/db";
import { createQuoteRequest } from "@/modules/quotes/application/quote-service";
import { apiError, verifySameOrigin } from "@/server/http";

const CreateRfqSchema = z.object({
  siteId: z.string().min(1),
  notes: z.string().max(1000).optional(),
  neededByDate: z.string().optional(),
  lines: z
    .array(
      z.object({
        variantId: z.string().optional().nullable(),
        customName: z.string().min(2).max(160),
        specification: z.string().max(240).optional(),
        unit: z.string().min(1).max(32),
        qty: z.string().min(1),
        notes: z.string().max(240).optional(),
      }),
    )
    .min(1)
    .max(50),
});

export async function GET(req: NextRequest) {
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);

  const rfqs = await prisma.quoteRequest.findMany({
    where: { organisationId: actor.organisationId },
    include: {
      site: { select: { id: true, label: true, pinCode: true, locality: true } },
      lines: true,
      customerQuotes: {
        include: {
          revisions: {
            include: { lines: true },
            orderBy: { revisionNo: "desc" },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  // Strict security invariant: SupplierBid rows are NEVER queried or returned here!
  return NextResponse.json({ rfqs }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required to submit a quote request.", 401);

  const body = await req.json().catch(() => null);
  const parsed = CreateRfqSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid RFQ payload.", 422);
  }

  const res = await createQuoteRequest(actor, parsed.data);
  if (!res.ok) return apiError(res.code, res.message, res.status);
  return NextResponse.json({ rfq: res.rfq }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
