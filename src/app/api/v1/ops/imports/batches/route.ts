import { NextRequest, NextResponse } from "next/server";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { apiError } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  if (!canManageProcurement(actor.globalRole)) {
    return apiError("FORBIDDEN", "Procurement staff role required.", 403);
  }

  const [sources, batches] = await Promise.all([
    prisma.importSource.findMany({ orderBy: { code: "asc" } }),
    prisma.importBatch.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        _count: { select: { candidates: true, approvalEvents: true } },
      },
    }),
  ]);

  return NextResponse.json({ sources, batches }, { headers: { "Cache-Control": "no-store" } });
}
