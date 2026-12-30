import { PRIORITY_CATEGORIES, type GeneratedContent, type NormalizedCandidate } from "./types";

const UNIT_TA: Record<string, string> = {
  bag: "மூட்டை",
  kg: "கிலோ",
  ton: "டன்",
  nos: "எண்ணிக்கை",
  cft: "கன அடி",
  cum: "கன மீட்டர்",
  litre: "லிட்டர்",
  coil: "சுருள்",
  sqft: "சதுர அடி",
  sheet: "தாள்",
};

/**
 * Generates completely original English & Tamil catalogue text using deterministic
 * templates fed ONLY by verified structured facts. Never invents prices, warranties,
 * engineering claims, or unverified certifications. Every Tamil string is flagged
 * `taReviewRequired: true` for native engineering sign-off.
 */
export function generateOriginalContent(
  c: Pick<
    NormalizedCandidate,
    | "brand"
    | "productFamily"
    | "modelOrMpn"
    | "categorySlug"
    | "grade"
    | "cementType"
    | "bagWeightKg"
    | "dimensions"
    | "densityClass"
    | "packSize"
    | "sellingUnit"
    | "standards"
    | "rawSpecs"
  >
): GeneratedContent {
  const cat = PRIORITY_CATEGORIES.find((x) => x.slug === c.categorySlug);
  const catEn = cat?.nameEn ?? c.categorySlug;
  const catTa = cat?.nameTa ?? c.categorySlug;
  const brandPart = c.brand?.trim() || "";
  const famPart = c.productFamily?.trim() || catEn;
  const gradePart = c.grade?.trim() || "";
  const verifiedStandards = c.standards.filter((s) => s.verified).map((s) => s.code);

  // Dimension label with explicit axis labels (never ambiguous)
  const dimParts: string[] = [];
  if (c.dimensions.diameterMm) dimParts.push(`${c.dimensions.diameterMm} mm dia`);
  if (c.dimensions.lengthM) dimParts.push(`${c.dimensions.lengthM} m length`);
  if (c.dimensions.lengthMm && c.dimensions.heightMm && c.dimensions.thicknessMm) {
    dimParts.push(`${c.dimensions.lengthMm}×${c.dimensions.heightMm}×${c.dimensions.thicknessMm} mm (L×H×T)`);
  } else {
    if (c.dimensions.lengthMm) dimParts.push(`L ${c.dimensions.lengthMm} mm`);
    if (c.dimensions.widthMm) dimParts.push(`W ${c.dimensions.widthMm} mm`);
    if (c.dimensions.heightMm) dimParts.push(`H ${c.dimensions.heightMm} mm`);
    if (c.dimensions.thicknessMm) dimParts.push(`T ${c.dimensions.thicknessMm} mm`);
  }
  const dimLabel = dimParts.join(", ");
  const weightLabel = c.bagWeightKg ? `${c.bagWeightKg} kg` : c.packSize || "";

  const titleTokens = [brandPart, famPart, gradePart, dimLabel || weightLabel].filter(Boolean);
  const titleEn = titleTokens.join(" ").replace(/\s+/g, " ").trim().slice(0, 110);

  const variantTokens = [gradePart, weightLabel, dimLabel, c.densityClass || ""].filter(Boolean);
  const variantLabelEn = variantTokens.join(" • ") || (c.sellingUnit ? `Per ${c.sellingUnit}` : "Standard spec");
  const unitTa = c.sellingUnit ? UNIT_TA[c.sellingUnit.toLowerCase()] ?? c.sellingUnit : "";
  const variantLabelTa = [variantLabelEn, unitTa ? `(${unitTa})` : ""].filter(Boolean).join(" ").trim();

  const titleTa = [brandPart, catTa, gradePart, weightLabel || dimLabel].filter(Boolean).join(" ").slice(0, 110);

  const summaryBitsEn: string[] = [
    `${titleEn} listed under ${catEn} for Chennai and Tamil Nadu project procurement.`,
  ];
  if (c.sellingUnit) summaryBitsEn.push(`Selling unit: ${c.sellingUnit}.`);
  if (verifiedStandards.length > 0) summaryBitsEn.push(`Reference standard(s): ${verifiedStandards.join(", ")}.`);
  summaryBitsEn.push("Delivered rate, tax basis, and availability are confirmed only via approved Buildogram supplier offers or RFQ.");
  const summaryEn = summaryBitsEn.join(" ");

  const summaryBitsTa: string[] = [
    `${titleTa} — சென்னை மற்றும் தமிழ்நாடு கட்டுமானத் தேவைகளுக்கான ${catTa} பொருள்.`,
  ];
  if (unitTa) summaryBitsTa.push(`விற்பனை அலகு: ${unitTa}.`);
  if (verifiedStandards.length > 0) summaryBitsTa.push(`தரநிலை குறிப்பு: ${verifiedStandards.join(", ")}.`);
  summaryBitsTa.push("அங்கீகரிக்கப்பட்ட சப்ளையர் விலை அல்லது RFQ மூலம் மட்டுமே இறுதி விலை உறுதிப்படுத்தப்படும்.");
  const summaryTa = summaryBitsTa.join(" ");

  const specTable: GeneratedContent["specTable"] = [];
  if (c.brand) specTable.push({ labelEn: "Brand", labelTa: "பிராண்ட்", value: c.brand });
  if (c.modelOrMpn) specTable.push({ labelEn: "Model / MPN", labelTa: "மாடல் / எண்", value: c.modelOrMpn });
  if (c.cementType) specTable.push({ labelEn: "Cement Type", labelTa: "சிமெண்ட் வகை", value: c.cementType });
  if (c.grade) specTable.push({ labelEn: "Grade", labelTa: "தரம் (Grade)", value: c.grade });
  if (c.bagWeightKg) specTable.push({ labelEn: "Bag Weight", labelTa: "மூட்டை எடை", value: `${c.bagWeightKg} kg` });
  if (c.dimensions.diameterMm) specTable.push({ labelEn: "Diameter", labelTa: "விட்டம்", value: `${c.dimensions.diameterMm} mm` });
  if (c.dimensions.lengthM) specTable.push({ labelEn: "Bar Length", labelTa: "கம்பி நீளம்", value: `${c.dimensions.lengthM} m` });
  if (c.dimensions.lengthMm) specTable.push({ labelEn: "Length (L)", labelTa: "நீளம் (L)", value: `${c.dimensions.lengthMm} mm` });
  if (c.dimensions.heightMm) specTable.push({ labelEn: "Height (H)", labelTa: "உயரம் (H)", value: `${c.dimensions.heightMm} mm` });
  if (c.dimensions.thicknessMm) specTable.push({ labelEn: "Thickness (T)", labelTa: "தடிமன் (T)", value: `${c.dimensions.thicknessMm} mm` });
  if (c.densityClass) specTable.push({ labelEn: "Density Class", labelTa: "அடர்த்தி வகை", value: c.densityClass });
  if (c.sellingUnit) specTable.push({ labelEn: "Selling Unit", labelTa: "விற்பனை அலகு", value: c.sellingUnit });
  if (verifiedStandards.length > 0) {
    specTable.push({ labelEn: "Verified Standard", labelTa: "தரநிலை", value: verifiedStandards.join(", ") });
  }

  const aliasesEn = Array.from(
    new Set(
      [titleEn, `${catEn} ${gradePart}`.trim(), c.modelOrMpn || "", `${brandPart} ${catEn}`.trim()]
        .filter((s) => s.length >= 2)
    )
  ).slice(0, 6);
  const aliasesTa = Array.from(
    new Set([titleTa, `${catTa} ${gradePart}`.trim(), catTa].filter((s) => s.length >= 2))
  ).slice(0, 4);

  return {
    titleEn,
    titleTa,
    summaryEn,
    summaryTa,
    variantLabelEn,
    variantLabelTa,
    metaTitleEn: `${titleEn} | Buildogram.store Chennai`.slice(0, 68),
    metaDescriptionEn: summaryEn.slice(0, 158),
    metaTitleTa: `${titleTa} | Buildogram.store சென்னை`.slice(0, 68),
    metaDescriptionTa: summaryTa.slice(0, 158),
    altTextEn: `${titleEn} — verified product reference`.slice(0, 120),
    altTextTa: `${titleTa} — பொருள் குறிப்பு படம்`.slice(0, 120),
    searchAliasesEn: aliasesEn,
    searchAliasesTa: aliasesTa,
    specTable,
    taReviewRequired: true,
  };
}
