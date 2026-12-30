import fs from "fs";
import path from "path";
import { PrismaClient, type Prisma } from "@prisma/client";
import type { NormalizedCandidate, SourceRegistryEntry } from "../src/modules/importer/domain/types";

function loadEnv() {
  for (const name of [".env.local", ".env"]) {
    const p = path.join(process.cwd(), name);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
      const i = line.indexOf("=");
      if (i > 0) {
        const k = line.slice(0, i).trim();
        const v = line.slice(i + 1).trim();
        if (!process.env[k]) process.env[k] = v;
      }
    }
  }
}

loadEnv();

async function main() {
  const prisma = new PrismaClient();
  try {
    const root = process.cwd();
    const sourcesPath = path.join(root, "catalogue-importer", "config", "sources.json");
    const sources = JSON.parse(fs.readFileSync(sourcesPath, "utf8")) as SourceRegistryEntry[];

    // 1) Upsert private ImportSource registry rows (zero public storefront impact)
    for (const s of sources) {
      await prisma.importSource.upsert({
        where: { code: s.id },
        update: {
          name: s.name,
          baseUrl: s.baseUrl,
          allowedHostsJson: s.allowedHosts,
          allowedPathsJson: s.allowedPathPrefixes,
          termsUrl: s.termsUrl,
          robotsUrl: s.robotsUrl,
          robotsCheckedAt: s.robotsCheckedAt ? new Date(s.robotsCheckedAt) : null,
          robotsSummary: s.robotsSummary,
          permissionEvidence: s.permissionEvidence,
          rolesJson: s.roles,
          status: s.status,
          enabled: s.enabled,
          rateLimitMs: s.rateLimitMs,
          maxConcurrency: s.maxConcurrency,
          maxPages: s.maxPages,
          decisionReason: s.decisionReason,
        },
        create: {
          code: s.id,
          name: s.name,
          baseUrl: s.baseUrl,
          allowedHostsJson: s.allowedHosts,
          allowedPathsJson: s.allowedPathPrefixes,
          termsUrl: s.termsUrl,
          robotsUrl: s.robotsUrl,
          robotsCheckedAt: s.robotsCheckedAt ? new Date(s.robotsCheckedAt) : null,
          robotsSummary: s.robotsSummary,
          permissionEvidence: s.permissionEvidence,
          rolesJson: s.roles,
          status: s.status,
          enabled: s.enabled,
          rateLimitMs: s.rateLimitMs,
          maxConcurrency: s.maxConcurrency,
          maxPages: s.maxPages,
          decisionReason: s.decisionReason,
        },
      });
    }

    // 2) Upsert latest synthetic pilot batch as PREVIEW (isFixture=true, ZERO live/public products created!)
    const reportsDir = path.join(root, "catalogue-importer", "reports");
    const latestCode = fs.readFileSync(path.join(reportsDir, "latest-batch.txt"), "utf8").trim();
    const summary = JSON.parse(fs.readFileSync(path.join(reportsDir, latestCode, "summary.json"), "utf8")) as Prisma.InputJsonValue;
    const candidates = JSON.parse(fs.readFileSync(path.join(reportsDir, latestCode, "candidates.json"), "utf8")) as NormalizedCandidate[];

    const batch = await prisma.importBatch.upsert({
      where: { code: latestCode },
      update: {
        countsJson: summary,
        sourceAuditJson: sources as unknown as Prisma.InputJsonValue,
        reportDir: `catalogue-importer/reports/${latestCode}`,
      },
      create: {
        code: latestCode,
        envMode: "staging",
        isFixture: true,
        status: "PREVIEW",
        countsJson: summary,
        sourceAuditJson: sources as unknown as Prisma.InputJsonValue,
        reportDir: `catalogue-importer/reports/${latestCode}`,
      },
    });

    for (const c of candidates) {
      await prisma.importCandidate.upsert({
        where: { batchId_externalKey: { batchId: batch.id, externalKey: c.externalKey } },
        update: {
          status: c.status,
          mediaJson: (c.media ?? null) as Prisma.InputJsonValue,
          generatedJson: (c.generated ?? null) as Prisma.InputJsonValue,
          conflictsJson: c.conflicts as Prisma.InputJsonValue,
          warningsJson: c.warnings as Prisma.InputJsonValue,
        },
        create: {
          batchId: batch.id,
          externalKey: c.externalKey,
          productIdentityKey: c.productIdentityKey,
          variantKey: c.variantKey,
          sourceId: c.sourceId,
          sourceRole: c.sourceRole,
          sourceUrl: c.sourceUrl,
          capturedAt: new Date(c.capturedAt),
          isFixture: c.isFixture,
          categorySlug: c.categorySlug,
          brand: c.brand,
          manufacturer: c.manufacturer,
          productFamily: c.productFamily,
          modelOrMpn: c.modelOrMpn,
          gtin: c.gtin,
          grade: c.grade,
          cementType: c.cementType ?? null,
          densityClass: c.densityClass ?? null,
          bagWeightKg: c.bagWeightKg != null ? String(c.bagWeightKg) : null,
          dimensionsJson: c.dimensions as Prisma.InputJsonValue,
          packSize: c.packSize,
          sellingUnit: c.sellingUnit,
          baseUnit: c.baseUnit,
          rawSpecsJson: c.rawSpecs as Prisma.InputJsonValue,
          standardsJson: c.standards as Prisma.InputJsonValue,
          evidenceJson: c.evidence as Prisma.InputJsonValue,
          generatedJson: (c.generated ?? null) as Prisma.InputJsonValue,
          mediaJson: (c.media ?? null) as Prisma.InputJsonValue,
          conflictsJson: c.conflicts as Prisma.InputJsonValue,
          warningsJson: c.warnings as Prisma.InputJsonValue,
          duplicateOfSku: c.duplicateOfSku,
          missingPrice: c.missingPrice,
          purchaseMode: c.purchaseMode,
          status: c.status,
          taReviewRequired: c.generated?.taReviewRequired ?? true,
          reviewerDecision: "PENDING",
        },
      });
    }

    await prisma.importApprovalEvent.create({
      data: {
        batchId: batch.id,
        action: "PILOT_BATCH_SYNCED",
        note: `Synced ${candidates.length} synthetic fixture candidate(s) (PREVIEW only, zero published products).`,
        payloadJson: { code: latestCode, count: candidates.length },
      },
    });

    console.log(JSON.stringify({
      ok: true,
      sourcesSynced: sources.length,
      batchCode: latestCode,
      candidatesSynced: candidates.length,
    }, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
