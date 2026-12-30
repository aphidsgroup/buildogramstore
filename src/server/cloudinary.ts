import { v2 as cloudinary } from "cloudinary";
import { serverEnv } from "@/server/env";

let configured = false;

export function getCloudinaryClient() {
  if (!serverEnv.hasCloudinary) {
    return null;
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: serverEnv.cloudinaryCloudName,
      api_key: serverEnv.cloudinaryApiKey,
      api_secret: serverEnv.cloudinaryApiSecret,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

const ALLOWED_PUBLIC_IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export interface SignedUploadIntent {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  signature: string;
  uploadUrl: string;
}

/**
 * Generates a tightly scoped, server-signed Cloudinary upload intent for PUBLIC catalogue images only.
 * Private BOQs/certificates MUST NOT use public folders and remain disabled unless private delivery & scanning are configured.
 */
export function createPublicCatalogueUploadIntent(params: {
  opaqueAssetId: string;
  mimeType: string;
  sizeBytes: number;
}): { ok: true; intent: SignedUploadIntent } | { ok: false; code: string; message: string } {
  const client = getCloudinaryClient();
  if (!client) {
    return {
      ok: false,
      code: "CLOUDINARY_NOT_CONFIGURED",
      message: "Cloudinary server credentials are not configured.",
    };
  }
  if (!ALLOWED_PUBLIC_IMAGE_MIME.has(params.mimeType)) {
    return {
      ok: false,
      code: "INVALID_MEDIA_TYPE",
      message: "Only JPEG, PNG, WebP, or AVIF catalogue images are allowed.",
    };
  }
  if (params.sizeBytes <= 0 || params.sizeBytes > 5 * 1024 * 1024) {
    return {
      ok: false,
      code: "INVALID_MEDIA_SIZE",
      message: "Catalogue image must be between 1 byte and 5 MB.",
    };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "buildogram-store/catalog";
  const publicId = params.opaqueAssetId.replace(/[^a-zA-Z0-9_-]/g, "");
  const signParams = {
    folder,
    public_id: publicId,
    timestamp,
    overwrite: "false",
  };
  const signature = client.utils.api_sign_request(signParams, serverEnv.cloudinaryApiSecret);

  return {
    ok: true,
    intent: {
      cloudName: serverEnv.cloudinaryCloudName,
      apiKey: serverEnv.cloudinaryApiKey,
      timestamp,
      folder,
      publicId,
      signature,
      uploadUrl: `https://api.cloudinary.com/v1_1/${serverEnv.cloudinaryCloudName}/image/upload`,
    },
  };
}
