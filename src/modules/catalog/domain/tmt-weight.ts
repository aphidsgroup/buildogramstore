import Decimal from "decimal.js";

/**
 * Nominal TMT steel bar unit weights per IS 1786 (theoretical d² / 162 kg/m reference).
 * Always labeled as THEORETICAL ESTIMATE — never used as measured billing weight.
 */
export interface TmtNominalSpec {
  diameterMm: number;
  kgPerMeter: string;
}

export const TMT_NOMINAL_MASSES: readonly TmtNominalSpec[] = [
  { diameterMm: 6, kgPerMeter: "0.222" },
  { diameterMm: 8, kgPerMeter: "0.395" },
  { diameterMm: 10, kgPerMeter: "0.617" },
  { diameterMm: 12, kgPerMeter: "0.888" },
  { diameterMm: 16, kgPerMeter: "1.580" },
  { diameterMm: 20, kgPerMeter: "2.469" },
  { diameterMm: 25, kgPerMeter: "3.858" },
  { diameterMm: 32, kgPerMeter: "6.321" },
] as const;

export interface TmtEstimateResult {
  diameterMm: number;
  barLengthM: string;
  barCount: number;
  kgPerMeter: string;
  kgPerBar: string;
  totalKg: string;
  totalTonnes: string;
  isEstimate: true;
}

export function calculateTmtEstimate(
  diameterMm: number,
  barLengthM: string,
  barCount: number,
): TmtEstimateResult | null {
  const spec = TMT_NOMINAL_MASSES.find((s) => s.diameterMm === diameterMm);
  if (!spec) return null;
  if (!Number.isInteger(barCount) || barCount <= 0 || barCount > 100000) return null;

  let length: Decimal;
  try {
    length = new Decimal(barLengthM);
  } catch {
    return null;
  }
  if (!length.isFinite() || length.lte(0) || length.gt(24)) return null;

  const perM = new Decimal(spec.kgPerMeter);
  const perBar = perM.mul(length);
  const totalKg = perBar.mul(barCount);
  const totalTonnes = totalKg.div(1000);

  return {
    diameterMm,
    barLengthM: length.toFixed(2),
    barCount,
    kgPerMeter: perM.toFixed(3),
    kgPerBar: perBar.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2),
    totalKg: totalKg.toDecimalPlaces(1, Decimal.ROUND_HALF_UP).toFixed(1),
    totalTonnes: totalTonnes.toDecimalPlaces(3, Decimal.ROUND_HALF_UP).toFixed(3),
    isEstimate: true,
  };
}
