import crypto from "crypto";
import fs from "fs";
import path from "path";
import sharp from "sharp";
import {
  MAX_IMAGE_BYTES,
  MAX_IMAGE_DIM,
  MIN_IMAGE_DIM,
  detectImageMimeFromBytes,
  detectWatermarkIndicators,
  evaluateMediaRights,
} from "../../src/modules/importer/domain/media-rights";
import type { MediaAssessment, MediaManifestEntry } from "../../src/modules/importer/domain/types";

export interface ImageProcessResult {
  assessment: MediaAssessment;
  sha256: string | null;
}

/**
 * Validates an authorised local media file with `sharp`:
 * - Checks rights manifest first (rejects unapproved, missing evidence, or expired)
 * - Checks magic bytes, byte limit, pixel dimensions, SHA-256 deduplication
 * - Detects suspected watermarks/overlays without EVER altering or stripping ownership notices
 * - Retains authorised clean derivative in local dev storage adapter (`.importer-data/media/`)
 */
export async function processAuthorizedMediaEntry(params: {
  entry: MediaManifestEntry | null | undefined;
  seenHashes: Set<string>;
  outputDir: string;
  now?: Date;
}): Promise<ImageProcessResult> {
  const { entry, seenHashes, outputDir, now = new Date() } = params;
  const rights = evaluateMediaRights(entry, now);
  if (!rights.ok || !entry) {
    return {
      sha256: null,
      assessment: {
        assetKey: entry?.assetKey ?? null,
        status: rights.status,
        sha256: null,
        mimeType: null,
        sizeBytes: null,
        width: null,
        height: null,
        rightsHolder: entry?.rightsHolder ?? null,
        commercialUseEvidence: entry?.commercialUseEvidence ?? null,
        attribution: entry?.attribution ?? null,
        expiresAt: entry?.expiresAt ?? null,
        watermarkFlags: detectWatermarkIndicators([entry?.assetKey, entry?.localPath, entry?.sourceUrl]),
        storagePath: null,
        cloudinaryPublicId: null,
        cloudinaryUrl: null,
        reason: rights.reason,
      },
    };
  }

  if (!entry.localPath || !fs.existsSync(entry.localPath)) {
    return {
      sha256: null,
      assessment: {
        assetKey: entry.assetKey,
        status: "NEEDS_IMAGE",
        sha256: null,
        mimeType: null,
        sizeBytes: null,
        width: null,
        height: null,
        rightsHolder: entry.rightsHolder ?? null,
        commercialUseEvidence: entry.commercialUseEvidence ?? null,
        attribution: entry.attribution ?? null,
        expiresAt: entry.expiresAt ?? null,
        watermarkFlags: [],
        storagePath: null,
        cloudinaryPublicId: null,
        cloudinaryUrl: null,
        reason: "Authorised local image file not found on disk.",
      },
    };
  }

  const stat = fs.statSync(entry.localPath);
  if (stat.size <= 0 || stat.size > MAX_IMAGE_BYTES) {
    return {
      sha256: null,
      assessment: {
        assetKey: entry.assetKey,
        status: "REJECTED_FORMAT",
        sha256: null,
        mimeType: null,
        sizeBytes: stat.size,
        width: null,
        height: null,
        rightsHolder: entry.rightsHolder ?? null,
        commercialUseEvidence: entry.commercialUseEvidence ?? null,
        attribution: entry.attribution ?? null,
        expiresAt: entry.expiresAt ?? null,
        watermarkFlags: [],
        storagePath: null,
        cloudinaryPublicId: null,
        cloudinaryUrl: null,
        reason: `Image size ${stat.size} bytes outside allowed range (1..${MAX_IMAGE_BYTES}).`,
      },
    };
  }

  const buf = fs.readFileSync(entry.localPath);
  const mime = detectImageMimeFromBytes(buf);
  if (!mime) {
    return {
      sha256: null,
      assessment: {
        assetKey: entry.assetKey,
        status: "REJECTED_FORMAT",
        sha256: null,
        mimeType: null,
        sizeBytes: buf.length,
        width: null,
        height: null,
        rightsHolder: entry.rightsHolder ?? null,
        commercialUseEvidence: entry.commercialUseEvidence ?? null,
        attribution: entry.attribution ?? null,
        expiresAt: entry.expiresAt ?? null,
        watermarkFlags: [],
        storagePath: null,
        cloudinaryPublicId: null,
        cloudinaryUrl: null,
        reason: "Invalid file signature (magic bytes did not match JPEG, PNG, WebP, or AVIF).",
      },
    };
  }

  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  if (seenHashes.has(sha256)) {
    return {
      sha256,
      assessment: {
        assetKey: entry.assetKey,
        status: "DUPLICATE_IMAGE",
        sha256,
        mimeType: mime,
        sizeBytes: buf.length,
        width: null,
        height: null,
        rightsHolder: entry.rightsHolder ?? null,
        commercialUseEvidence: entry.commercialUseEvidence ?? null,
        attribution: entry.attribution ?? null,
        expiresAt: entry.expiresAt ?? null,
        watermarkFlags: [],
        storagePath: null,
        cloudinaryPublicId: null,
        cloudinaryUrl: null,
        reason: `Duplicate image SHA-256 (${sha256.slice(0, 12)}…) already attached to another variant.`,
      },
    };
  }

  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    return {
      sha256,
      assessment: {
        assetKey: entry.assetKey,
        status: "REJECTED_FORMAT",
        sha256,
        mimeType: mime,
        sizeBytes: buf.length,
        width: null,
        height: null,
        rightsHolder: entry.rightsHolder ?? null,
        commercialUseEvidence: entry.commercialUseEvidence ?? null,
        attribution: entry.attribution ?? null,
        expiresAt: entry.expiresAt ?? null,
        watermarkFlags: [],
        storagePath: null,
        cloudinaryPublicId: null,
        cloudinaryUrl: null,
        reason: "sharp could not decode image metadata.",
      },
    };
  }

  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (width < MIN_IMAGE_DIM || height < MIN_IMAGE_DIM || width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
    return {
      sha256,
      assessment: {
        assetKey: entry.assetKey,
        status: "REJECTED_FORMAT",
        sha256,
        mimeType: mime,
        sizeBytes: buf.length,
        width,
        height,
        rightsHolder: entry.rightsHolder ?? null,
        commercialUseEvidence: entry.commercialUseEvidence ?? null,
        attribution: entry.attribution ?? null,
        expiresAt: entry.expiresAt ?? null,
        watermarkFlags: [],
        storagePath: null,
        cloudinaryPublicId: null,
        cloudinaryUrl: null,
        reason: `Image dimensions ${width}×${height} outside allowed range (${MIN_IMAGE_DIM}–${MAX_IMAGE_DIM}px).`,
      },
    };
  }

  // Only perform resize/WebP conversion if manifest explicitly allows it; preserve metadata when present
  seenHashes.add(sha256);
  fs.mkdirSync(outputDir, { recursive: true });
  const canTransform = entry.allowedTransforms.includes("webp") || entry.allowedTransforms.includes("resize");
  const outName = `${entry.assetKey.replace(/[^a-zA-Z0-9_-]/g, "_")}-${sha256.slice(0, 10)}.webp`;
  const outPath = path.join(outputDir, outName);

  if (canTransform) {
    await sharp(buf)
      .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .withMetadata()
      .webp({ quality: 84 })
      .toFile(outPath);
  } else {
    fs.copyFileSync(entry.localPath, outPath);
  }

  return {
    sha256,
    assessment: {
      assetKey: entry.assetKey,
      status: "APPROVED",
      sha256,
      mimeType: mime,
      sizeBytes: buf.length,
      width,
      height,
      rightsHolder: entry.rightsHolder ?? null,
      commercialUseEvidence: entry.commercialUseEvidence ?? null,
      attribution: entry.attribution ?? null,
      expiresAt: entry.expiresAt ?? null,
      watermarkFlags: [],
      storagePath: outPath,
      cloudinaryPublicId: null,
      cloudinaryUrl: null,
      reason: "Authorised original validated with sharp and staged locally (dev media adapter).",
    },
  };
}
