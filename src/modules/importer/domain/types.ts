import { z } from "zod";

export const SourceRoleSchema = z.enum(["research", "specification", "media", "offer"]);
export type SourceRole = z.infer<typeof SourceRoleSchema>;

export const SourceStatusSchema = z.enum([
  "ENABLED_LIVE",
  "ENABLED_FIXTURE",
  "DISABLED",
  "BLOCKED",
]);
export type SourceStatus = z.infer<typeof SourceStatusSchema>;

export const CandidateStatusSchema = z.enum([
  "PENDING_REVIEW",
  "NEEDS_IMAGE",
  "CONFLICT",
  "DUPLICATE",
  "APPROVED",
  "REJECTED",
  "IMPORTED",
  "ROLLED_BACK",
]);
export type CandidateStatus = z.infer<typeof CandidateStatusSchema>;

export const MediaReviewStatusSchema = z.enum([
  "APPROVED",
  "NEEDS_IMAGE",
  "REJECTED_WATERMARK",
  "REJECTED_RIGHTS",
  "REJECTED_FORMAT",
  "EXPIRED",
  "DUPLICATE_IMAGE",
]);
export type MediaReviewStatus = z.infer<typeof MediaReviewStatusSchema>;

export const PriorityCategorySchema = z.object({
  slug: z.string(),
  nameEn: z.string(),
  nameTa: z.string(),
  pilot: z.boolean().default(false),
  defaultUnit: z.string(),
  defaultBaseUnit: z.string(),
  iconKey: z.string(),
});
export type PriorityCategory = z.infer<typeof PriorityCategorySchema>;

export const PRIORITY_CATEGORIES: readonly PriorityCategory[] = [
  { slug: "cement", nameEn: "Cement", nameTa: "சிமெண்ட்", pilot: true, defaultUnit: "bag", defaultBaseUnit: "kg", iconKey: "cement" },
  { slug: "tmt-steel", nameEn: "TMT Steel", nameTa: "டிஎம்டி கம்பி", pilot: true, defaultUnit: "kg", defaultBaseUnit: "kg", iconKey: "steel" },
  { slug: "m-sand", nameEn: "M-Sand", nameTa: "எம்-சாண்ட்", pilot: false, defaultUnit: "cft", defaultBaseUnit: "cft", iconKey: "sand" },
  { slug: "p-sand", nameEn: "P-Sand", nameTa: "பி-சாண்ட்", pilot: false, defaultUnit: "cft", defaultBaseUnit: "cft", iconKey: "sand" },
  { slug: "aggregates-jalli", nameEn: "Aggregates and Jalli", nameTa: "ஜல்லி", pilot: false, defaultUnit: "cft", defaultBaseUnit: "cft", iconKey: "jalli" },
  { slug: "red-bricks", nameEn: "Red Bricks", nameTa: "செங்கல்", pilot: false, defaultUnit: "nos", defaultBaseUnit: "nos", iconKey: "brick" },
  { slug: "aac-blocks", nameEn: "AAC Blocks", nameTa: "ஏஏசி கற்கள்", pilot: true, defaultUnit: "nos", defaultBaseUnit: "nos", iconKey: "aac" },
  { slug: "ready-mix-concrete", nameEn: "Ready Mix Concrete", nameTa: "ரெடி மிக்ஸ் கான்கிரீட்", pilot: false, defaultUnit: "cum", defaultBaseUnit: "cum", iconKey: "rmc" },
  { slug: "waterproofing", nameEn: "Waterproofing", nameTa: "நீர்க்காப்பு", pilot: false, defaultUnit: "litre", defaultBaseUnit: "litre", iconKey: "waterproofing" },
  { slug: "plumbing", nameEn: "Plumbing", nameTa: "பிளம்பிங்", pilot: false, defaultUnit: "nos", defaultBaseUnit: "nos", iconKey: "plumbing" },
  { slug: "electrical", nameEn: "Electrical", nameTa: "மின்சாரப் பொருட்கள்", pilot: false, defaultUnit: "coil", defaultBaseUnit: "m", iconKey: "electrical" },
  { slug: "tiles-flooring", nameEn: "Tiles and Flooring", nameTa: "டைல்ஸ்", pilot: false, defaultUnit: "sqft", defaultBaseUnit: "sqft", iconKey: "tiles" },
  { slug: "paints", nameEn: "Paints", nameTa: "வண்ணப்பூச்சுகள்", pilot: false, defaultUnit: "litre", defaultBaseUnit: "litre", iconKey: "paint" },
  { slug: "sanitaryware", nameEn: "Sanitaryware", nameTa: "சுகாதார சாதனங்கள்", pilot: false, defaultUnit: "nos", defaultBaseUnit: "nos", iconKey: "plumbing" },
  { slug: "hardware", nameEn: "Hardware", nameTa: "ஹார்டுவேர்", pilot: false, defaultUnit: "kg", defaultBaseUnit: "kg", iconKey: "hardware" },
  { slug: "construction-chemicals", nameEn: "Construction Chemicals", nameTa: "கட்டுமான வேதிப்பொருட்கள்", pilot: false, defaultUnit: "litre", defaultBaseUnit: "litre", iconKey: "waterproofing" },
  { slug: "doors-windows", nameEn: "Doors and Windows", nameTa: "கதவுகள் மற்றும் ஜன்னல்கள்", pilot: false, defaultUnit: "nos", defaultBaseUnit: "nos", iconKey: "door" },
  { slug: "roofing-materials", nameEn: "Roofing Materials", nameTa: "கூரைப் பொருட்கள்", pilot: false, defaultUnit: "sqft", defaultBaseUnit: "sqft", iconKey: "roof" },
  { slug: "plywood-boards", nameEn: "Plywood and Boards", nameTa: "பிளைவுட்", pilot: false, defaultUnit: "sheet", defaultBaseUnit: "sqft", iconKey: "plywood" },
  { slug: "interior-finishing", nameEn: "Interior Finishing Materials", nameTa: "உள் அலங்காரப் பொருட்கள்", pilot: false, defaultUnit: "sqft", defaultBaseUnit: "sqft", iconKey: "tiles" },
];

export const SourceRegistryEntrySchema = z.object({
  id: z.string().min(2).max(80),
  name: z.string().min(2).max(160),
  baseUrl: z.string(),
  allowedHosts: z.array(z.string()).default([]),
  allowedPathPrefixes: z.array(z.string()).default(["/"]),
  termsUrl: z.string().nullable(),
  robotsUrl: z.string().nullable(),
  robotsCheckedAt: z.string().nullable(),
  robotsSummary: z.string().nullable(),
  permissionEvidence: z.string().nullable(),
  roles: z.array(SourceRoleSchema),
  status: SourceStatusSchema,
  enabled: z.boolean().default(false),
  rateLimitMs: z.number().int().min(3000).default(3000),
  maxConcurrency: z.number().int().min(1).max(1).default(1),
  maxPages: z.number().int().min(1).max(25).default(25),
  decisionReason: z.string(),
});
export type SourceRegistryEntry = z.infer<typeof SourceRegistryEntrySchema>;

export const EvidenceItemSchema = z.object({
  field: z.string(),
  rawValue: z.string().nullable(),
  normalizedValue: z.string().nullable(),
  sourceId: z.string(),
  sourceRole: SourceRoleSchema,
  sourceUrl: z.string(),
  capturedAt: z.string(),
  method: z.enum(["json-ld", "spec-table", "selector", "csv", "manifest", "fixture"]),
  confidence: z.enum(["HIGH", "MEDIUM", "LOW"]),
});
export type EvidenceItem = z.infer<typeof EvidenceItemSchema>;

export const DimensionsSchema = z.object({
  lengthMm: z.number().positive().nullable().optional(),
  widthMm: z.number().positive().nullable().optional(),
  heightMm: z.number().positive().nullable().optional(),
  thicknessMm: z.number().positive().nullable().optional(),
  diameterMm: z.number().positive().nullable().optional(),
  lengthM: z.number().positive().nullable().optional(),
});
export type Dimensions = z.infer<typeof DimensionsSchema>;

export const StandardClaimSchema = z.object({
  code: z.string(),
  evidenceUrl: z.string().nullable(),
  verified: z.boolean().default(false),
});
export type StandardClaim = z.infer<typeof StandardClaimSchema>;

export const GeneratedContentSchema = z.object({
  titleEn: z.string(),
  titleTa: z.string(),
  summaryEn: z.string(),
  summaryTa: z.string(),
  variantLabelEn: z.string(),
  variantLabelTa: z.string(),
  metaTitleEn: z.string(),
  metaDescriptionEn: z.string(),
  metaTitleTa: z.string(),
  metaDescriptionTa: z.string(),
  altTextEn: z.string(),
  altTextTa: z.string(),
  searchAliasesEn: z.array(z.string()),
  searchAliasesTa: z.array(z.string()),
  specTable: z.array(z.object({ labelEn: z.string(), labelTa: z.string(), value: z.string() })),
  taReviewRequired: z.boolean().default(true),
});
export type GeneratedContent = z.infer<typeof GeneratedContentSchema>;

export const MediaManifestEntrySchema = z.object({
  assetKey: z.string(),
  productIdentityKey: z.string().optional(),
  variantKey: z.string().optional(),
  sku: z.string().optional(),
  brand: z.string(),
  model: z.string().nullable().optional(),
  variantLabel: z.string().nullable().optional(),
  localPath: z.string().nullable().optional(),
  sourceUrl: z.string().nullable().optional(),
  rightsHolder: z.string().nullable().optional(),
  commercialUseEvidence: z.string().nullable().optional(),
  allowedTransforms: z.array(z.string()).default(["resize", "webp", "avif"]),
  attribution: z.string().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  reviewerDecision: z.enum(["APPROVED", "PENDING", "REJECTED"]).default("PENDING"),
  sourceRole: SourceRoleSchema.default("media"),
});
export type MediaManifestEntry = z.infer<typeof MediaManifestEntrySchema>;

export const MediaAssessmentSchema = z.object({
  assetKey: z.string().nullable(),
  status: MediaReviewStatusSchema,
  sha256: z.string().nullable(),
  mimeType: z.string().nullable(),
  sizeBytes: z.number().int().nullable(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  rightsHolder: z.string().nullable(),
  commercialUseEvidence: z.string().nullable(),
  attribution: z.string().nullable(),
  expiresAt: z.string().nullable(),
  watermarkFlags: z.array(z.string()).default([]),
  storagePath: z.string().nullable(),
  cloudinaryPublicId: z.string().nullable(),
  cloudinaryUrl: z.string().nullable(),
  reason: z.string(),
});
export type MediaAssessment = z.infer<typeof MediaAssessmentSchema>;

export const NormalizedCandidateSchema = z.object({
  externalKey: z.string(),
  productIdentityKey: z.string(),
  variantKey: z.string(),
  sourceId: z.string(),
  sourceRole: SourceRoleSchema,
  sourceUrl: z.string(),
  capturedAt: z.string(),
  isFixture: z.boolean(),
  brand: z.string().nullable(),
  manufacturer: z.string().nullable(),
  productFamily: z.string().nullable(),
  modelOrMpn: z.string().nullable(),
  gtin: z.string().nullable(),
  categorySlug: z.string(),
  cementType: z.string().nullable().optional(),
  grade: z.string().nullable(),
  densityClass: z.string().nullable().optional(),
  dimensions: DimensionsSchema.default({}),
  packSize: z.string().nullable(),
  bagWeightKg: z.number().positive().nullable().optional(),
  sellingUnit: z.string().nullable(),
  baseUnit: z.string().nullable(),
  rawSpecs: z.record(z.string(), z.string()),
  standards: z.array(StandardClaimSchema).default([]),
  evidence: z.array(EvidenceItemSchema).default([]),
  rawImageRefs: z.array(z.string()).default([]),
  media: MediaAssessmentSchema.nullable().default(null),
  generated: GeneratedContentSchema.nullable().default(null),
  conflicts: z.array(z.string()).default([]),
  warnings: z.array(z.string()).default([]),
  status: CandidateStatusSchema.default("PENDING_REVIEW"),
  duplicateOfSku: z.string().nullable().default(null),
  missingPrice: z.boolean().default(true),
  purchaseMode: z.enum(["DIRECT", "RFQ"]).default("RFQ"),
});
export type NormalizedCandidate = z.infer<typeof NormalizedCandidateSchema>;

export interface MissingAssetRow {
  brand: string;
  model: string;
  variant: string;
  category: string;
  requested_image: string;
  missing_permission: string;
  source_url: string;
  status: string;
  reason: string;
}
