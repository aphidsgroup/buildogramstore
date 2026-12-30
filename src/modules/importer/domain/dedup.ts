import type { Dimensions, NormalizedCandidate } from "./types";

export function normalizeToken(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Normalizes steel grades strictly keeping Fe500, Fe500D, Fe550, Fe550D, Fe600 distinct.
 */
export function normalizeGrade(raw: string | null | undefined, categorySlug: string): string | null {
  if (!raw) return null;
  const s = raw.trim().replace(/\s+/g, " ");
  if (categorySlug === "tmt-steel") {
    const m = s.match(/fe[\s-]*(\d{3})\s*([a-z])?/i);
    if (m) {
      const suffix = m[2] ? m[2].toUpperCase() : "";
      return `Fe${m[1]}${suffix}`;
    }
  }
  if (categorySlug === "cement") {
    const m = s.match(/\b(OPC\s*(?:33|43|53)|PPC|PSC|SRC)\b/i);
    if (m) return m[1]!.toUpperCase().replace(/\s+/g, " ");
  }
  if (categorySlug === "ready-mix-concrete") {
    const m = s.match(/\b(M\s*\d{2})\b/i);
    if (m) return m[1]!.toUpperCase().replace(/\s+/g, "");
  }
  return s;
}

export function normalizeDimensions(raw: Partial<Dimensions> | undefined): Dimensions {
  if (!raw) return {};
  const cleanNum = (v: unknown): number | null => {
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) return null;
    return Math.round(v * 100) / 100;
  };
  return {
    lengthMm: cleanNum(raw.lengthMm),
    widthMm: cleanNum(raw.widthMm),
    heightMm: cleanNum(raw.heightMm),
    thicknessMm: cleanNum(raw.thicknessMm),
    diameterMm: cleanNum(raw.diameterMm),
    lengthM: cleanNum(raw.lengthM),
  };
}

/**
 * Builds a strict variant discriminator ensuring Fe500 vs Fe500D, 8mm vs 12mm,
 * and 50kg vs 25kg cement bags NEVER collapse together.
 */
export function buildVariantDiscriminator(input: {
  categorySlug: string;
  grade?: string | null;
  cementType?: string | null;
  bagWeightKg?: number | null;
  dimensions?: Dimensions;
  densityClass?: string | null;
  packSize?: string | null;
}): string {
  const d = input.dimensions ?? {};
  const parts: string[] = [];

  if (input.grade) parts.push(`g:${normalizeToken(input.grade)}`);
  if (input.cementType) parts.push(`ct:${normalizeToken(input.cementType)}`);
  if (input.bagWeightKg) parts.push(`wt:${input.bagWeightKg}kg`);
  if (d.diameterMm) parts.push(`dia:${d.diameterMm}mm`);
  if (d.lengthM) parts.push(`lenm:${d.lengthM}m`);
  if (d.lengthMm) parts.push(`l:${d.lengthMm}mm`);
  if (d.widthMm) parts.push(`w:${d.widthMm}mm`);
  if (d.heightMm) parts.push(`h:${d.heightMm}mm`);
  if (d.thicknessMm) parts.push(`t:${d.thicknessMm}mm`);
  if (input.densityClass) parts.push(`den:${normalizeToken(input.densityClass)}`);
  if (parts.length === 0 && input.packSize) {
    parts.push(`pk:${normalizeToken(input.packSize)}`);
  }
  return parts.join("|") || "unspecified-variant";
}

/**
 * Computes product identity and variant keys WITHOUT ever merging by title alone.
 * Precedence:
 * 1) Verified GTIN + variant discriminator
 * 2) Brand + MPN + variant discriminator
 * 3) Category-specific structured attribute tuple
 */
export function buildIdentityKeys(input: {
  gtin?: string | null;
  brand?: string | null;
  modelOrMpn?: string | null;
  productFamily?: string | null;
  categorySlug: string;
  grade?: string | null;
  cementType?: string | null;
  bagWeightKg?: number | null;
  dimensions?: Dimensions;
  densityClass?: string | null;
  packSize?: string | null;
}): { productIdentityKey: string; variantKey: string; strategy: "GTIN" | "BRAND_MPN" | "CATEGORY_ATTR" } {
  const disc = buildVariantDiscriminator(input);
  const gtinClean = input.gtin?.replace(/[^0-9]/g, "") ?? "";
  if (gtinClean.length >= 8 && gtinClean.length <= 14) {
    return {
      productIdentityKey: `gtin:${gtinClean}`,
      variantKey: `gtin:${gtinClean}|${disc}`,
      strategy: "GTIN",
    };
  }

  const brandNorm = normalizeToken(input.brand);
  const mpnNorm = normalizeToken(input.modelOrMpn);
  if (brandNorm && mpnNorm) {
    return {
      productIdentityKey: `bm:${input.categorySlug}:${brandNorm}:${mpnNorm}`,
      variantKey: `bm:${input.categorySlug}:${brandNorm}:${mpnNorm}|${disc}`,
      strategy: "BRAND_MPN",
    };
  }

  const famNorm = normalizeToken(input.productFamily);
  const prodKey = [
    "cat",
    normalizeToken(input.categorySlug),
    brandNorm || "unbranded",
    famNorm || "unspecified",
    normalizeToken(input.grade) || "no-grade",
  ].join(":");
  return {
    productIdentityKey: prodKey,
    variantKey: `${prodKey}|${disc}`,
    strategy: "CATEGORY_ATTR",
  };
}

export interface DeduplicationReport {
  unique: NormalizedCandidate[];
  duplicates: { candidate: NormalizedCandidate; duplicateOf: string; reason: string }[];
  conflicts: { variantKey: string; field: string; values: string[] }[];
}

/**
 * Deduplicates extracted candidates strictly on variantKey (never title alone),
 * and detects conflicting values (e.g., conflicting grades or units) across records.
 */
export function deduplicateCandidates(
  candidates: NormalizedCandidate[],
  existingVariantKeys: Set<string> = new Set()
): DeduplicationReport {
  const seen = new Map<string, NormalizedCandidate>();
  const unique: NormalizedCandidate[] = [];
  const duplicates: DeduplicationReport["duplicates"] = [];
  const conflicts: DeduplicationReport["conflicts"] = [];

  for (const c of candidates) {
    if (existingVariantKeys.has(c.variantKey)) {
      const dupCopy: NormalizedCandidate = {
        ...c,
        status: "DUPLICATE",
        duplicateOfSku: c.variantKey,
        warnings: [...c.warnings, "Matches existing catalogue variantKey — skipped to preserve manual edits."],
      };
      duplicates.push({
        candidate: dupCopy,
        duplicateOf: c.variantKey,
        reason: "EXISTING_DB_VARIANT_KEY",
      });
      continue;
    }

    const prev = seen.get(c.variantKey);
    if (!prev) {
      seen.set(c.variantKey, c);
      unique.push(c);
      continue;
    }

    // Check field conflicts between duplicate identity records
    const conflictFields: Array<keyof Pick<NormalizedCandidate, "grade" | "sellingUnit" | "packSize" | "brand">> = [
      "grade",
      "sellingUnit",
      "packSize",
      "brand",
    ];
    for (const f of conflictFields) {
      const a = prev[f] ?? null;
      const b = c[f] ?? null;
      if (a && b && normalizeToken(a) !== normalizeToken(b)) {
        const msg = `CONFLICT:${f}:${a} vs ${b}`;
        prev.conflicts = Array.from(new Set([...prev.conflicts, msg]));
        prev.status = "CONFLICT";
        conflicts.push({ variantKey: c.variantKey, field: f, values: [a, b] });
      }
    }

    duplicates.push({
      candidate: {
        ...c,
        status: "DUPLICATE",
        duplicateOfSku: prev.externalKey,
      },
      duplicateOf: prev.externalKey,
      reason: "IN_BATCH_VARIANT_KEY_MATCH",
    });
  }

  return { unique, duplicates, conflicts };
}
