"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, AlertCircle } from "lucide-react";
import { useStore } from "./store-provider";

export interface ReorderLineInput {
  variantId: string | null;
  sku: string;
  productSlug: string;
  name: string;
  unit: string;
  minQty: string;
  stepQty: string;
  qty: string;
  mode: "DIRECT" | "RFQ";
}

export function OrderActionsClient({
  orderId,
  lines,
}: {
  orderId: string;
  lines: ReorderLineInput[];
}) {
  const router = useRouter();
  const { addOrUpdateItem } = useStore();
  const [showIssue, setShowIssue] = useState(false);
  const [kind, setKind] = useState<"SHORTAGE" | "DAMAGE" | "WRONG_ITEM" | "QUALITY" | "OTHER">("SHORTAGE");
  const [qtyAffected, setQtyAffected] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const handleReorder = () => {
    let addedCount = 0;
    for (const l of lines) {
      if (!l.variantId) continue;
      addOrUpdateItem({
        variantId: l.variantId,
        sku: l.sku,
        productSlug: l.productSlug,
        name: l.name,
        variantLabel: l.sku,
        unit: l.unit,
        minQty: l.minQty,
        stepQty: l.stepQty,
        qty: l.qty,
        mode: l.mode,
        isDemo: true,
      });
      addedCount++;
    }
    if (addedCount > 0) {
      router.push("/cart");
    }
  };

  const submitDiscrepancy = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch(`/api/v1/orders/${orderId}/discrepancies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, qtyAffected: qtyAffected || null, notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data?.error?.message || "Could not submit report.");
        return;
      }
      setMsg("Discrepancy report logged for review.");
      setNotes("");
      setQtyAffected("");
      setShowIssue(false);
      router.refresh();
    } catch {
      setErr("Network error. Your notes are preserved.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleReorder}
          className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[var(--brand-orange-action)] hover:bg-[var(--brand-orange-action-hover)] text-white text-xs font-bold"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reorder with fresh prices
        </button>
        <button
          type="button"
          onClick={() => setShowIssue((v) => !v)}
          className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl border border-[var(--border-strong)] bg-white hover:bg-[var(--surface-subtle)] text-xs font-bold text-[var(--ink)]"
        >
          <AlertCircle className="w-3.5 h-3.5 text-[var(--warning)]" />
          Report shortage / issue
        </button>
      </div>

      {msg && (
        <div className="rounded-xl bg-[var(--success-soft)] border border-emerald-200 px-3 py-2 text-xs font-semibold text-[var(--success)]">
          {msg}
        </div>
      )}

      {showIssue && (
        <form onSubmit={submitDiscrepancy} className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as typeof kind)}
              aria-label="Issue type"
              className="h-10 px-2.5 rounded-xl border border-[var(--border-strong)] text-sm font-semibold"
            >
              <option value="SHORTAGE">Shortage</option>
              <option value="DAMAGE">Damaged goods</option>
              <option value="WRONG_ITEM">Wrong item / grade</option>
              <option value="QUALITY">Quality concern</option>
              <option value="OTHER">Other</option>
            </select>
            <input
              type="text"
              inputMode="decimal"
              placeholder="Affected qty (optional)"
              value={qtyAffected}
              onChange={(e) => setQtyAffected(e.target.value)}
              className="h-10 px-3 rounded-xl border border-[var(--border-strong)] text-sm tabular-nums"
            />
          </div>
          <textarea
            required
            minLength={5}
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Describe delivery variance, bag count or weighbridge note…"
            className="w-full p-2.5 rounded-xl border border-[var(--border-strong)] text-sm"
          />
          {err && <p className="text-xs font-semibold text-[var(--error)]">{err}</p>}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setShowIssue(false)} className="px-3.5 h-9 rounded-lg border text-xs font-bold">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="px-4 h-9 rounded-lg bg-[var(--ink)] text-white text-xs font-bold">
              {busy ? "Submitting…" : "Submit report"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
