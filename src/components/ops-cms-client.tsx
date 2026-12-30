"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";

interface ConfigData {
  brandName: string;
  taglineEn: string;
  taglineTa: string;
  announcementEnabled: boolean;
  announcementEn: string;
  announcementTa: string;
  sellerLegalName: string;
  sellerGstin: string;
  sellerAddress: string;
  supportPhone: string;
  supportEmail: string;
  serviceCity: string;
  serviceAreasText: string;
}

interface PageRow {
  slug: string;
  titleEn: string;
  titleTa: string;
  summaryEn: string;
  summaryTa: string;
  bodyEn: string;
  bodyTa: string;
  published: boolean;
}

export function OpsCmsClient({ initialConfig, initialPages }: { initialConfig: ConfigData; initialPages: PageRow[] }) {
  const router = useRouter();
  const [cfg, setCfg] = useState(initialConfig);
  const [pages, setPages] = useState(initialPages);
  const [selectedSlug, setSelectedSlug] = useState(initialPages[0]?.slug ?? "about");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const activePage = pages.find((p) => p.slug === selectedSlug) ?? pages[0];

  const saveConfig = async () => {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/v1/ops/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    setBusy(false);
    setMsg(res.ok ? "Global storefront settings saved!" : "Failed to save settings.");
    router.refresh();
  };

  const savePage = async () => {
    if (!activePage) return;
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/v1/ops/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(activePage),
    });
    setBusy(false);
    setMsg(res.ok ? `Saved page /${activePage.slug}!` : "Failed to save page.");
    router.refresh();
  };

  const updateActive = (patch: Partial<PageRow>) => {
    setPages((prev) => prev.map((p) => (p.slug === selectedSlug ? { ...p, ...patch } : p)));
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display font-bold text-2xl text-[var(--ink)]">Website Content CMS</h1>
      {msg && (
        <div className="rounded-xl bg-[var(--success-soft)] border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-[var(--success)] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      {/* Global Store Settings */}
      <section className="bg-white rounded-2xl border border-[var(--border)] p-4 sm:p-5 space-y-3 text-xs">
        <h2 className="font-display font-bold text-base text-[var(--ink)]">Global Store Settings & Announcement Bar</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 font-bold"><span>Brand Name</span><input value={cfg.brandName} onChange={(e) => setCfg({ ...cfg, brandName: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
          <label className="space-y-1 font-bold"><span>Service City</span><input value={cfg.serviceCity} onChange={(e) => setCfg({ ...cfg, serviceCity: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
          <label className="space-y-1 font-bold"><span>Tagline (English)</span><input value={cfg.taglineEn} onChange={(e) => setCfg({ ...cfg, taglineEn: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
          <label className="space-y-1 font-bold"><span>Tagline (Tamil)</span><input value={cfg.taglineTa} onChange={(e) => setCfg({ ...cfg, taglineTa: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
          <label className="space-y-1 font-bold"><span>Announcement Bar (English)</span><input value={cfg.announcementEn} onChange={(e) => setCfg({ ...cfg, announcementEn: e.target.value })} placeholder="e.g. Same-day slots open in Porur & OMR" className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
          <label className="space-y-1 font-bold"><span>Announcement Bar (Tamil)</span><input value={cfg.announcementTa} onChange={(e) => setCfg({ ...cfg, announcementTa: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
          <label className="space-y-1 font-bold"><span>Legal Seller Name</span><input value={cfg.sellerLegalName} onChange={(e) => setCfg({ ...cfg, sellerLegalName: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
          <label className="space-y-1 font-bold"><span>GSTIN</span><input value={cfg.sellerGstin} onChange={(e) => setCfg({ ...cfg, sellerGstin: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-mono font-normal" /></label>
          <label className="space-y-1 font-bold"><span>Support Phone</span><input value={cfg.supportPhone} onChange={(e) => setCfg({ ...cfg, supportPhone: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
          <label className="space-y-1 font-bold"><span>Support Email</span><input value={cfg.supportEmail} onChange={(e) => setCfg({ ...cfg, supportEmail: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
        </div>
        <label className="block space-y-1 font-bold"><span>Business Address</span><input value={cfg.sellerAddress} onChange={(e) => setCfg({ ...cfg, sellerAddress: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
        <label className="block space-y-1 font-bold"><span>Chennai Service Areas (for GEO/SEO/llms.txt)</span><input value={cfg.serviceAreasText} onChange={(e) => setCfg({ ...cfg, serviceAreasText: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
        <div className="flex items-center justify-between pt-1">
          <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={cfg.announcementEnabled} onChange={(e) => setCfg({ ...cfg, announcementEnabled: e.target.checked })} /> Enable announcement bar on storefront</label>
          <button type="button" disabled={busy} onClick={saveConfig} className="px-5 h-10 rounded-xl bg-[var(--ink)] text-white font-bold">Save Global Settings</button>
        </div>
      </section>

      {/* Page Content Editor */}
      {activePage && (
        <section className="bg-white rounded-2xl border border-[var(--border)] p-4 sm:p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-display font-bold text-base text-[var(--ink)]">Pages Editor</h2>
            <select value={selectedSlug} onChange={(e) => setSelectedSlug(e.target.value)} className="h-9 px-3 rounded-lg border bg-[var(--surface-subtle)] font-bold">
              {pages.map((p) => <option key={p.slug} value={p.slug}>/{p.slug} — {p.titleEn}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 font-bold"><span>Title (English)</span><input value={activePage.titleEn} onChange={(e) => updateActive({ titleEn: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
            <label className="space-y-1 font-bold"><span>Title (Tamil)</span><input value={activePage.titleTa} onChange={(e) => updateActive({ titleTa: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" /></label>
          </div>
          <label className="block space-y-1 font-bold"><span>Summary (English)</span><textarea rows={2} value={activePage.summaryEn} onChange={(e) => updateActive({ summaryEn: e.target.value })} className="w-full p-2.5 rounded-xl border font-normal" /></label>
          <label className="block space-y-1 font-bold"><span>Body Content (English)</span><textarea rows={5} value={activePage.bodyEn} onChange={(e) => updateActive({ bodyEn: e.target.value })} className="w-full p-2.5 rounded-xl border font-normal" /></label>
          <label className="block space-y-1 font-bold"><span>Body Content (Tamil)</span><textarea rows={4} value={activePage.bodyTa} onChange={(e) => updateActive({ bodyTa: e.target.value })} className="w-full p-2.5 rounded-xl border font-normal" /></label>
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={activePage.published} onChange={(e) => updateActive({ published: e.target.checked })} /> Published</label>
            <button type="button" disabled={busy} onClick={savePage} className="px-5 h-10 rounded-xl bg-[var(--brand-orange-action)] text-white font-bold">Save Page /{activePage.slug}</button>
          </div>
        </section>
      )}
    </div>
  );
}
