"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export function OpsClientTools({
  orders,
  rfqs,
}: {
  orders: {
    id: string;
    reference: string;
    status: string;
    lines: { id: string; skuSnapshot: string; unit: string; qtyOrdered: string; qtyDelivered: string }[];
  }[];
  rfqs: {
    id: string;
    reference: string;
    status: string;
    lines: { customName: string; unit: string; qty: string }[];
  }[];
}) {
  const router = useRouter();
  const [csvText, setCsvText] = useState(
    "sku,unitPricePaise,freightPaise,taxPercent,stockQty\nDEMO-C01,36500,50000,18,160\nDEMO-C01,37000,50000,18,160\n=CMD,100,0,18,10",
  );
  const [zoneCode, setZoneCode] = useState("CHN-WEST");
  const [preview, setPreview] = useState<{
    rows: { rowNo: number; sku: string; valid: boolean; errors: string[] }[];
    hasErrors: boolean;
  } | null>(null);
  const [msg, setMsg] = useState("");
  const [applying, setApplying] = useState(false);

  const runPreview = async () => {
    setMsg("");
    const res = await fetch("/api/v1/ops/import-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv: csvText }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data?.error?.message || "Preview failed.");
      return;
    }
    setPreview(data);
  };

  const applyCsv = async () => {
    if (!preview || preview.hasErrors) return;
    setApplying(true);
    setMsg("");
    try {
      const res = await fetch("/api/v1/ops/import-apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zoneCode, csv: csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data?.error?.message || "CSV apply refused.");
        return;
      }
      setMsg(`Applied ${data.updatedCount} validated row(s) atomically to ${zoneCode}.`);
      setPreview(null);
      router.refresh();
    } finally {
      setApplying(false);
    }
  };

  const transitionOrder = async (orderId: string, status: "CONFIRMED" | "SCHEDULED" | "DISPATCHED" | "CLOSED") => {
    setMsg("");
    const res = await fetch(`/api/v1/ops/orders/${orderId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data?.error?.message || "Status transition failed.");
      return;
    }
    setMsg(`Order status updated to ${data.order.status}.`);
    router.refresh();
  };

  const recordPartialDelivery = async (orderId: string, lineId: string, qtyStr: string) => {
    setMsg("");
    const res = await fetch(`/api/v1/ops/orders/${orderId}/deliveries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        notes: "Recorded from Ops Console",
        lines: [{ orderLineId: lineId, qtyDelivered: qtyStr }],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data?.error?.message || "Could not record delivery.");
      return;
    }
    setMsg(`Delivery ${data.delivery.reference} recorded (${data.nextStatus}).`);
    router.refresh();
  };

  const issueSampleQuote = async (rfqId: string, rfqLine: { customName: string; unit: string; qty: string }) => {
    setMsg("");
    const res = await fetch(`/api/v1/ops/quotes/${rfqId}/revisions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        freightPaise: 150000,
        validHours: 48,
        termsNote: "Issued via Ops Console — confirm site access before dispatch.",
        lines: [
          {
            skuSnapshot: "RFQ-LINE",
            nameSnapshot: rfqLine.customName,
            unit: rfqLine.unit,
            qty: rfqLine.qty,
            unitRatePaise: "6200",
            taxBasis: "EXCLUSIVE",
            taxPercent: "18",
          },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data?.error?.message || "Could not issue quote.");
      return;
    }
    setMsg(`Issued ${data.quote.reference} Rev #${data.revision.revisionNo}.`);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {msg && (
        <div className="rounded-xl bg-[var(--info-soft)] border border-blue-200 px-3.5 py-2.5 text-xs font-semibold text-[var(--info)]">
          {msg}
        </div>
      )}

      {/* CSV Import Preview (B17) */}
      <section className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3">
        <h2 className="font-display font-bold text-base text-[var(--ink)]">
          CSV Price & Stock Import Preview
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Validates duplicates, numeric bounds and formula injection BEFORE any database write.
        </p>
        <textarea
          rows={4}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="w-full p-2.5 rounded-xl border border-[var(--border-strong)] font-mono text-xs"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={zoneCode}
            onChange={(e) => setZoneCode(e.target.value)}
            aria-label="Target Chennai zone"
            className="min-h-[40px] px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-bold text-[var(--ink)]"
          >
            <option value="CHN-WEST">CHN-WEST (Porur)</option>
            <option value="CHN-SOUTH">CHN-SOUTH (OMR / Velachery)</option>
            <option value="CHN-CENTRAL">CHN-CENTRAL (Anna Nagar)</option>
          </select>
          <button
            type="button"
            onClick={runPreview}
            className="px-4 min-h-[40px] rounded-xl bg-[var(--ink)] text-white text-xs font-bold"
          >
            Validate CSV preview
          </button>
          {preview && !preview.hasErrors && preview.rows.length > 0 && (
            <button
              type="button"
              onClick={applyCsv}
              disabled={applying}
              className="px-4 min-h-[40px] rounded-xl bg-[var(--success)] text-white text-xs font-bold disabled:opacity-50"
            >
              {applying ? "Applying…" : `Apply ${preview.rows.length} validated row(s)`}
            </button>
          )}
        </div>
        {preview && (
          <div className="overflow-x-auto border border-[var(--border)] rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-[var(--surface-subtle)] border-b border-[var(--border)]">
                <tr>
                  <th className="p-2">Row</th>
                  <th className="p-2">SKU</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Issues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {preview.rows.map((r) => (
                  <tr key={r.rowNo}>
                    <td className="p-2 tabular-nums">{r.rowNo}</td>
                    <td className="p-2 font-mono">{r.sku}</td>
                    <td className={`p-2 font-bold ${r.valid ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
                      {r.valid ? "VALID" : "REJECTED"}
                    </td>
                    <td className="p-2 text-[var(--error)]">{r.errors.join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Active Orders Quick Dispatch (aligned with Mobbin Programa desktop table layout) */}
      <section className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-[var(--ink)]">Recent Orders</h2>
          <span className="text-xs font-semibold text-[var(--text-muted)]">{orders.length} orders</span>
        </div>
        {orders.length === 0 ? (
          <p className="p-4 text-xs text-[var(--text-muted)]">No orders in queue.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[var(--text-muted)] uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-2.5">Reference</th>
                  <th className="px-4 py-2.5">SKU & Qty</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {orders.map((o) => {
                  const firstLine = o.lines[0];
                  const rem = firstLine ? Math.max(0, Number(firstLine.qtyOrdered) - Number(firstLine.qtyDelivered)) : 0;
                  return (
                    <tr key={o.id} className="hover:bg-[var(--canvas)]">
                      <td className="px-4 py-3 font-bold text-[var(--ink)] tabular-nums">{o.reference}</td>
                      <td className="px-4 py-3 text-[var(--text)] tabular-nums">
                        {firstLine ? `${firstLine.skuSnapshot}: ${firstLine.qtyDelivered}/${firstLine.qtyOrdered} ${firstLine.unit}` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--ink)] font-bold">
                          {o.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        {o.status === "PLACED" && (
                          <button
                            type="button"
                            onClick={() => transitionOrder(o.id, "CONFIRMED")}
                            className="px-2.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-white font-bold text-[var(--ink)]"
                          >
                            Confirm
                          </button>
                        )}
                        {o.status === "CONFIRMED" && (
                          <button
                            type="button"
                            onClick={() => transitionOrder(o.id, "SCHEDULED")}
                            className="px-2.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-white font-bold text-[var(--ink)]"
                          >
                            Schedule
                          </button>
                        )}
                        {o.status === "SCHEDULED" && (
                          <button
                            type="button"
                            onClick={() => transitionOrder(o.id, "DISPATCHED")}
                            className="px-2.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-white font-bold text-[var(--ink)]"
                          >
                            Dispatch
                          </button>
                        )}
                        {firstLine && rem > 0 && o.status !== "CANCELLED" ? (
                          <button
                            type="button"
                            onClick={() => recordPartialDelivery(o.id, firstLine.id, String(Math.min(rem, Math.ceil(rem / 2))))}
                            className="px-3 py-1.5 rounded-lg bg-[var(--brand-orange-action)] text-white font-bold"
                          >
                            Record receipt ({Math.min(rem, Math.ceil(rem / 2))} {firstLine.unit})
                          </button>
                        ) : o.status === "DELIVERED" ? (
                          <button
                            type="button"
                            onClick={() => transitionOrder(o.id, "CLOSED")}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--success)] text-white font-bold"
                          >
                            Close
                          </button>
                        ) : (
                          <span className="text-[var(--text-muted)]">Complete</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* RFQ Queue */}
      <section className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-2.5">
        <h2 className="font-display font-bold text-base text-[var(--ink)]">RFQ Queue</h2>
        {rfqs.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No RFQs awaiting review.</p>
        ) : (
          <div className="space-y-2">
            {rfqs.map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-[var(--surface-subtle)] flex items-center justify-between gap-2 flex-wrap text-xs">
                <div>
                  <strong className="text-[var(--ink)] tabular-nums">{r.reference}</strong> · {r.status}
                </div>
                {r.lines[0] && (
                  <button
                    type="button"
                    onClick={() => issueSampleQuote(r.id, r.lines[0]!)}
                    className="px-3 py-1.5 rounded-lg bg-[var(--ink)] text-white font-bold"
                  >
                    Issue sample revision
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
