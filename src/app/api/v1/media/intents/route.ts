import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { getOptionalActor } from "@/server/context";
import { serverEnv } from "@/server/env";
import { isStaffRole } from "@/modules/orders/domain/lifecycle";
import { createPublicCatalogueUploadIntent } from "@/server/cloudinary";
import { apiError, verifySameOrigin } from "@/server/http";

const IntentSchema = z.object({
  purpose: z.enum(["CATALOG_IMAGE", "BOQ", "TEST_CERTIFICATE", "INVOICE"]),
  mimeType: z.string().min(3).max(80),
  sizeBytes: z.number().int().positive(),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return apiError("FORBIDDEN", "Cross-origin denied.", 403);
  const actor = await getOptionalActor(req.headers);
  if (!actor) return apiError("UNAUTHENTICATED", "Sign in required.", 401);

  const body = await req.json().catch(() => null);
  const parsed = IntentSchema.safeParse(body);
  if (!parsed.success) return apiError("INVALID_INPUT", "Invalid upload intent request.", 422);

  // Private document uploads (BOQ / Invoice / Certificate) stay strictly disabled until authenticated scanning is approved (B11).
  if (parsed.data.purpose !== "CATALOG_IMAGE") {
    if (!serverEnv.enablePrivateUploads) {
      return apiError(
        "UPLOAD_DISABLED",
        "Private BOQ and document uploads are disabled until authenticated delivery and virus scanning are enabled. Please submit your material list manually.",
        503,
      );
    }
  }

  if (!isStaffRole(actor.globalRole)) {
    return apiError("FORBIDDEN", "Only operations staff can upload catalogue imagery.", 403);
  }

  const opaqueAssetId = `bgs_${crypto.randomBytes(10).toString("hex")}`;
  const result = createPublicCatalogueUploadIntent({
    opaqueAssetId,
    mimeType: parsed.data.mimeType,
    sizeBytes: parsed.data.sizeBytes,
  });
  if (!result.ok) {
    return apiError(result.code, result.message, 503);
  }

  return NextResponse.json({ intent: result.intent }, { headers: { "Cache-Control": "no-store" } });
}
