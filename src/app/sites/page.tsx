"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Plus } from "lucide-react";
import { useSession } from "@/lib/auth-client";

interface SiteItem {
  id: string;
  label: string;
  recipientName: string;
  contactPhone: string;
  addressLine1: string;
  locality: string;
  pinCode: string;
  zone: { nameEn: string } | null;
}

export default function SitesPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [sites, setSites] = useState<SiteItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    label: "",
    recipientName: "",
    contactPhone: "",
    addressLine1: "",
    locality: "Porur",
    pinCode: "600089",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    fetch("/api/v1/sites")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.sites) setSites(d.sites);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (session?.user) load();
  }, [session?.user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/v1/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || "Could not save site.");
        return;
      }
      setShowForm(false);
      setForm({ label: "", recipientName: "", contactPhone: "", addressLine1: "", locality: "", pinCode: "600089" });
      load();
      router.refresh();
    } catch {
      setError("Network error while saving site.");
    } finally {
      setBusy(false);
    }
  };

  if (!isPending && !session?.user) {
    return (
      <div className="max-w-md mx-auto mt-6 bg-white rounded-2xl border border-[var(--border)] p-6 text-center space-y-3">
        <p className="font-semibold text-[var(--ink)]">Sign in to manage delivery sites.</p>
        <Link href="/auth?next=/sites" className="inline-block px-5 py-2.5 rounded-xl bg-[var(--brand-orange-action)] text-white text-sm font-bold">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display font-bold text-xl text-[var(--ink)]">Saved delivery sites</h1>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-xl bg-[var(--brand-orange-action)] text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          Add site
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder="Site label (e.g. Porur Villa Plot 12)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="h-11 px-3 rounded-xl border border-[var(--border-strong)] text-sm" />
            <input required placeholder="Recipient name" value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} className="h-11 px-3 rounded-xl border border-[var(--border-strong)] text-sm" />
            <input required placeholder="Contact phone" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="h-11 px-3 rounded-xl border border-[var(--border-strong)] text-sm" />
            <input required placeholder="Locality (e.g. Porur)" value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} className="h-11 px-3 rounded-xl border border-[var(--border-strong)] text-sm" />
            <input required pattern="\d{6}" maxLength={6} placeholder="6-digit PIN (e.g. 600089)" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, "") })} className="h-11 px-3 rounded-xl border border-[var(--border-strong)] text-sm tabular-nums" />
            <input required placeholder="Street / Plot address" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} className="h-11 px-3 rounded-xl border border-[var(--border-strong)] text-sm" />
          </div>
          {error && <p className="text-xs text-[var(--error)] font-semibold">{error}</p>}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 h-10 rounded-xl border text-xs font-bold">Cancel</button>
            <button type="submit" disabled={busy} className="px-5 h-10 rounded-xl bg-[var(--ink)] text-white text-xs font-bold">
              {busy ? "Saving…" : "Save site"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {sites.map((s) => (
          <div key={s.id} className="bg-white rounded-2xl border border-[var(--border)] p-4 flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[var(--brand-orange-action)] shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="font-bold text-sm text-[var(--ink)]">{s.label}</div>
              <div className="text-xs text-[var(--text)] mt-0.5">{s.addressLine1}, {s.locality} — <strong className="tabular-nums">{s.pinCode}</strong></div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">{s.recipientName} · {s.contactPhone}</div>
              <div className="mt-1.5">
                {s.zone ? (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--success-soft)] text-[var(--success)]">
                    Covered • {s.zone.nameEn}
                  </span>
                ) : (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--warning-soft)] text-[var(--warning)]">
                    Outside coverage • RFQ only
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        {sites.length === 0 && !showForm && (
          <div className="bg-white rounded-2xl border border-[var(--border)] p-6 text-center text-sm text-[var(--text-muted)]">
            No delivery sites saved yet. Add a Chennai plot or project site above.
          </div>
        )}
      </div>
    </div>
  );
}
