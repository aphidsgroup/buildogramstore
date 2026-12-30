import { NextRequest } from "next/server";
import { getOptionalActor } from "@/server/context";
import { prisma } from "@/server/db";
import { isStaffRole } from "@/modules/orders/domain/lifecycle";
import { apiError } from "@/server/http";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);
  const { id } = await context.params;

  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return apiError("NOT_FOUND", "Document not found.", 404);

  // Strict per-tenant ownership check (B09)
  const ownsOrg = doc.organisationId && doc.organisationId === actor.organisationId;
  const ownsUser = doc.ownerUserId === actor.userId;
  if (!ownsOrg && !ownsUser && !isStaffRole(actor.globalRole)) {
    return apiError("NOT_FOUND", "Document not found.", 404);
  }

  if (doc.scanStatus !== "CLEAN") {
    return apiError("UPLOAD_DISABLED", "Document is quarantined or unavailable for download.", 403);
  }

  return apiError("UPLOAD_DISABLED", "Protected document streaming is pending private storage verification.", 503);
}
