import { load } from "cheerio";
import { stripUntrustedText } from "../../src/modules/importer/domain/safety";
import type { Dimensions, EvidenceItem, SourceRole, StandardClaim } from "../../src/modules/importer/domain/types";
import { normalizeDimensions, normalizeGrade } from "../../src/modules/importer/domain/dedup";

export interface ExtractedRawProduct {
  title: string | null;
  brand: string | null;
  manufacturer: string | null;
  modelOrMpn: string | null;
  gtin: string | null;
  categoryHint: string | null;
  grade: string | null;
  cementType: string | null;
  densityClass: string | null;
  bagWeightKg: number | null;
  packSize: string | null;
  sellingUnit: string | null;
  baseUnit: string | null;
  dimensions: Dimensions;
  rawSpecs: Record<string, string>;
  standards: StandardClaim[];
  imageRefs: string[];
  rawJsonLd: unknown[];
  evidence: EvidenceItem[];
  warnings: string[];
}

function parseNumber(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const m = raw.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function extractUnitAndWeightFromSpecs(specs: Record<string, string>): {
  bagWeightKg: number | null;
  packSize: string | null;
  sellingUnit: string | null;
  dimensions: Partial<Dimensions>;
  cementType: string | null;
  densityClass: string | null;
  grade: string | null;
  standards: string[];
} {
  let bagWeightKg: number | null = null;
  let packSize: string | null = null;
  let sellingUnit: string | null = null;
  let cementType: string | null = null;
  let densityClass: string | null = null;
  let grade: string | null = null;
  const dimensions: Partial<Dimensions> = {};
  const standards: string[] = [];

  for (const [rawKey, rawVal] of Object.entries(specs)) {
    const k = rawKey.toLowerCase();
    const v = rawVal.trim();
    if (!v) continue;

    if (k.includes("bag weight") || k === "net weight" || k === "weight") {
      const kg = v.match(/(\d+(?:\.\d+)?)\s*kg/i);
      if (kg) bagWeightKg = Number(kg[1]);
      if (!packSize) packSize = v;
    } else if (k.includes("pack")) {
      packSize = v;
    } else if (k.includes("selling unit") || k === "unit" || k === "uom") {
      sellingUnit = v.toLowerCase();
    } else if (k.includes("diameter") || k === "dia" || k.includes("size (mm)")) {
      dimensions.diameterMm = parseNumber(v);
    } else if (k.includes("bar length") || (k.includes("length") && /\bm\b/i.test(v) && !/mm/i.test(v))) {
      dimensions.lengthM = parseNumber(v);
    } else if (k.includes("dimension")) {
      const triple = v.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/i);
      if (triple) {
        dimensions.lengthMm = Number(triple[1]);
        dimensions.heightMm = Number(triple[2]);
        dimensions.thicknessMm = Number(triple[3]);
      }
    } else if (k === "length (mm)" || (k.includes("length") && /mm/i.test(v))) {
      dimensions.lengthMm = parseNumber(v);
    } else if (k === "width (mm)" || (k.includes("width") && /mm/i.test(v))) {
      dimensions.widthMm = parseNumber(v);
    } else if (k === "height (mm)" || (k.includes("height") && /mm/i.test(v))) {
      dimensions.heightMm = parseNumber(v);
    } else if (k.includes("thickness")) {
      dimensions.thicknessMm = parseNumber(v);
    } else if (k.includes("cement type")) {
      cementType = v;
    } else if (k.includes("density")) {
      densityClass = v;
    } else if (k.includes("grade")) {
      grade = v;
    } else if (k.includes("standard") || k.includes("is code") || k.includes("certif")) {
      const matches = v.match(/IS\s*\d+(?:\s*\(Part\s*\d+\))?/gi);
      if (matches) standards.push(...matches.map((s) => s.replace(/\s+/g, " ").trim()));
    }
  }

  return {
    bagWeightKg,
    packSize,
    sellingUnit,
    dimensions,
    cementType,
    densityClass,
    grade,
    standards: Array.from(new Set(standards)),
  };
}

function flattenJsonLdNodes(parsed: unknown): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const visit = (node: unknown) => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (typeof node === "object") {
      const rec = node as Record<string, unknown>;
      if (Array.isArray(rec["@graph"])) {
        rec["@graph"].forEach(visit);
      }
      const t = rec["@type"];
      const types = Array.isArray(t) ? t : typeof t === "string" ? [t] : [];
      if (types.some((x) => String(x).toLowerCase() === "product" || String(x).toLowerCase() === "productgroup")) {
        out.push(rec);
        if (Array.isArray(rec["hasVariant"])) {
          rec["hasVariant"].forEach(visit);
        }
      }
    }
  };
  visit(parsed);
  return out;
}

/**
 * Extracts structured factual product data from HTML using Cheerio:
 * Precedence: schema.org Product/ProductGroup JSON-LD -> visible spec tables -> optional selectors.
 * Intentionally ignores competitor descriptions, reviews, offers, prices, and stock badges!
 */
export function extractStructuredProductFromHtml(params: {
  html: string;
  sourceId: string;
  sourceRole: SourceRole;
  sourceUrl: string;
  capturedAt: string;
  categorySlug: string;
  isFixture: boolean;
  selectors?: {
    title?: string;
    brand?: string;
    specRows?: string;
  };
}): ExtractedRawProduct[] {
  const $ = load(params.html);
  const warnings: string[] = [];
  const methodTag = params.isFixture ? "fixture" : "json-ld";

  // 1) Parse all JSON-LD blocks (malformed JSON safely captured as warning, never crashes)
  const rawJsonLd: unknown[] = [];
  const productNodes: Record<string, unknown>[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const text = $(el).text().trim();
    if (!text) return;
    try {
      const parsed = JSON.parse(text);
      rawJsonLd.push(parsed);
      productNodes.push(...flattenJsonLdNodes(parsed));
    } catch {
      warnings.push("MALFORMED_JSON_LD_SKIPPED");
    }
  });

  // 2) Visible specification tables
  const tableSpecs: Record<string, string> = {};
  const rowSelector = params.selectors?.specRows || "table tr";
  $(rowSelector).each((_, tr) => {
    const cells = $(tr).find("th, td");
    if (cells.length >= 2) {
      const k = stripUntrustedText($(cells[0]).text(), 80);
      const v = stripUntrustedText($(cells[1]).text(), 160);
      if (k && v && !/price|mrp|review|rating|discount|offer/i.test(k)) {
        tableSpecs[k] = v;
      }
    }
  });

  // 3) Collect image references (only for metadata inspection — NEVER hotlinked!)
  const pageImages: string[] = [];
  $("img").each((_, img) => {
    const candidates = [
      $(img).attr("src"),
      $(img).attr("data-src"),
      $(img).attr("data-lazy-src"),
    ];
    for (const c of candidates) {
      if (c && c.trim() && !c.startsWith("data:")) {
        pageImages.push(c.trim().slice(0, 300));
      }
    }
  });

  const makeEv = (
    field: string,
    raw: string | null | undefined,
    norm: string | null | undefined,
    method: EvidenceItem["method"],
    confidence: EvidenceItem["confidence"]
  ): EvidenceItem | null => {
    if (raw === null || raw === undefined || raw === "") return null;
    return {
      field,
      rawValue: stripUntrustedText(raw, 200),
      normalizedValue: norm ? stripUntrustedText(norm, 200) : null,
      sourceId: params.sourceId,
      sourceRole: params.sourceRole,
      sourceUrl: params.sourceUrl,
      capturedAt: params.capturedAt,
      method,
      confidence,
    };
  };

  // Filter out ProductGroup parents that only wrap hasVariant children
  const leafNodes = productNodes.filter(
    (n) => !(String(n["@type"] ?? "").toLowerCase() === "productgroup" && Array.isArray(n["hasVariant"]) && n["hasVariant"].length > 0)
  );

  if (leafNodes.length === 0) {
    // Fallback to spec-table / selector extraction
    const titleSel = params.selectors?.title ? $(params.selectors.title).first().text() : $("h1").first().text();
    const title = stripUntrustedText(titleSel, 160) || null;
    const brandSel = params.selectors?.brand ? $(params.selectors.brand).first().text() : tableSpecs["Brand"] || null;
    const brand = stripUntrustedText(brandSel, 80) || null;
    const parsedSpecs = extractUnitAndWeightFromSpecs(tableSpecs);
    const grade = normalizeGrade(parsedSpecs.grade, params.categorySlug);
    const ev = [
      makeEv("title", title, title, "selector", "LOW"),
      makeEv("brand", brand, brand, "spec-table", "MEDIUM"),
      makeEv("grade", parsedSpecs.grade, grade, "spec-table", "MEDIUM"),
      makeEv("sellingUnit", parsedSpecs.sellingUnit, parsedSpecs.sellingUnit, "spec-table", "MEDIUM"),
    ].filter((x): x is EvidenceItem => Boolean(x));

    return [
      {
        title,
        brand,
        manufacturer: tableSpecs["Manufacturer"] ?? brand,
        modelOrMpn: tableSpecs["Model"] ?? tableSpecs["MPN"] ?? null,
        gtin: tableSpecs["GTIN"] ?? null,
        categoryHint: params.categorySlug,
        grade,
        cementType: parsedSpecs.cementType,
        densityClass: parsedSpecs.densityClass,
        bagWeightKg: parsedSpecs.bagWeightKg,
        packSize: parsedSpecs.packSize,
        sellingUnit: parsedSpecs.sellingUnit,
        baseUnit: parsedSpecs.sellingUnit === "bag" ? "kg" : parsedSpecs.sellingUnit,
        dimensions: normalizeDimensions(parsedSpecs.dimensions),
        rawSpecs: tableSpecs,
        standards: parsedSpecs.standards.map((code) => ({
          code,
          evidenceUrl: params.sourceRole === "specification" ? params.sourceUrl : null,
          verified: params.sourceRole === "specification",
        })),
        imageRefs: Array.from(new Set(pageImages)),
        rawJsonLd,
        evidence: ev,
        warnings: [...warnings, "NO_JSON_LD_PRODUCT_FOUND"],
      },
    ];
  }

  return leafNodes.map((node) => {
    const rawSpecs: Record<string, string> = { ...tableSpecs };
    if (Array.isArray(node["additionalProperty"])) {
      for (const prop of node["additionalProperty"]) {
        if (prop && typeof prop === "object") {
          const p = prop as Record<string, unknown>;
          const pk = stripUntrustedText(String(p["name"] ?? ""), 80);
          const pv = stripUntrustedText(String(p["value"] ?? ""), 160);
          if (pk && pv && !/price|mrp|review|rating|discount|offer/i.test(pk)) {
            rawSpecs[pk] = pv;
          }
        }
      }
    }

    const title = stripUntrustedText(String(node["name"] ?? ""), 160) || null;
    const brandObj = node["brand"];
    const brandRaw =
      typeof brandObj === "string"
        ? brandObj
        : brandObj && typeof brandObj === "object"
        ? String((brandObj as Record<string, unknown>)["name"] ?? "")
        : tableSpecs["Brand"] ?? "";
    const brand = stripUntrustedText(brandRaw, 80) || null;

    const mfgObj = node["manufacturer"];
    const mfgRaw =
      typeof mfgObj === "string"
        ? mfgObj
        : mfgObj && typeof mfgObj === "object"
        ? String((mfgObj as Record<string, unknown>)["name"] ?? "")
        : tableSpecs["Manufacturer"] ?? brandRaw;
    const manufacturer = stripUntrustedText(mfgRaw, 100) || null;

    const modelOrMpn = stripUntrustedText(String(node["mpn"] ?? node["model"] ?? node["sku"] ?? tableSpecs["MPN"] ?? ""), 80) || null;
    const gtinRaw = String(node["gtin13"] ?? node["gtin14"] ?? node["gtin"] ?? node["gtin8"] ?? tableSpecs["GTIN"] ?? "").replace(/[^0-9]/g, "");
    const gtin = gtinRaw.length >= 8 && gtinRaw.length <= 14 ? gtinRaw : null;

    const parsedSpecs = extractUnitAndWeightFromSpecs(rawSpecs);
    const grade = normalizeGrade(parsedSpecs.grade, params.categorySlug);

    const nodeImgs: string[] = [];
    const imgField = node["image"];
    if (typeof imgField === "string") nodeImgs.push(imgField);
    else if (Array.isArray(imgField)) {
      for (const item of imgField) {
        if (typeof item === "string") nodeImgs.push(item);
      }
    }

    const ev = [
      makeEv("title", title, title, methodTag, "HIGH"),
      makeEv("brand", brandRaw, brand, methodTag, "HIGH"),
      makeEv("manufacturer", mfgRaw, manufacturer, methodTag, "HIGH"),
      makeEv("modelOrMpn", modelOrMpn, modelOrMpn, methodTag, "HIGH"),
      makeEv("gtin", gtinRaw || null, gtin, methodTag, "HIGH"),
      makeEv("grade", parsedSpecs.grade, grade, params.isFixture ? "fixture" : "spec-table", "HIGH"),
      makeEv("sellingUnit", parsedSpecs.sellingUnit, parsedSpecs.sellingUnit, params.isFixture ? "fixture" : "spec-table", "HIGH"),
      makeEv("bagWeightKg", parsedSpecs.bagWeightKg ? `${parsedSpecs.bagWeightKg} kg` : null, parsedSpecs.bagWeightKg ? String(parsedSpecs.bagWeightKg) : null, params.isFixture ? "fixture" : "spec-table", "HIGH"),
    ].filter((x): x is EvidenceItem => Boolean(x));

    // NOTE: Competitor research role NEVER keeps offers, prices, descriptions, or reviews.
    return {
      title,
      brand,
      manufacturer,
      modelOrMpn,
      gtin,
      categoryHint: stripUntrustedText(String(node["category"] ?? params.categorySlug), 80) || params.categorySlug,
      grade,
      cementType: parsedSpecs.cementType,
      densityClass: parsedSpecs.densityClass,
      bagWeightKg: parsedSpecs.bagWeightKg,
      packSize: parsedSpecs.packSize,
      sellingUnit: parsedSpecs.sellingUnit,
      baseUnit: parsedSpecs.sellingUnit === "bag" ? "kg" : parsedSpecs.sellingUnit,
      dimensions: normalizeDimensions(parsedSpecs.dimensions),
      rawSpecs,
      standards: parsedSpecs.standards.map((code) => ({
        code,
        evidenceUrl: params.sourceRole === "specification" ? params.sourceUrl : null,
        verified: params.sourceRole === "specification",
      })),
      imageRefs: Array.from(new Set([...nodeImgs, ...pageImages])),
      rawJsonLd,
      evidence: ev,
      warnings,
    };
  });
}
