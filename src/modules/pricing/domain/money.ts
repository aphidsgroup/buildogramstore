import Decimal from "decimal.js";

// Configure exact decimal math: 28 significant digits, HALF_UP rounding per commerce contract.
const ExactDecimal = Decimal.clone({ precision: 28, rounding: Decimal.ROUND_HALF_UP });

export type TaxBasis = "EXCLUSIVE" | "INCLUSIVE" | "UNKNOWN";

export interface PricingLineInput {
  qty: string;
  minQty: string;
  stepQty: string;
  unitPaise: string | null;
  discountPaise?: number;
  taxBasis: TaxBasis;
  taxPercent: string | null;
  freightInclusivePaise: number | null;
  loadingPaise?: number;
  unloadingPaise?: number;
}

export type PricingLineResult =
  | {
      ok: true;
      grossPaise: number;
      discountPaise: number;
      netPaise: number;
      taxPaise: number;
      includedTaxPaise: number;
      freightPaise: number;
      loadingPaise: number;
      unloadingPaise: number;
      totalPaise: number;
    }
  | {
      ok: false;
      code: "RFQ_REQUIRED" | "INVALID_QUANTITY" | "INVALID_MINIMUM" | "INVALID_INCREMENT";
      message: string;
    };

/** Round an ExactDecimal value in paise half-up to a safe integer. */
export function roundToPaise(val: Decimal): number {
  const rounded = val.toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const num = rounded.toNumber();
  if (!Number.isSafeInteger(num)) {
    throw new Error(`Monetary overflow detected: ${rounded.toString()}`);
  }
  return num;
}

const SEALED_PACK_UNITS = new Set([
  "bag",
  "can",
  "pail",
  "drum",
  "carton",
  "box",
  "coil",
  "piece",
  "nos",
  "sheet",
  "kit",
  "set",
  "bottle",
  "pack",
]);

/** Returns true when a selling unit represents an indivisible sealed pack / discrete piece. */
export function isSealedPackUnit(unit: string | null | undefined): boolean {
  if (!unit) return false;
  return SEALED_PACK_UNITS.has(unit.trim().toLowerCase());
}

/** Validate quantity against positive check, optional integer sealed-pack rule, MOQ, and exact step increment. */
export function validateQuantity(
  qtyStr: string,
  minStr: string,
  stepStr: string,
  unit?: string | null,
): { ok: true; qty: Decimal } | { ok: false; code: "INVALID_QUANTITY" | "INVALID_MINIMUM" | "INVALID_INCREMENT"; message: string } {
  let qty: Decimal;
  let min: Decimal;
  let step: Decimal;
  try {
    qty = new ExactDecimal(qtyStr.trim());
    min = new ExactDecimal(minStr);
    step = new ExactDecimal(stepStr);
  } catch {
    return { ok: false, code: "INVALID_QUANTITY", message: "Enter a valid number." };
  }

  if (!qty.isFinite() || qty.lte(0)) {
    return { ok: false, code: "INVALID_QUANTITY", message: "Quantity must be greater than zero." };
  }
  if (isSealedPackUnit(unit) && !qty.isInteger()) {
    return {
      ok: false,
      code: "INVALID_INCREMENT",
      message: `Enter a whole number of ${unit}s — fractions of sealed packs are not allowed.`,
    };
  }
  if (!step.isFinite() || step.lte(0)) {
    return { ok: false, code: "INVALID_INCREMENT", message: "Invalid step configuration." };
  }
  if (qty.lt(min)) {
    return {
      ok: false,
      code: "INVALID_MINIMUM",
      message: `Minimum order quantity is ${min.toString()}.`,
    };
  }
  // Check exact divisibility of (qty - min) by step without binary floating point drift.
  const diff = qty.minus(min);
  const remainder = diff.mod(step);
  if (!remainder.eq(0)) {
    return {
      ok: false,
      code: "INVALID_INCREMENT",
      message: `Enter quantity in steps of ${step.toString()} starting from ${min.toString()}.`,
    };
  }
  return { ok: true, qty };
}

/**
 * Calculate authoritative line pricing using exact decimal arithmetic.
 * Matches examples/pricing-cases.json:
 * - Unknown unit price, tax basis, tax percent, or freight => RFQ_REQUIRED (never billed as 0).
 * - EXCLUSIVE: net = round(qty * unitPaise) - discount; tax = round(net * taxPercent / 100); total = net + tax + freight + loading + unloading
 * - INCLUSIVE: gross = round(qty * unitPaise) - discount; includedTax = round(gross * taxPercent / (100 + taxPercent)); total = gross + freight + loading + unloading
 */
export function calculateLinePrice(input: PricingLineInput): PricingLineResult {
  const qtyCheck = validateQuantity(input.qty, input.minQty, input.stepQty);
  if (!qtyCheck.ok) {
    return qtyCheck;
  }

  if (
    input.unitPaise === null ||
    input.taxBasis === "UNKNOWN" ||
    input.taxPercent === null ||
    input.freightInclusivePaise === null
  ) {
    return {
      ok: false,
      code: "RFQ_REQUIRED",
      message: "Delivered rate, tax, or freight requires a custom quotation.",
    };
  }

  const unitPaise = new ExactDecimal(input.unitPaise);
  const discountPaise = input.discountPaise ?? 0;
  const taxPct = new ExactDecimal(input.taxPercent);
  const loadingPaise = input.loadingPaise ?? 0;
  const unloadingPaise = input.unloadingPaise ?? 0;
  const freightPaise = input.freightInclusivePaise;

  if (unitPaise.lt(0) || discountPaise < 0 || taxPct.lt(0) || freightPaise < 0 || loadingPaise < 0 || unloadingPaise < 0) {
    return { ok: false, code: "RFQ_REQUIRED", message: "Invalid commercial offer term." };
  }

  const grossPaise = roundToPaise(qtyCheck.qty.mul(unitPaise));
  const afterDiscount = Math.max(0, grossPaise - discountPaise);

  if (input.taxBasis === "INCLUSIVE") {
    const divisor = new ExactDecimal(100).plus(taxPct);
    const includedTaxPaise = divisor.eq(0)
      ? 0
      : roundToPaise(new ExactDecimal(afterDiscount).mul(taxPct).div(divisor));
    const netPaise = afterDiscount - includedTaxPaise;
    const totalPaise = afterDiscount + freightPaise + loadingPaise + unloadingPaise;
    return {
      ok: true,
      grossPaise,
      discountPaise,
      netPaise,
      taxPaise: 0,
      includedTaxPaise,
      freightPaise,
      loadingPaise,
      unloadingPaise,
      totalPaise,
    };
  }

  // EXCLUSIVE tax basis
  const netPaise = afterDiscount;
  const taxPaise = roundToPaise(new ExactDecimal(netPaise).mul(taxPct).div(100));
  const totalPaise = netPaise + taxPaise + freightPaise + loadingPaise + unloadingPaise;
  return {
    ok: true,
    grossPaise,
    discountPaise,
    netPaise,
    taxPaise,
    includedTaxPaise: 0,
    freightPaise,
    loadingPaise,
    unloadingPaise,
    totalPaise,
  };
}

/** Format integer paise as Indian Rupee display string (e.g., ₹1,25,000 or ₹3,240.50). */
export function formatInrFromPaise(paise: number, options?: { showDecimals?: boolean }): string {
  const rupees = new ExactDecimal(paise).div(100);
  const showDecimals = options?.showDecimals ?? paise % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees.toNumber());
}

/** Format exact quantity string nicely without trailing decimal zeros. */
export function formatQty(value: string | number | Decimal): string {
  const d = new ExactDecimal(value.toString());
  const num = d.toNumber();
  if (Number.isInteger(num)) {
    return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(num);
  }
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: 1, maximumFractionDigits: 3 }).format(num);
}

/** Safe kg <-> metric tonne exact conversion (1,000 kg = 1 tonne). */
export function convertKgToTonnes(kg: string): string {
  return new ExactDecimal(kg).div(1000).toFixed(3);
}

export function convertTonnesToKg(tonnes: string): string {
  return new ExactDecimal(tonnes).mul(1000).toFixed(0);
}
