"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ShieldAlert } from "lucide-react";
import { useSession } from "@/lib/auth-client";

interface SiteRow {
  id: string;
  label: string;
  pinCode: string;
}

export default function NewRfqPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [sites, setSites] = useState<SiteRow[]>([]);
  const [siteId, setSiteId] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState([
    { customName: "", specification: "Fe550D 12 mm", unit: "kg", qty: "500" },
  ]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/v1/sites")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.sites?.length) {
          setSites(d.sites);
          setSiteId(d.sites[0].id);
        }
      })
      .catch(() => {});
  }, [session?.user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!siteId) {
      setError("Add a delivery site first.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/v1/rfqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, notes, lines }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || "Failed to submit RFQ.");
        return;
      }
      router.push("/quotes");
      router.refresh();
    } catch {
      setError("Network error. Your typed fields are preserved.");
    } finally {
      setBusy(false);
    }
  };

  if (!isPending && !session?.user) {
    return (
      <div className="max-w-md mx-auto mt-6 bg-white rounded-2xl border p-6 text-center space-y-3">
        <p className="font-semibold text-[var(--ink)]">Sign in to submit a quote request.</p>
        <Link href="/auth?next=/quotes/new" className="inline-block px-5 py-2.5 rounded-xl bg-[var(--brand-orange-action)] text-white text-sm font-bold">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--ink)]">
        Request a bulk quotation (RFQ)
      </h1>

      {/* Honest disabled private upload notice per B11 */}
      <div className="rounded-xl bg-[var(--info-soft)] border border-blue-200 p-3 text-xs text-[var(--info)] flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Private BOQ file uploads are disabled until authenticated delivery and virus scanning are configured. Enter your material list manually below.
        </span>
      </div>

      <form onSubmit={submit} className="bg-white rounded-2xl border border-[var(--border)] p-4 sm:p-5 space-y-4">
        <label className="block text-xs font-bold text-[var(--ink)] space-y-1">
          <span>Delivery site</span>
          {sites.length === 0 ? (
            <div className="text-xs font-normal text-[var(--text-muted)]">
              No saved sites yet.{" "}
              <Link href="/sites" className="text-[var(--brand-orange-action)] font-bold underline">
                Add a site first →
              </Link>
            </div>
          ) : (
            <select
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-sm font-semibold"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} — PIN {s.pinCode}
                </option>
              ))}
            </select>
          )}
        </label>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--ink)] uppercase">Material lines</span>
            <button
              type="button"
              onClick={() =>
                setLines((p) => [...p, { customName: "", specification: "", unit: "bag", qty: "100" }])
              }
              className="text-xs font-bold text-[var(--brand-orange-action)] inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add line
            </button>
          </div>
          {lines.map((l, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)]">
              <input
                required
                placeholder="Material (e.g. TMT Steel)"
                value={l.customName}
                onChange={(e) => {
                  const c = [...lines];
                  c[idx]!.customName = e.target.value;
                  setLines(c);
                }}
                className="sm:col-span-5 h-10 px-2.5 rounded-lg border bg-white text-sm"
              />
              <input
                placeholder="Grade / Size"
                value={l.specification}
                onChange={(e) => {
                  const c = [...lines];
                  c[idx]!.specification = e.target.value;
                  setLines(c);
                }}
                className="sm:col-span-3 h-10 px-2.5 rounded-lg border bg-white text-sm"
              />
              <input
                required
                inputMode="decimal"
                placeholder="Qty"
                value={l.qty}
                onChange={(e) => {
                  const c = [...lines];
                  c[idx]!.qty = e.target.value;
                  setLines(c);
                }}
                className="sm:col-span-2 h-10 px-2.5 rounded-lg border bg-white text-sm tabular-nums"
              />
              <div className="sm:col-span-2 flex gap-1">
                <input
                  required
                  placeholder="Unit"
                  value={l.unit}
                  onChange={(e) => {
                    const c = [...lines];
                    c[idx]!.unit = e.target.value;
                    setLines(c);
                  }}
                  className="flex-1 min-w-0 h-10 px-2 rounded-lg border bg-white text-sm"
                />
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setLines((p) => p.filter((_, i) => i !== idx))}
                    className="w-9 h-10 flex items-center justify-center text-[var(--error)]"
                    aria-label="Remove line"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <label className="block text-xs font-bold text-[var(--ink)] space-y-1">
          <span>Site access / unloading notes (optional)</span>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Road width, tractor vs lorry access, preferred morning unloading…"
            className="w-full p-3 rounded-xl border border-[var(--border-strong)] text-sm font-normal"
          />
        </label>

        {error && <p className="text-xs font-semibold text-[var(--error)]">{error}</p>}

        <button
          type="submit"
          disabled={busy || sites.length === 0}
          className="w-full h-12 rounded-xl bg-[var(--ink)] text-white text-sm font-bold disabled:opacity-50"
        >
          {busy ? "Submitting…" : "Submit Quote Request"}
        </button>
      </form>
    </div>
  );
}
