"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldAlert,
  Download,
  RotateCcw,
  Eye,
  DatabaseZap,
  ImageOff,
  FileJson,
} from "lucide-react";

export interface ImportSourceView {
  id: string;
  name: string;
  baseUrl: string;
  roles: string[];
  status: string;
  enabled: boolean;
  rateLimitMs: number;
  maxPages: number;
  decisionReason: string;
}

export interface ImportCandidateView {
  id: string;
  externalKey: string;
  categorySlug: string;
  brand: string | null;
  modelOrMpn: string | null;
  grade: string | null;
  sellingUnit: string | null;
  variantKey: string;
  sourceId: string;
  sourceUrl: string;
  isFixture: boolean;
  status: string;
  reviewerDecision: "PENDING" | "APPROVED" | "REJECTED";
  purchaseMode: "DIRECT" | "RFQ";
  missingPrice: boolean;
  taReviewRequired: boolean;
  conflicts: string[];
  warnings: string[];
  media: {
    status?: string;
    rightsHolder?: string | null;
    commercialUseEvidence?: string | null;
    expiresAt?: string | null;
    reason?: string;
    watermarkFlags?: string[];
  } | null;
  generated: {
    titleEn?: string;
    titleTa?: string;
    summaryEn?: string;
    summaryTa?: string;
    variantLabelEn?: string;
    taReviewRequired?: boolean;
  } | null;
  evidence: Array<{
    field: string;
    rawValue: string | null;
    normalizedValue: string | null;
    method: string;
    confidence: string;
  }>;
  importedProductId: string | null;
}

export interface ImportBatchView {
  id: string;
  code: string;
  status: string;
  isFixture: boolean;
  sourceType: "DB" | "LOCAL_REPORT";
  counts: Record<string, number>;
  createdAt: string;
  candidates: ImportCandidateView[];
}

function statusPill(status: string) {
  if (status === "APPROVED" || status === "ENABLED_LIVE") return "bg-emerald-50 text-emerald-800 border-emerald-200";
  if (status === "ENABLED_FIXTURE" || status === "IMPORTED") return "bg-sky-50 text-sky-800 border-sky-200";
  if (status === "BLOCKED" || status === "REJECTED" || status === "REJECTED_WATERMARK" || status === "EXPIRED") {
    return "bg-red-50 text-red-800 border-red-200";
  }
  if (status === "CONFLICT" || status === "NEEDS_IMAGE" || status === "DUPLICATE_IMAGE") {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function OpsImportsClient({
  sources,
  batches,
}: {
  sources: ImportSourceView[];
  batches: ImportBatchView[];
}) {
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id ?? "");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeCandidate, setActiveCandidate] = useState<ImportCandidateView | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [rowsState, setRowsState] = useState<Record<string, ImportCandidateView[]>>(() => {
    const m: Record<string, ImportCandidateView[]> = {};
    for (const b of batches) m[b.id] = b.candidates;
    return m;
  });

  const activeBatch = batches.find((b) => b.id === selectedBatchId) ?? null;
  const candidates = useMemo(
    () => (activeBatch ? rowsState[activeBatch.id] ?? activeBatch.candidates : []),
    [activeBatch, rowsState]
  );

  const filtered = useMemo(() => {
    if (filterStatus === "ALL") return candidates;
    return candidates.filter(
      (c) => c.status === filterStatus || c.media?.status === filterStatus || c.reviewerDecision === filterStatus
    );
  }, [candidates, filterStatus]);

  const toggleAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([]);
    else setSelectedIds(filtered.map((c) => c.id));
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const downloadMissingAssetsCsv = () => {
    if (!activeBatch) return;
    const missing = candidates.filter((c) => c.media?.status !== "APPROVED");
    const headers = [
      "brand",
      "model",
      "variant",
      "category",
      "requested_image",
      "missing_permission",
      "source_url",
      "status",
      "reason",
    ];
    const lines = [
      headers.join(","),
      ...missing.map((c) =>
        [
          c.brand ?? "",
          c.modelOrMpn ?? "",
          c.generated?.variantLabelEn ?? c.variantKey,
          c.categorySlug,
          `Clean original pack/studio photo for ${c.brand ?? ""} ${c.grade ?? ""}`.trim(),
          "Authorised clean product original + written commercial-use license",
          c.sourceUrl,
          c.media?.status ?? "NEEDS_IMAGE",
          c.media?.reason ?? "No approved media asset matched.",
        ]
          .map(csvCell)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeBatch.code}-missing-assets.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runBatchAction = async (
    payload:
      | { action: "REVIEW_CANDIDATES"; candidateIds: string[]; decision: "APPROVED" | "REJECTED" }
      | { action: "IMPORT_APPROVED_DRAFTS" }
      | { action: "ROLLBACK_BATCH" }
  ) => {
    if (!activeBatch || activeBatch.sourceType !== "DB") {
      setFeedback("This preview comes from local dry-run report JSON. Sync into an isolated dev DB to persist approvals or roll back.");
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/ops/imports/batches/${activeBatch.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error?.message || "Action failed.");
      } else {
        setFeedback(JSON.stringify(json));
        if (payload.action === "REVIEW_CANDIDATES") {
          setRowsState((prev) => ({
            ...prev,
            [activeBatch.id]: (prev[activeBatch.id] ?? []).map((c) =>
              payload.candidateIds.includes(c.id)
                ? { ...c, reviewerDecision: payload.decision, status: payload.decision }
                : c
            ),
          }));
          setSelectedIds([]);
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const approvedMediaCount = candidates.filter((c) => c.media?.status === "APPROVED").length;
  const conflictCount = candidates.filter((c) => c.conflicts.length > 0 || c.status === "CONFLICT").length;
  const dupCount = candidates.filter((c) => c.status === "DUPLICATE").length;
  const missingImgCount = candidates.filter((c) => c.media?.status !== "APPROVED").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--ink)] flex items-center gap-2">
            <DatabaseZap className="w-6 h-6 text-[#B43406]" />
            <span>Catalogue Importer & Rights Review</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Private staging workspace — research records, unapproved candidates, and missing-rights media never leak to public pages, sitemaps, or APIs.
          </p>
        </div>
        {activeBatch && (
          <button
            type="button"
            onClick={downloadMissingAssetsCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-white text-xs font-bold text-[var(--ink)] hover:bg-[var(--surface-subtle)] shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Supplier Missing-Assets CSV ({missingImgCount})</span>
          </button>
        )}
      </div>

      {/* Source Registry Table */}
      <section className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="font-display font-bold text-sm text-[var(--ink)]">Source Registry & Permission Decisions</h2>
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            {sources.filter((s) => s.status === "ENABLED_LIVE").length} live enabled •{" "}
            {sources.filter((s) => s.status === "BLOCKED").length} blocked •{" "}
            {sources.filter((s) => s.status === "DISABLED").length} disabled
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--surface-subtle)] text-[var(--text-muted)] uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-3 py-2.5">Roles</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Rate / Cap</th>
                <th className="px-4 py-2.5">Decision Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {sources.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-bold text-[var(--ink)]">{s.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)] font-mono">{s.baseUrl}</div>
                  </td>
                  <td className="px-3 py-2.5 text-[11px]">{s.roles.join(", ") || "none"}</td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusPill(s.status)}`}>
                      {s.status}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[11px] font-mono tabular-nums">
                    {s.rateLimitMs / 1000}s / {s.maxPages}p
                  </td>
                  <td className="px-4 py-2.5 text-[11px] text-[var(--text)] max-w-md">{s.decisionReason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Batch Selector & KPI Strip */}
      {activeBatch ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white rounded-xl border border-[var(--border)] p-3.5">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Candidates</div>
              <div className="text-xl font-display font-bold text-[var(--ink)] tabular-nums mt-0.5">{candidates.length}</div>
              <div className="text-[10px] text-[var(--text-muted)]">{activeBatch.isFixture ? "Synthetic fixture" : "Live"}</div>
            </div>
            <div className="bg-white rounded-xl border border-[var(--border)] p-3.5">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Approved Media</div>
              <div className="text-xl font-display font-bold text-emerald-700 tabular-nums mt-0.5">{approvedMediaCount}</div>
            </div>
            <div className="bg-white rounded-xl border border-[var(--border)] p-3.5">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Missing / Flagged Img</div>
              <div className="text-xl font-display font-bold text-amber-700 tabular-nums mt-0.5">{missingImgCount}</div>
            </div>
            <div className="bg-white rounded-xl border border-[var(--border)] p-3.5">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Duplicates</div>
              <div className="text-xl font-display font-bold text-slate-700 tabular-nums mt-0.5">{dupCount}</div>
            </div>
            <div className="bg-white rounded-xl border border-[var(--border)] p-3.5">
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Conflicts</div>
              <div className="text-xl font-display font-bold text-red-700 tabular-nums mt-0.5">{conflictCount}</div>
            </div>
          </div>

          {/* Controls */}
          <section className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Select import batch"
                  value={selectedBatchId}
                  onChange={(e) => {
                    setSelectedBatchId(e.target.value);
                    setSelectedIds([]);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] text-xs font-semibold bg-white"
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} ({b.sourceType === "DB" ? "DB" : "Local Report"} • {b.status})
                    </option>
                  ))}
                </select>
                {["ALL", "PENDING_REVIEW", "NEEDS_IMAGE", "CONFLICT", "DUPLICATE", "REJECTED_WATERMARK", "EXPIRED"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFilterStatus(st)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                      filterStatus === st
                        ? "bg-[#0F172A] text-white border-[#0F172A]"
                        : "bg-white text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy || selectedIds.length === 0}
                  onClick={() => runBatchAction({ action: "REVIEW_CANDIDATES", candidateIds: selectedIds, decision: "APPROVED" })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve ({selectedIds.length})
                </button>
                <button
                  type="button"
                  disabled={busy || selectedIds.length === 0}
                  onClick={() => runBatchAction({ action: "REVIEW_CANDIDATES", candidateIds: selectedIds, decision: "REJECTED" })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-700 disabled:opacity-40 text-white text-xs font-bold"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject ({selectedIds.length})
                </button>
                <button
                  type="button"
                  disabled={busy || activeBatch.sourceType !== "DB"}
                  onClick={() => runBatchAction({ action: "IMPORT_APPROVED_DRAFTS" })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F172A] disabled:opacity-40 text-white text-xs font-bold"
                >
                  Import Approved Drafts
                </button>
                <button
                  type="button"
                  disabled={busy || activeBatch.sourceType !== "DB"}
                  onClick={() => runBatchAction({ action: "ROLLBACK_BATCH" })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-300 text-red-700 disabled:opacity-40 text-xs font-bold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Rollback Batch
                </button>
              </div>
            </div>

            {feedback && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 break-all">
                {feedback}
              </div>
            )}

            {/* Candidates Table */}
            <div className="overflow-x-auto border border-[var(--border)] rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-[var(--surface-subtle)] text-[var(--text-muted)] uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="px-3 py-2.5">
                      <input type="checkbox" aria-label="Select all filtered rows" checked={filtered.length > 0 && selectedIds.length === filtered.length} onChange={toggleAll} />
                    </th>
                    <th className="px-3 py-2.5">Product / Variant (EN + TA)</th>
                    <th className="px-3 py-2.5">Unit / Mode</th>
                    <th className="px-3 py-2.5">Media Rights</th>
                    <th className="px-3 py-2.5">Status / Flags</th>
                    <th className="px-3 py-2.5 text-right">Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filtered.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          aria-label={`Select ${c.externalKey}`}
                          checked={selectedIds.includes(c.id)}
                          onChange={() => toggleOne(c.id)}
                        />
                      </td>
                      <td className="px-3 py-2.5 max-w-sm">
                        <div className="font-bold text-[var(--ink)]">{c.generated?.titleEn || c.externalKey}</div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5 font-tamil">
                          {c.generated?.titleTa}{" "}
                          {c.taReviewRequired && (
                            <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-bold">
                              TA review
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5 truncate">{c.variantKey}</div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="font-semibold text-[var(--ink)]">{c.sellingUnit || "missing"}</div>
                        <div className="text-[10px] font-bold text-[#B43406]">{c.missingPrice ? "RFQ (no price)" : c.purchaseMode}</div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusPill(c.media?.status ?? "NEEDS_IMAGE")}`}>
                          {c.media?.status !== "APPROVED" && <ImageOff className="w-3 h-3" />}
                          {c.media?.status ?? "NEEDS_IMAGE"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 space-y-1">
                        <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusPill(c.status)}`}>
                          {c.status}
                        </span>
                        {c.conflicts.length > 0 && (
                          <div className="flex items-center gap-1 text-[10px] text-red-700 font-semibold">
                            <ShieldAlert className="w-3 h-3" /> {c.conflicts[0]}
                          </div>
                        )}
                        {c.warnings.length > 0 && (
                          <div className="flex items-center gap-1 text-[10px] text-amber-800 font-semibold">
                            <AlertTriangle className="w-3 h-3" /> {c.warnings[0]}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => setActiveCandidate(c)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border-strong)] bg-white text-[11px] font-bold hover:bg-slate-50"
                        >
                          <FileJson className="w-3 h-3" /> Evidence
                        </button>
                        {activeBatch.sourceType === "DB" && (
                          <Link
                            href={`/ops/imports/preview/${c.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-[var(--ink)] hover:bg-slate-200"
                          >
                            <Eye className="w-3 h-3" /> Preview
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <div className="bg-white rounded-2xl border border-[var(--border)] p-8 text-center space-y-2">
          <p className="font-display font-bold text-base text-[var(--ink)]">No pilot import batch recorded yet</p>
          <p className="text-xs text-[var(--text-muted)]">
            Run <code className="px-1.5 py-0.5 rounded bg-slate-100">pnpm catalogue:pilot --dry-run --limit 25</code> locally to generate a staging batch report.
          </p>
        </div>
      )}

      {/* Side-by-side Evidence Drawer */}
      {activeCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex justify-end" role="dialog" aria-modal="true">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">{activeCandidate.externalKey}</div>
                <h3 className="font-display font-bold text-base text-[var(--ink)]">{activeCandidate.generated?.titleEn}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCandidate(null)}
                className="px-2.5 py-1 rounded-lg border border-[var(--border)] text-xs font-bold"
              >
                Close
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-[var(--ink)]">Original Generated Summaries</div>
              <p className="p-2.5 rounded-xl bg-slate-50">{activeCandidate.generated?.summaryEn}</p>
              <p className="p-2.5 rounded-xl bg-amber-50/70 font-tamil">{activeCandidate.generated?.summaryTa}</p>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-[var(--ink)]">Media Rights & Validation</div>
              <div className="p-3 rounded-xl border border-[var(--border)] space-y-1">
                <div>Status: <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusPill(activeCandidate.media?.status ?? "NEEDS_IMAGE")}`}>{activeCandidate.media?.status ?? "NEEDS_IMAGE"}</span></div>
                <div>Rights holder: <strong>{activeCandidate.media?.rightsHolder || "missing"}</strong></div>
                <div>Evidence: <span className="font-mono">{activeCandidate.media?.commercialUseEvidence || "none"}</span></div>
                <div>Expires: {activeCandidate.media?.expiresAt || "not specified"}</div>
                <div className="text-[var(--text-muted)]">{activeCandidate.media?.reason}</div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-[var(--ink)]">Per-Field Evidence ({activeCandidate.evidence.length})</div>
              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl">
                {activeCandidate.evidence.map((ev, i) => (
                  <div key={`${ev.field}-${i}`} className="p-2.5 flex justify-between gap-2">
                    <div>
                      <div className="font-bold text-[var(--ink)]">{ev.field}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">raw: {ev.rawValue ?? "null"} → norm: {ev.normalizedValue ?? "null"}</div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">{ev.method} • {ev.confidence}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
