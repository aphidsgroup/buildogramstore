import type {
  MediaAssessment,
  MediaManifestEntry,
  MissingAssetRow,
  NormalizedCandidate,
} from "./types";

const WATERMARK_HINT_PATTERNS = [
  /watermark/i,
  /shutterstock/i,
  /gettyimages/i,
  /istockphoto/i,
  /alamy/i,
  /dreamstime/i,
  /indiamart/i,
  /buildiyo/i,
  /buildingneeds/i,
  /inframarket/i,
  /infra\.market/i,
  /birlapivot/i,
  /materialdepot/i,
  /sample[-_ ]?overlay/i,
  /competitor[-_ ]?logo/i,
];

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MIN_IMAGE_DIM = 300;
export const MAX_IMAGE_DIM = 4096;

/**
 * Inspects file magic bytes to verify genuine JPEG, PNG, WebP, or AVIF content
 * regardless of misleading file extensions or HTTP Content-Type headers.
 */
export function detectImageMimeFromBytes(buf: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | "image/avif" | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // WebP: RIFF....WEBP
  const ascii4 = String.fromCharCode(buf[0]!, buf[1]!, buf[2]!, buf[3]!);
  const ascii8 = String.fromCharCode(buf[8]!, buf[9]!, buf[10]!, buf[11]!);
  if (ascii4 === "RIFF" && ascii8 === "WEBP") return "image/webp";
  // AVIF: ....ftypavif / ftypavis
  const ftyp = String.fromCharCode(buf[4]!, buf[5]!, buf[6]!, buf[7]!);
  if (ftyp === "ftyp" && (ascii8 === "avif" || ascii8 === "avis" || ascii8 === "mif1")) {
    return "image/avif";
  }
  return null;
}

/**
 * Checks watermark / competitor-overlay indicators strictly by detection —
 * NEVER attempts to crop, blur, erase, inpaint, or strip ownership metadata.
 */
export function detectWatermarkIndicators(inputs: Array<string | null | undefined>): string[] {
  const flags: string[] = [];
  for (const raw of inputs) {
    if (!raw) continue;
    for (const pat of WATERMARK_HINT_PATTERNS) {
      if (pat.test(raw)) {
        flags.push(`MATCHED_TOKEN:${pat.source}`);
      }
    }
  }
  return Array.from(new Set(flags));
}

/**
 * Evaluates whether a media manifest entry holds valid, non-expired commercial rights
 * for public Buildogram.store use. A publicly visible image alone is NEVER sufficient.
 */
export function evaluateMediaRights(
  entry: MediaManifestEntry | null | undefined,
  now: Date = new Date()
): { ok: boolean; status: MediaAssessment["status"]; reason: string } {
  if (!entry) {
    return {
      ok: false,
      status: "NEEDS_IMAGE",
      reason: "No approved media manifest entry matched this exact variant.",
    };
  }
  const wm = detectWatermarkIndicators([entry.assetKey, entry.localPath, entry.sourceUrl, entry.attribution]);
  if (wm.length > 0) {
    return {
      ok: false,
      status: "REJECTED_WATERMARK",
      reason: `Suspected watermark or competitor overlay (${wm.join(", ")}). Do not alter; request a clean authorised original.`,
    };
  }
  if (!entry.rightsHolder || !entry.rightsHolder.trim()) {
    return { ok: false, status: "REJECTED_RIGHTS", reason: "Missing rights holder." };
  }
  if (!entry.commercialUseEvidence || !entry.commercialUseEvidence.trim()) {
    return {
      ok: false,
      status: "REJECTED_RIGHTS",
      reason: "Missing commercial-use permission evidence.",
    };
  }
  if (entry.expiresAt) {
    const exp = new Date(entry.expiresAt);
    if (Number.isNaN(exp.getTime()) || exp.getTime() <= now.getTime()) {
      return {
        ok: false,
        status: "EXPIRED",
        reason: `Media license expired on ${entry.expiresAt}.`,
      };
    }
  }
  if (entry.reviewerDecision === "REJECTED") {
    return { ok: false, status: "REJECTED_RIGHTS", reason: "Rejected by human reviewer." };
  }
  if (entry.reviewerDecision !== "APPROVED") {
    return {
      ok: false,
      status: "NEEDS_IMAGE",
      reason: "Media rights manifest entry is still pending reviewer approval.",
    };
  }
  return { ok: true, status: "APPROVED", reason: "Authorised media rights verified." };
}

export function buildMissingAssetRow(c: NormalizedCandidate): MissingAssetRow {
  const m = c.media;
  let missingPerm = "Authorised clean product original + written commercial-use license";
  if (m?.status === "EXPIRED") missingPerm = `Renewed commercial license (expired ${m.expiresAt ?? "unknown"})`;
  if (m?.status === "REJECTED_WATERMARK") missingPerm = "Clean unwatermarked manufacturer original (no competitor overlay)";
  if (m?.status === "REJECTED_RIGHTS") missingPerm = "Rights holder name + commercial-use permission evidence";
  if (m?.status === "DUPLICATE_IMAGE") missingPerm = "Distinct variant-matched image (matched another SKU hash)";

  return {
    brand: c.brand ?? "",
    model: c.modelOrMpn ?? "",
    variant: c.generated?.variantLabelEn ?? c.variantKey,
    category: c.categorySlug,
    requested_image: `Clean original studio/pack photo matching ${c.brand ?? "brand"} ${c.grade ?? ""} ${c.packSize ?? ""}`.trim(),
    missing_permission: missingPerm,
    source_url: c.sourceUrl,
    status: m?.status ?? "NEEDS_IMAGE",
    reason: m?.reason ?? "No approved media asset provided for this variant.",
  };
}

export function csvEscape(val: unknown): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
