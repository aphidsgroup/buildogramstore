"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export function OpsZonesClient({
  zones,
  pins,
}: {
  zones: { id: string; code: string; nameEn: string }[];
  pins: { pinCode: string; localityEn: string; localityTa: string; expressEligible: boolean; active: boolean; zone: { id: string; code: string } }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({ pinCode: "", zoneId: zones[0]?.id ?? "", localityEn: "", localityTa: "", expressEligible: false, active: true });
  const [csvText, setCsvText] = useState("sku,unitPricePaise,freightPaise,taxPercent,stockQty\nDEMO-C01,36500,50000,18,160");
  const [zoneCode, setZoneCode] = useState("CHN-WEST");
  const [preview, setPreview] = useState<{ rows: { rowNo: number; sku: string; valid: boolean; errors: string[] }[]; hasErrors: boolean } | null>(null);
  const [msg, setMsg] = useState("");

  const savePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/v1/ops/pins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, localityTa: form.localityTa || form.localityEn }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data?.error?.message || "PIN save failed.");
      return;
    }
    setMsg(`Saved PIN ${data.pin.pinCode}.`);
    setForm({ ...form, pinCode: "", localityEn: "", localityTa: "" });
    router.refresh();
  };

  const runPreview = async () => {
    const res = await fetch("/api/v1/ops/import-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv: csvText }),
    });
    const data = await res.json();
    if (res.ok) setPreview(data);
    else setMsg(data?.error?.message || "Preview failed.");
  };

  const applyCsv = async () => {
    const res = await fetch("/api/v1/ops/import-apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ zoneCode, csv: csvText }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data?.error?.message || "Apply failed.");
      return;
    }
    setMsg(`Applied ${data.updatedCount} row(s) atomically to ${zoneCode}.`);
    setPreview(null);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display font-bold text-2xl text-[var(--ink)]">Chennai PIN Zones & Bulk CSV</h1>
      {msg && <div className="rounded-xl bg-[var(--info-soft)] border border-blue-200 px-3 py-2 text-xs font-semibold text-[var(--info)]">{msg}</div>}

      <form onSubmit={savePin} className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3 text-xs">
        <div className="font-display font-bold text-sm text-[var(--ink)]">Add / Update Serviceable PIN Code</div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input required pattern="\d{6}" maxLength={6} placeholder="PIN (e.g. 600028)" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, "") })} className="h-10 px-3 rounded-xl border tabular-nums" />
          <select value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })} className="h-10 px-3 rounded-xl border bg-[var(--surface-subtle)]">
            {zones.map((z) => <option key={z.id} value={z.id}>{z.code}</option>)}
          </select>
          <input required placeholder="Locality (English)" value={form.localityEn} onChange={(e) => setForm({ ...form, localityEn: e.target.value })} className="h-10 px-3 rounded-xl border" />
          <input placeholder="Locality (Tamil)" value={form.localityTa} onChange={(e) => setForm({ ...form, localityTa: e.target.value })} className="h-10 px-3 rounded-xl border" />
        </div>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-1.5 font-bold"><input type="checkbox" checked={form.expressEligible} onChange={(e) => setForm({ ...form, expressEligible: e.target.checked })} /> Express eligible</label>
            <label className="flex items-center gap-1.5 font-bold"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label>
          </div>
          <button type="submit" className="px-4 h-9 rounded-lg bg-[var(--brand-orange-action)] text-white font-bold">Save PIN</button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-[var(--surface-subtle)] border-b border-[var(--border)] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="px-4 py-2.5">PIN</th>
              <th className="px-4 py-2.5">Locality</th>
              <th className="px-4 py-2.5">Zone</th>
              <th className="px-4 py-2.5">Express</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {pins.map((p) => (
              <tr key={p.pinCode}>
                <td className="px-4 py-2 font-mono font-bold text-[var(--ink)]">{p.pinCode}</td>
                <td className="px-4 py-2">{p.localityEn} · {p.localityTa}</td>
                <td className="px-4 py-2 font-semibold">{p.zone.code}</td>
                <td className="px-4 py-2">{p.expressEligible ? "Yes" : "Standard"}</td>
                <td className="px-4 py-2 font-bold text-[var(--success)]">{p.active ? "ACTIVE" : "OFF"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3 text-xs">
        <h2 className="font-display font-bold text-base text-[var(--ink)]">Bulk CSV Price & Stock Import</h2>
        <textarea rows={4} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="w-full p-2.5 rounded-xl border font-mono" />
        <div className="flex flex-wrap gap-2 items-center">
          <select value={zoneCode} onChange={(e) => setZoneCode(e.target.value)} className="h-9 px-2.5 rounded-lg border bg-[var(--surface-subtle)] font-bold">
            {zones.map((z) => <option key={z.id} value={z.code}>{z.code}</option>)}
          </select>
          <button type="button" onClick={runPreview} className="px-4 h-9 rounded-lg bg-[var(--ink)] text-white font-bold">Validate preview</button>
          {preview && !preview.hasErrors && preview.rows.length > 0 && (
            <button type="button" onClick={applyCsv} className="px-4 h-9 rounded-lg bg-[var(--success)] text-white font-bold">Apply {preview.rows.length} row(s)</button>
          )}
        </div>
        {preview && (
          <div className="border rounded-xl overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--surface-subtle)] border-b"><tr><th className="p-2">Row</th><th className="p-2">SKU</th><th className="p-2">Status</th><th className="p-2">Errors</th></tr></thead>
              <tbody className="divide-y">
                {preview.rows.map((r) => (
                  <tr key={r.rowNo}>
                    <td className="p-2 tabular-nums">{r.rowNo}</td>
                    <td className="p-2 font-mono">{r.sku}</td>
                    <td className={`p-2 font-bold ${r.valid ? "text-[var(--success)]" : "text-[var(--error)]"}`}>{r.valid ? "VALID" : "REJECTED"}</td>
                    <td className="p-2 text-[var(--error)]">{r.errors.join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
