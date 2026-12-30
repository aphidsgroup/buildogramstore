import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { isSealedPackUnit, validateQuantity } from "@/modules/pricing/domain/money";
import {
  normaliseSearchTerm,
  extractDimensionTokens,
  extractGradeTokens,
} from "@/modules/catalog/domain/search";
import {
  EXPANSION_NEW_CATEGORIES,
  EXPANSION_PRODUCTS,
  EXISTING_FAMILY_VARIANT_ADDITIONS,
} from "../../catalogue-importer/expansion/verified-catalog-expansion";

describe("Sealed pack quantity rules (Chennai expansion)", () => {
  it("recognises sealed pack units and rejects fractional pack quantities", () => {
    for (const unit of ["bag", "can", "pail", "drum", "carton", "box", "coil", "piece", "nos", "sheet", "kit", "bottle", "pack"]) {
      expect(isSealedPackUnit(unit)).toBe(true);
      const frac = validateQuantity("1.5", "1", "0.5", unit);
      expect(frac.ok).toBe(false);
      if (!frac.ok) {
        expect(frac.message.toLowerCase()).toContain("whole number");
      }
      const whole = validateQuantity("2", "1", "1", unit);
      expect(whole.ok).toBe(true);
    }
  });

  it("still permits fractional continuous units like cum (RMC) and kg", () => {
    expect(isSealedPackUnit("cum")).toBe(false);
    expect(isSealedPackUnit("kg")).toBe(false);
    expect(validateQuantity("3.5", "3", "0.5", "cum").ok).toBe(true);
  });
});

describe("Bilingual search normalisation & strict grade/dimension matching", () => {
  it("normalises Tamil & English terms without conflating Fe500D vs Fe550D", () => {
    expect(normaliseSearchTerm("1.5 mm²")).toBe("1.5sqmm");
    expect(normaliseSearchTerm("1.5 sq.mm")).toBe("1.5sqmm");
    expect(normaliseSearchTerm("கம்பி")).toBe("tmt");
    expect(normaliseSearchTerm("சிமெண்ட்")).toBe("cement");
    expect(normaliseSearchTerm("செங்கல்")).toBe("brick");
    expect(normaliseSearchTerm("ஜல்லி")).toBe("jalli");

    expect(extractDimensionTokens("1.5 mm² Polycab 90m")).toContain("1.5sqmm");
    expect(extractDimensionTokens("12 மிமீ கம்பி")).toContain("12mm");

    const fe500 = extractGradeTokens("12mm Fe500D TMT");
    const fe550 = extractGradeTokens("12mm Fe550D TMT");
    expect(fe500).toEqual(["fe500d"]);
    expect(fe550).toEqual(["fe550d"]);
    expect(fe500).not.toEqual(fe550);
  });
});

describe("52-row research queue & expansion dataset integrity", () => {
  it("contains all 52 unique research queue rows (1..52)", () => {
    const queuePath = path.resolve(process.cwd(), "catalogue-importer", "expansion", "queue-52-research.json");
    const rows = JSON.parse(fs.readFileSync(queuePath, "utf8")) as Array<{ id: number; url: string; mediaStatus: string }>;
    expect(rows).toHaveLength(52);
    const ids = new Set(rows.map((r) => r.id));
    expect(ids.size).toBe(52);
    for (let i = 1; i <= 52; i++) {
      expect(ids.has(i)).toBe(true);
    }
    expect(rows.every((r) => r.mediaStatus === "PHOTO_PENDING")).toBe(true);
  });

  it("has unique product slugs, unique SKUs, valid category refs, and keeps ARS vs CRS & Etira vs Primma separate", () => {
    const validCategories = new Set([
      "cement", "tmt-steel", "sand", "aggregates", "blocks", "bricks",
      "rmc", "waterproofing", "plumbing", "electrical", "hardware", "finishes",
      ...EXPANSION_NEW_CATEGORIES.map((c) => c.slug),
    ]);

    const slugs = new Set<string>();
    const skus = new Set<string>();
    const brandNamesBySlug = new Map<string, string>();

    for (const p of EXPANSION_PRODUCTS) {
      const prevBrand = brandNamesBySlug.get(p.brandSlug);
      if (prevBrand) {
        expect(prevBrand).toBe(p.brandName);
      } else {
        brandNamesBySlug.set(p.brandSlug, p.brandName);
      }
      expect(slugs.has(p.slug)).toBe(false);
      slugs.add(p.slug);
      expect(validCategories.has(p.categorySlug)).toBe(true);
      expect(p.variants.length).toBeGreaterThan(0);
      for (const v of p.variants) {
        expect(skus.has(v.sku)).toBe(false);
        skus.add(v.sku);
      }
    }

    for (const add of EXISTING_FAMILY_VARIANT_ADDITIONS) {
      for (const v of add.variants) {
        expect(skus.has(v.sku)).toBe(false);
        skus.add(v.sku);
      }
    }

    expect(slugs.has("ars-crs-fe550d-tmt-bars")).toBe(true);
    expect(slugs.has("polycab-etira-fr-house-wire")).toBe(true);
    expect(slugs.has("polycab-primma-lf-fr-house-wire")).toBe(true);
    expect(slugs.has("renacon-rapid-wall-panels")).toBe(true);
    expect(slugs.has("centuryply-sainik-710-bwp-plywood")).toBe(true);
    expect(slugs.has("ingco-rh10506-rotary-hammer")).toBe(true);
    expect(slugs.has("ingco-rh150028-rotary-hammer")).toBe(true);
  });

  it("ensures photo-pending.svg fallback exists locally on disk", () => {
    const fallbackPath = path.resolve(process.cwd(), "public", "catalog", "photo-pending.svg");
    expect(fs.existsSync(fallbackPath)).toBe(true);
    const svg = fs.readFileSync(fallbackPath, "utf8");
    expect(svg.toLowerCase()).toContain("photo pending");
  });
});
