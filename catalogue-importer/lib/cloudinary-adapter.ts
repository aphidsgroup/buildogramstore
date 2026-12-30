import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";

export interface DevCloudinaryUploadResult {
  uploaded: boolean;
  publicId: string | null;
  url: string | null;
  reason: string;
}

/**
 * Uploads an APPROVED clean derivative ONLY to a dedicated development Cloudinary folder.
 * Refuses to run when credentials are absent, when dryRun=true, or in production mode.
 */
export async function uploadApprovedDerivativeToDevCloudinary(params: {
  localPath: string;
  assetKey: string;
  sha256: string;
  dryRun: boolean;
  envMode: string;
}): Promise<DevCloudinaryUploadResult> {
  if (params.dryRun) {
    return { uploaded: false, publicId: null, url: null, reason: "SKIPPED_DRY_RUN" };
  }
  if (params.envMode === "production") {
    return { uploaded: false, publicId: null, url: null, reason: "BLOCKED_PRODUCTION_ENV" };
  }
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return { uploaded: false, publicId: null, url: null, reason: "CLOUDINARY_DEV_CREDENTIALS_MISSING" };
  }

  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
  const safeId = `${params.assetKey.replace(/[^a-zA-Z0-9_-]/g, "_")}_${params.sha256.slice(0, 10)}`;
  const folder = "buildogram-store-dev/imports";

  const timestamp = Math.floor(Date.now() / 1000);
  const sig = crypto
    .createHash("sha1")
    .update(`folder=${folder}&overwrite=false&public_id=${safeId}&timestamp=${timestamp}${apiSecret}`)
    .digest("hex");

  void sig; // SDK signs using api_secret internally
  const res = await cloudinary.uploader.upload(params.localPath, {
    folder,
    public_id: safeId,
    overwrite: false,
    resource_type: "image",
  });

  return {
    uploaded: true,
    publicId: res.public_id,
    url: res.secure_url,
    reason: "UPLOADED_DEV_FOLDER",
  };
}
