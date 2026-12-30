import fs from "fs";
import path from "path";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import {
  OpsImportsClient,
  type ImportBatchView,
  type ImportCandidateView,
  type ImportSourceView,
} from "@/components/ops-imports-client";

export const dynamic = "force-dynamic";

function loadLocalSources(): ImportSourceView[] {
  const p = path.join(process.cwd(), "catalogue-importer", "config", "sources.json");
  if (!fs.existsSync(p)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(p, "utf8")) as Array<Record<string, unknown>>;
    return raw.map((s) => ({
      id: String(s.id ?? ""),
      name: String(s.name ?? ""),
      baseUrl: String(s.baseUrl ?? ""),
      roles: Array.isArray(s.roles) ? s.roles.map(String) : [],
      status: String(s.status ?? "DISABLED"),
      enabled: Boolean(s.enabled),
      rateLimitMs: Number(s.rateLimitMs ?? 3000),
      maxPages: Number(s.maxPages ?? 25),
      decisionReason: String(s.decisionReason ?? ""),
    }));
  } catch {
    return [];
  }
}

function loadLocalReportBatch(): ImportBatchView | null {
  const reportsDir = path.join(process.cwd(), "catalogue-importer", "reports");
  const latestFile = path.join(reportsDir, "latest-batch.txt");
  if (!fs.existsSync(latestFile)) return null;
  try {
    const batchId = fs.readFileSync(latestFile, "utf8").trim();
    const summaryPath = path.join(reportsDir, batchId, "summary.json");
    const candsPath = path.join(reportsDir, batchId, "candidates.json");
    if (!fs.existsSync(summaryPath) || !fs.existsSync(candsPath)) return null;
    const summary = JSON.parse(fs.readFileSync(summaryPath, "utf8")) as Record<string, unknown>;
    const cands = JSON.parse(fs.readFileSync(candsPath, "utf8")) as Array<Record<string, unknown>>;
    return {
      id: batchId,
      code: batchId,
      status: "PREVIEW",
      isFixture: true,
      sourceType: "LOCAL_REPORT",
      counts: {
        totalCandidates: Number(summary.totalCandidates ?? cands.length),
      },
      createdAt: String(summary.createdAt ?? new Date().toISOString()),
      candidates: cands.map((c, idx) => ({
        id: String(c.externalKey ?? idx),
        externalKey: String(c.externalKey ?? idx),
        categorySlug: String(c.categorySlug ?? ""),
        brand: c.brand ? String(c.brand) : null,
        modelOrMpn: c.modelOrMpn ? String(c.modelOrMpn) : null,
        grade: c.grade ? String(c.grade) : null,
        sellingUnit: c.sellingUnit ? String(c.sellingUnit) : null,
        variantKey: String(c.variantKey ?? ""),
        sourceId: String(c.sourceId ?? ""),
        sourceUrl: String(c.sourceUrl ?? ""),
        isFixture: Boolean(c.isFixture),
        status: String(c.status ?? "PENDING_REVIEW"),
        reviewerDecision: "PENDING",
        purchaseMode: c.purchaseMode === "DIRECT" ? "DIRECT" : "RFQ",
        missingPrice: Boolean(c.missingPrice ?? true),
        taReviewRequired: true,
        conflicts: Array.isArray(c.conflicts) ? c.conflicts.map(String) : [],
        warnings: Array.isArray(c.warnings) ? c.warnings.map(String) : [],
        media: (c.media as ImportCandidateView["media"]) ?? null,
        generated: (c.generated as ImportCandidateView["generated"]) ?? null,
        evidence: Array.isArray(c.evidence) ? (c.evidence as ImportCandidateView["evidence"]) : [],
        importedProductId: null,
      })),
    };
  } catch {
    return null;
  }
}

export default async function OpsImportsPage() {
  const actor = await getOptionalActor(await headers());
  if (!actor) redirect("/auth");
  if (!canManageProcurement(actor.globalRole)) redirect("/");

  let sources: ImportSourceView[] = [];
  let batches: ImportBatchView[] = [];

  try {
    const dbSources = await prisma.importSource.findMany({ orderBy: { code: "asc" } });
    if (dbSources.length > 0) {
      sources = dbSources.map((s) => ({
        id: s.code,
        name: s.name,
        baseUrl: s.baseUrl,
        roles: Array.isArray(s.rolesJson) ? s.rolesJson.map(String) : [],
        status: s.status,
        enabled: s.enabled,
        rateLimitMs: s.rateLimitMs,
        maxPages: s.maxPages,
        decisionReason: s.decisionReason,
      }));
    }
    const dbBatches = await prisma.importBatch.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { candidates: { orderBy: [{ categorySlug: "asc" }, { externalKey: "asc" }] } },
    });
    batches = dbBatches.map((b) => ({
      id: b.id,
      code: b.code,
      status: b.status,
      isFixture: b.isFixture,
      sourceType: "DB",
      counts: (b.countsJson as Record<string, number>) ?? {},
      createdAt: b.createdAt.toISOString(),
      candidates: b.candidates.map((c) => ({
        id: c.id,
        externalKey: c.externalKey,
        categorySlug: c.categorySlug,
        brand: c.brand,
        modelOrMpn: c.modelOrMpn,
        grade: c.grade,
        sellingUnit: c.sellingUnit,
        variantKey: c.variantKey,
        sourceId: c.sourceId,
        sourceUrl: c.sourceUrl,
        isFixture: c.isFixture,
        status: c.status,
        reviewerDecision: c.reviewerDecision,
        purchaseMode: c.purchaseMode,
        missingPrice: c.missingPrice,
        taReviewRequired: c.taReviewRequired,
        conflicts: Array.isArray(c.conflictsJson) ? c.conflictsJson.map(String) : [],
        warnings: Array.isArray(c.warningsJson) ? c.warningsJson.map(String) : [],
        media: (c.mediaJson as ImportCandidateView["media"]) ?? null,
        generated: (c.generatedJson as ImportCandidateView["generated"]) ?? null,
        evidence: Array.isArray(c.evidenceJson) ? (c.evidenceJson as ImportCandidateView["evidence"]) : [],
        importedProductId: c.importedProductId,
      })),
    }));
  } catch {
    // Tables may not be pushed in every environment yet; fallback gracefully to local report preview
  }

  if (sources.length === 0) sources = loadLocalSources();
  if (batches.length === 0) {
    const localBatch = loadLocalReportBatch();
    if (localBatch) batches = [localBatch];
  }

  return <OpsImportsClient sources={sources} batches={batches} />;
}
