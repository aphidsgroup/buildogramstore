import fs from "fs";
import path from "path";
import crypto from "crypto";
import { spawnSync } from "child_process";
import { PrismaClient, type Prisma } from "@prisma/client";
import {
  SourceRegistryEntrySchema,
  type MediaManifestEntry,
  type NormalizedCandidate,
  type SourceRegistryEntry,
} from "../src/modules/importer/domain/types";
import { buildIdentityKeys, deduplicateCandidates } from "../src/modules/importer/domain/dedup";
import { generateOriginalContent } from "../src/modules/importer/domain/content-generator";
import { buildMissingAssetRow, csvEscape } from "../src/modules/importer/domain/media-rights";
import { extractStructuredProductFromHtml } from "./lib/extractor";
import { buildSyntheticPilotPages, generateSyntheticFixtureMedia } from "./lib/fixtures";
import { processAuthorizedMediaEntry } from "./lib/image-processor";
import { crawlLiveSource } from "./lib/crawler";

const ROOT = process.cwd();
const SOURCES_PATH = path.join(ROOT, "catalogue-importer", "config", "sources.json");
const REPORTS_ROOT = path.join(ROOT, "catalogue-importer", "reports");
const DATA_ROOT = path.join(ROOT, ".importer-data");

function loadSources(): SourceRegistryEntry[] {
  const raw = JSON.parse(fs.readFileSync(SOURCES_PATH, "utf8")) as unknown[];
  return raw.map((x) => SourceRegistryEntrySchema.parse(x));
}

function getArg(flag: string, fallback?: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1] && !process.argv[idx + 1]!.startsWith("--")) {
    return process.argv[idx + 1];
  }
  return fallback;
}

function hasFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

function assertNotProduction(envName: string) {
  if (envName === "production" || process.env.APP_ENV === "production") {
    throw new Error("REFUSED: catalogue importer will never mutate production data automatically.");
  }
}

function getPrismaForDb(): PrismaClient | null {
  const url = process.env.IMPORTER_DATABASE_URL || process.env.TEST_DATABASE_URL || "";
  if (!url) return null;
  return new PrismaClient({ datasources: { db: { url } } });
}

function writeCsv(filePath: string, headers: string[], rows: Record<string, unknown>[]) {
  const lines = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => csvEscape(r[h])).join(",")),
  ];
  fs.writeFileSync(filePath, lines.join("\n"), "utf8");
}

async function cmdAudit() {
  const sources = loadSources();
  fs.mkdirSync(REPORTS_ROOT, { recursive: true });
  const outPath = path.join(REPORTS_ROOT, "source-audit.json");
  const summary = {
    auditedAt: new Date().toISOString(),
    totalSources: sources.length,
    enabledLive: sources.filter((s) => s.status === "ENABLED_LIVE" && s.enabled).length,
    enabledFixture: sources.filter((s) => s.status === "ENABLED_FIXTURE" && s.enabled).length,
    disabled: sources.filter((s) => s.status === "DISABLED").length,
    blocked: sources.filter((s) => s.status === "BLOCKED").length,
    sources,
  };
  fs.writeFileSync(outPath, JSON.stringify(summary, null, 2), "utf8");
  console.log(JSON.stringify({ ok: true, report: outPath, counts: {
    total: summary.totalSources,
    enabledLive: summary.enabledLive,
    enabledFixture: summary.enabledFixture,
    disabled: summary.disabled,
    blocked: summary.blocked,
  }}, null, 2));
}

async function cmdPilot() {
  const dryRun = !hasFlag("--no-dry-run");
  const limit = Math.min(Number(getArg("--limit", "25")) || 25, 25);
  const sources = loadSources();
  const liveSources = sources.filter((s) => s.status === "ENABLED_LIVE" && s.enabled);

  const batchId = `PILOT-${new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14)}-${crypto.randomBytes(2).toString("hex")}`;
  const reportDir = path.join(REPORTS_ROOT, batchId);
  const mediaOutDir = path.join(DATA_ROOT, "media", batchId);
  fs.mkdirSync(reportDir, { recursive: true });

  const fixtureMediaDir = path.join(DATA_ROOT, "fixtures-media");
  const manifest: MediaManifestEntry[] = await generateSyntheticFixtureMedia(fixtureMediaDir);
  const manifestByModel = new Map<string, MediaManifestEntry>();
  for (const m of manifest) {
    if (m.model) manifestByModel.set(m.model.toLowerCase(), m);
  }

  const rawCandidates: NormalizedCandidate[] = [];
  let liveCount = 0;
  let fixtureCount = 0;

  // Attempt live allowlisted sources only if any qualify (currently 0 qualify!)
  for (const src of liveSources) {
    const outcome = await crawlLiveSource({ source: src, urls: [], maxPages: limit });
    console.log(`Live source ${src.id}: ${outcome.pages.length} pages (stopped=${outcome.stoppedReason})`);
    liveCount += outcome.pages.length;
  }

  // Fallback to clearly labelled synthetic pilot fixtures covering Cement, TMT Steel & AAC Blocks
  const pages = buildSyntheticPilotPages().slice(0, limit);
  const seenHashes = new Set<string>();

  for (const page of pages) {
    fixtureCount++;
    const capturedAt = new Date().toISOString();
    const extracted = extractStructuredProductFromHtml({
      html: page.html,
      sourceId: "buildogram-synthetic-fixtures",
      sourceRole: "specification",
      sourceUrl: page.sourceUrl,
      capturedAt,
      categorySlug: page.categorySlug,
      isFixture: true,
    });

    for (const item of extracted) {
      const idKeys = buildIdentityKeys({
        gtin: item.gtin,
        brand: item.brand,
        modelOrMpn: item.modelOrMpn,
        productFamily: item.title,
        categorySlug: page.categorySlug,
        grade: item.grade,
        cementType: item.cementType,
        bagWeightKg: item.bagWeightKg,
        dimensions: item.dimensions,
        densityClass: item.densityClass,
        packSize: item.packSize,
      });

      const warnings = [...item.warnings];
      if (!item.sellingUnit) warnings.push("MISSING_SELLING_UNIT");

      const candidate: NormalizedCandidate = {
        externalKey: page.id,
        productIdentityKey: idKeys.productIdentityKey,
        variantKey: idKeys.variantKey,
        sourceId: "buildogram-synthetic-fixtures",
        sourceRole: "specification",
        sourceUrl: page.sourceUrl,
        capturedAt,
        isFixture: true,
        brand: item.brand,
        manufacturer: item.manufacturer,
        productFamily: item.title,
        modelOrMpn: item.modelOrMpn,
        gtin: item.gtin,
        categorySlug: page.categorySlug,
        cementType: item.cementType,
        grade: item.grade,
        densityClass: item.densityClass,
        dimensions: item.dimensions,
        packSize: item.packSize,
        bagWeightKg: item.bagWeightKg,
        sellingUnit: item.sellingUnit,
        baseUnit: item.baseUnit,
        rawSpecs: item.rawSpecs,
        standards: item.standards,
        evidence: item.evidence,
        rawImageRefs: item.imageRefs,
        media: null,
        generated: null,
        conflicts: [],
        warnings,
        status: "PENDING_REVIEW",
        duplicateOfSku: null,
        missingPrice: true,
        purchaseMode: "RFQ",
      };

      candidate.generated = generateOriginalContent(candidate);
      const manifestEntry = item.modelOrMpn ? manifestByModel.get(item.modelOrMpn.toLowerCase()) : undefined;
      const mediaResult = await processAuthorizedMediaEntry({
        entry: manifestEntry,
        seenHashes,
        outputDir: mediaOutDir,
      });
      candidate.media = mediaResult.assessment;
      if (mediaResult.assessment.status !== "APPROVED") {
        candidate.status = "NEEDS_IMAGE";
      }
      rawCandidates.push(candidate);
    }
  }

  const dedup = deduplicateCandidates(rawCandidates);
  const allRows = [...dedup.unique, ...dedup.duplicates.map((d) => d.candidate)];
  const missingAssets = dedup.unique
    .filter((c) => c.media?.status !== "APPROVED")
    .map((c) => buildMissingAssetRow(c));

  const summary = {
    batchId,
    dryRun,
    createdAt: new Date().toISOString(),
    limit,
    liveSourcesEnabled: liveSources.length,
    livePagesCrawled: liveCount,
    fixturePagesProcessed: fixtureCount,
    totalCandidates: allRows.length,
    uniqueVariants: dedup.unique.length,
    duplicates: dedup.duplicates.length,
    conflicts: dedup.conflicts.length,
    approvedMediaCount: dedup.unique.filter((c) => c.media?.status === "APPROVED").length,
    missingImagesCount: missingAssets.length,
    warningsCount: allRows.reduce((n, r) => n + r.warnings.length, 0),
    unpricedRfqCount: dedup.unique.filter((c) => c.missingPrice && c.purchaseMode === "RFQ").length,
    taReviewRequiredCount: dedup.unique.filter((c) => c.generated?.taReviewRequired).length,
    categories: dedup.unique.reduce<Record<string, number>>((acc, c) => {
      acc[c.categorySlug] = (acc[c.categorySlug] ?? 0) + 1;
      return acc;
    }, {}),
  };

  fs.writeFileSync(path.join(reportDir, "summary.json"), JSON.stringify(summary, null, 2), "utf8");
  fs.writeFileSync(path.join(reportDir, "candidates.json"), JSON.stringify(allRows, null, 2), "utf8");
  fs.writeFileSync(path.join(REPORTS_ROOT, "latest-batch.txt"), batchId, "utf8");

  writeCsv(
    path.join(reportDir, "candidates.csv"),
    ["externalKey", "categorySlug", "brand", "modelOrMpn", "grade", "sellingUnit", "variantKey", "status", "mediaStatus", "purchaseMode", "taReviewRequired", "warnings", "conflicts", "sourceUrl"],
    allRows.map((c) => ({
      externalKey: c.externalKey,
      categorySlug: c.categorySlug,
      brand: c.brand,
      modelOrMpn: c.modelOrMpn,
      grade: c.grade,
      sellingUnit: c.sellingUnit,
      variantKey: c.variantKey,
      status: c.status,
      mediaStatus: c.media?.status ?? "NEEDS_IMAGE",
      purchaseMode: c.purchaseMode,
      taReviewRequired: c.generated?.taReviewRequired ?? true,
      warnings: c.warnings.join("; "),
      conflicts: c.conflicts.join("; "),
      sourceUrl: c.sourceUrl,
    }))
  );

  writeCsv(
    path.join(reportDir, "missing-assets.csv"),
    ["brand", "model", "variant", "category", "requested_image", "missing_permission", "source_url", "status", "reason"],
    missingAssets as unknown as Record<string, unknown>[]
  );

  console.log(JSON.stringify({ ok: true, reportDir, summary }, null, 2));
}

async function cmdReview() {
  const latestFile = path.join(REPORTS_ROOT, "latest-batch.txt");
  const batchId = getArg("--batch") || (fs.existsSync(latestFile) ? fs.readFileSync(latestFile, "utf8").trim() : "");
  if (!batchId) {
    console.error("No pilot batch found. Run `pnpm catalogue:pilot --dry-run --limit 25` first.");
    process.exit(1);
  }
  const summaryPath = path.join(REPORTS_ROOT, batchId, "summary.json");
  const summary = JSON.parse(fs.readFileSync(summaryPath, "utf8"));
  console.log(JSON.stringify({
    batchId,
    summary,
    files: {
      summary: path.join(REPORTS_ROOT, batchId, "summary.json"),
      candidatesCsv: path.join(REPORTS_ROOT, batchId, "candidates.csv"),
      candidatesJson: path.join(REPORTS_ROOT, batchId, "candidates.json"),
      missingAssetsCsv: path.join(REPORTS_ROOT, batchId, "missing-assets.csv"),
    },
  }, null, 2));
}

async function cmdImport() {
  const envMode = getArg("--env", "development") ?? "development";
  assertNotProduction(envMode);
  const batchId = getArg("--batch");
  const approvedOnly = hasFlag("--approved-only");
  if (!batchId) throw new Error("Provide --batch <id>");
  if (!approvedOnly) throw new Error("Safety guard: pass --approved-only explicitly.");

  const prisma = getPrismaForDb();
  if (!prisma) {
    console.log(JSON.stringify({ ok: false, reason: "Set IMPORTER_DATABASE_URL or TEST_DATABASE_URL for isolated DB import." }));
    process.exit(1);
  }
  try {
    const batch = await prisma.importBatch.findUnique({
      where: { code: batchId },
      include: { candidates: { where: { reviewerDecision: "APPROVED", importedVariantId: null } } },
    });
    if (!batch) throw new Error(`Batch ${batchId} not found in DB.`);

    let imported = 0;
    await prisma.$transaction(async (tx) => {
      for (const cand of batch.candidates) {
        const media = (cand.mediaJson as { status?: string; cloudinaryUrl?: string } | null) ?? null;
        if (media?.status !== "APPROVED") continue;
        const cat = await tx.category.findUnique({ where: { slug: cand.categorySlug } });
        if (!cat) continue;
        const gen = (cand.generatedJson as { titleEn?: string; titleTa?: string; summaryEn?: string; summaryTa?: string; variantLabelEn?: string; variantLabelTa?: string } | null) ?? {};
        const slug = `draft-${cand.variantKey.replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 72)}`;
        const sku = `IMP-${crypto.createHash("sha1").update(cand.variantKey).digest("hex").slice(0, 10).toUpperCase()}`;

        const prod = await tx.product.create({
          data: {
            slug,
            categoryId: cat.id,
            nameEn: gen.titleEn || cand.productFamily || sku,
            nameTa: gen.titleTa || cand.productFamily || sku,
            summaryEn: gen.summaryEn || "",
            summaryTa: gen.summaryTa || "",
            grade: cand.grade,
            specsJson: (cand.rawSpecsJson as Prisma.InputJsonValue) ?? {},
            isDemo: cand.isFixture,
            active: false, // Draft only — never publish automatically!
          },
        });
        const variant = await tx.variant.create({
          data: {
            sku,
            productId: prod.id,
            labelEn: gen.variantLabelEn || cand.grade || sku,
            labelTa: gen.variantLabelTa || cand.grade || sku,
            unit: cand.sellingUnit || "nos",
            baseUnit: cand.baseUnit || cand.sellingUnit || "nos",
            minQty: "1",
            stepQty: "1",
            defaultMode: "RFQ", // Unpriced items ALWAYS route to Request Quote!
            isDemo: cand.isFixture,
            active: false,
          },
        });
        await tx.importCandidate.update({
          where: { id: cand.id },
          data: {
            status: "IMPORTED",
            importedProductId: prod.id,
            importedVariantId: variant.id,
            importedProductStamp: prod.updatedAt,
            importedVariantStamp: variant.updatedAt,
          },
        });
        imported++;
      }
      await tx.importBatch.update({
        where: { id: batch.id },
        data: { status: imported > 0 ? "IMPORTED" : batch.status, appliedAt: new Date() },
      });
    });
    console.log(JSON.stringify({ ok: true, batchId, imported }, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

async function cmdRollback() {
  const envMode = getArg("--env", "development") ?? "development";
  assertNotProduction(envMode);
  const batchId = getArg("--batch");
  if (!batchId) throw new Error("Provide --batch <id>");

  const prisma = getPrismaForDb();
  if (!prisma) {
    console.log(JSON.stringify({ ok: false, reason: "Set IMPORTER_DATABASE_URL or TEST_DATABASE_URL for isolated DB rollback." }));
    process.exit(1);
  }
  try {
    const batch = await prisma.importBatch.findUnique({
      where: { code: batchId },
      include: { candidates: { where: { importedProductId: { not: null } } } },
    });
    if (!batch) throw new Error(`Batch ${batchId} not found.`);

    let removed = 0;
    let preserved = 0;
    await prisma.$transaction(async (tx) => {
      for (const cand of batch.candidates) {
        if (!cand.importedProductId) continue;
        const prod = await tx.product.findUnique({ where: { id: cand.importedProductId } });
        if (!prod) continue;
        // Preserve any product manually edited after import!
        if (cand.importedProductStamp && prod.updatedAt.getTime() !== cand.importedProductStamp.getTime()) {
          preserved++;
          continue;
        }
        await tx.product.delete({ where: { id: prod.id } });
        await tx.importCandidate.update({
          where: { id: cand.id },
          data: { status: "ROLLED_BACK", importedProductId: null, importedVariantId: null },
        });
        removed++;
      }
      await tx.importBatch.update({
        where: { id: batch.id },
        data: { status: "ROLLED_BACK", rolledBackAt: new Date() },
      });
    });
    console.log(JSON.stringify({ ok: true, batchId, removed, preserved }, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

async function cmdTest() {
  const r = spawnSync("pnpm", ["vitest", "run", "tests/unit/importer.test.ts", "tests/integration/importer-db.test.ts"], {
    stdio: "inherit",
    shell: true,
  });
  process.exit(r.status ?? 1);
}

const sub = process.argv[2];
switch (sub) {
  case "audit":
    cmdAudit();
    break;
  case "pilot":
    cmdPilot();
    break;
  case "review":
    cmdReview();
    break;
  case "import":
    cmdImport();
    break;
  case "rollback":
    cmdRollback();
    break;
  case "test":
    cmdTest();
    break;
  default:
    console.log("Usage: tsx catalogue-importer/cli.ts <audit|pilot|review|import|rollback|test>");
    process.exit(1);
}
