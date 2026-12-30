import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement } from "@/modules/orders/domain/lifecycle";
import { parseAndValidateCatalogCsv } from "@/modules/ops/application/ops-service";
import { apiError, verifySameOrigin } from "@/server/http";

const Schema = z.object({ csv: z.string().min(1).max(200_000) });

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  if (!canManageProcurement(actor.globalRole)) {
    return apiError("FORBIDDEN", "Procurement staff role required.", 403);
  }
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return apiError("INVALID_INPUT", "Provide valid CSV text.", 422);

  const preview = parseAndValidateCatalogCsv(parsed.data.csv);
  return NextResponse.json(preview, { headers: { "Cache-Control": "no-store" } });
}
