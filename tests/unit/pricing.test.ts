import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  calculateLinePrice,
  convertKgToTonnes,
  convertTonnesToKg,
  formatInrFromPaise,
  validateQuantity,
} from "@/modules/pricing/domain/money";
import { calculateTmtEstimate } from "@/modules/catalog/domain/tmt-weight";
import {
  extractDimensionTokens,
  extractGradeTokens,
  normaliseSearchTerm,
  escapeCsvCell,
} from "@/modules/catalog/domain/search";
import { parseAndValidateCatalogCsv } from "@/modules/ops/application/ops-service";
import { canTransitionOrder } from "@/modules/orders/domain/lifecycle";

const fixtures = JSON.parse(
  readFileSync(path.resolve(process.cwd(), "examples/pricing-cases.json"), "utf8"),
) as {
  cases: Array<{
    id: string;
    unit: string;
    qty: string;
    unitPaise?: string;
    discountPaise?: number;
    basis?: "exclusive" | "inclusive";
    taxPercent?: string;
    freightInclusivePaise: number | null;
    min?: string;
    step?: string;
    expectedTotalPaise?: number;
    expectedIncludedTaxPaise?: number;
    expected?: string;
  }>;
};

describe("pricing-cases.json exact decimal fixtures", () => {
  it("matches every synthetic case verbatim", () => {
    for (const c of fixtures.cases) {
      const res = calculateLinePrice({
        qty: c.qty,
        minQty: c.min ?? "1",
        stepQty: c.step ?? (c.id === "fractional" ? "0.5" : "1"),
        unitPaise: c.unitPaise ?? null,
        discountPaise: c.discountPaise ?? 0,
        taxBasis: c.basis === "inclusive" ? "INCLUSIVE" : c.basis === "exclusive" ? "EXCLUSIVE" : "UNKNOWN",
        taxPercent: c.taxPercent ?? null,
        freightInclusivePaise: c.freightInclusivePaise,
      });

      if (c.expected) {
        expect(res.ok, c.id).toBe(false);
        if (!res.ok) expect(res.code, c.id).toBe(c.expected);
      } else {
        expect(res.ok, c.id).toBe(true);
        if (res.ok) {
          expect(res.totalPaise, c.id).toBe(c.expectedTotalPaise);
          if (c.expectedIncludedTaxPaise !== undefined) {
            expect(res.includedTaxPaise, c.id).toBe(c.expectedIncludedTaxPaise);
          }
        }
      }
    }
  });

  it("handles large direct quantities, negative inputs, and formatting (B03)", () => {
    expect(validateQuantity("250", "10", "1").ok).toBe(true);
    expect(validateQuantity("-5", "1", "1").ok).toBe(false);
    expect(validateQuantity("0", "1", "1").ok).toBe(false);
    expect(validateQuantity("12.5", "10", "1").ok).toBe(false);
    expect(validateQuantity("3.5", "3", "0.5").ok).toBe(true);
    expect(formatInrFromPaise(12500000)).toContain("1,25,000");
    expect(convertKgToTonnes("1500")).toBe("1.500");
    expect(convertTonnesToKg("2.5")).toBe("2500");
  });
});

describe("TMT steel theoretical weight estimator (IS 1786)", () => {
  it("computes accurate nominal mass for 12 mm × 12 m × 50 bars", () => {
    const r = calculateTmtEstimate(12, "12", 50);
    expect(r).not.toBeNull();
    expect(r?.isEstimate).toBe(true);
    expect(r?.kgPerMeter).toBe("0.888");
    expect(r?.kgPerBar).toBe("10.66");
    expect(r?.totalKg).toBe("532.8");
    expect(r?.totalTonnes).toBe("0.533");
  });
});

describe("Tamil & English search normalisation", () => {
  it("normalises Tamil mm, tanglish sand & jalli while preserving distinct sizes", () => {
    expect(normaliseSearchTerm("12மிமீ கம்பி")).toContain("12mm");
    expect(normaliseSearchTerm("M-Sand")).toBe("msand");
    expect(normaliseSearchTerm("jelly 20 mm")).toContain("jalli 20mm");
    expect(extractDimensionTokens("20 mm jalli")).toEqual(["20mm"]);
    expect(extractGradeTokens("12mm Fe500D rod")).toEqual(["fe500d"]);
  });
});

describe("CSV validation & formula guard (B17)", () => {
  it("flags duplicate SKUs and formula injection prefixes before DB mutation", () => {
    const csv = "sku,unitPricePaise,freightPaise,taxPercent,stockQty\nDEMO-C01,36000,50000,18,100\nDEMO-C01,37000,50000,18,100\n=CMD,10,0,18,5";
    const preview = parseAndValidateCatalogCsv(csv);
    expect(preview.hasErrors).toBe(true);
    expect(preview.rows[0]?.valid).toBe(true);
    expect(preview.rows[1]?.errors.some((e) => e.includes("Duplicate"))).toBe(true);
    expect(preview.rows[2]?.errors.some((e) => e.includes("Formula"))).toBe(true);
    expect(escapeCsvCell("=SUM(A1)")).toBe("'=SUM(A1)");
  });
});

describe("Order lifecycle invariants", () => {
  it("enforces valid transitions only", () => {
    expect(canTransitionOrder("PLACED", "CONFIRMED")).toBe(true);
    expect(canTransitionOrder("PLACED", "CANCELLED")).toBe(true);
    expect(canTransitionOrder("DISPATCHED", "CANCELLED")).toBe(false);
    expect(canTransitionOrder("DISPATCHED", "PARTIALLY_DELIVERED")).toBe(true);
    expect(canTransitionOrder("DELIVERED", "CLOSED")).toBe(true);
  });
});
