"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, CheckCircle2, Plus, Trash2 } from "lucide-react";

interface SeoPage {
  slug: string;
  titleEn: string;
  titleTa: string;
  summaryEn: string;
  summaryTa: string;
  bodyEn: string;
  bodyTa: string;
  metaTitleEn: string | null;
  metaTitleTa: string | null;
  metaDescriptionEn: string | null;
  metaDescriptionTa: string | null;
  canonicalUrl: string | null;
  robotsIndex: boolean;
  llmsSummaryEn: string;
  faqJson: { question: string; answer: string }[];
  keyFactsJson: { label: string; value: string }[];
  published: boolean;
}

export function OpsSeoClient({
  initialDefaultMeta,
  initialPages,
}: {
  initialDefaultMeta: {
    defaultMetaTitle: string;
    defaultMetaDescription: string;
    llmsSummaryEn: string;
    llmsExtraNotes: string;
  };
  initialPages: SeoPage[];
}) {
  const router = useRouter();
  const [globalSeo, setGlobalSeo] = useState(initialDefaultMeta);
  const [pages, setPages] = useState(initialPages);
  const [selectedSlug, setSelectedSlug] = useState(initialPages[0]?.slug ?? "home");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const page = pages.find((p) => p.slug === selectedSlug) ?? pages[0];
  const updatePage = (patch: Partial<SeoPage>) => {
    setPages((prev) => prev.map((p) => (p.slug === selectedSlug ? { ...p, ...patch } : p)));
  };

  const saveGlobal = async () => {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/v1/ops/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(globalSeo),
    });
    setBusy(false);
    setMsg(res.ok ? "Global SEO, GEO & AIO /llms.txt settings saved!" : "Save failed.");
    router.refresh();
  };

  const savePageSeo = async () => {
    if (!page) return;
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/v1/ops/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(page),
    });
    setBusy(false);
    setMsg(res.ok ? `Saved SEO / AEO / GEO for /${page.slug}!` : "Save failed.");
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-2xl text-[var(--ink)]">SEO / AEO / GEO / AIO Studio</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Control search engine meta tags, FAQPage JSON-LD for Answer Engines, entity facts for Generative AI, and live /llms.txt.
          </p>
        </div>
        <div className="flex gap-2 text-xs font-bold">
          <a href="/llms.txt" target="_blank" rel="noreferrer" className="px-3 py-2 rounded-xl bg-[var(--ink)] text-white inline-flex items-center gap-1">
            Preview /llms.txt <ExternalLink className="w-3 h-3" />
          </a>
          <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="px-3 py-2 rounded-xl border bg-white inline-flex items-center gap-1">
            /sitemap.xml <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-[var(--success-soft)] border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-[var(--success)] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      {/* Global GEO / AIO / Default Meta */}
      <section className="bg-white rounded-2xl border border-[var(--border)] p-4 sm:p-5 space-y-3 text-xs">
        <h2 className="font-display font-bold text-base text-[var(--ink)]">Global SEO Defaults & GEO / AIO (/llms.txt)</h2>
        <label className="block space-y-1 font-bold">
          <span>Default Meta Title ({globalSeo.defaultMetaTitle.length}/65 chars)</span>
          <input value={globalSeo.defaultMetaTitle} onChange={(e) => setGlobalSeo({ ...globalSeo, defaultMetaTitle: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" />
        </label>
        <label className="block space-y-1 font-bold">
          <span>Default Meta Description ({globalSeo.defaultMetaDescription.length}/160 chars)</span>
          <textarea rows={2} value={globalSeo.defaultMetaDescription} onChange={(e) => setGlobalSeo({ ...globalSeo, defaultMetaDescription: e.target.value })} className="w-full p-2.5 rounded-xl border font-normal" />
        </label>
        <label className="block space-y-1 font-bold">
          <span>AIO / GEO Brand Entity Summary (fed directly into /llms.txt)</span>
          <textarea rows={3} value={globalSeo.llmsSummaryEn} onChange={(e) => setGlobalSeo({ ...globalSeo, llmsSummaryEn: e.target.value })} className="w-full p-2.5 rounded-xl border font-normal" />
        </label>
        <label className="block space-y-1 font-bold">
          <span>Extra Factual Context for AI Overviews (/llms.txt)</span>
          <textarea rows={2} value={globalSeo.llmsExtraNotes} onChange={(e) => setGlobalSeo({ ...globalSeo, llmsExtraNotes: e.target.value })} placeholder="Verified certifications, working hours, regional delivery rules…" className="w-full p-2.5 rounded-xl border font-normal" />
        </label>
        <div className="flex justify-end">
          <button type="button" disabled={busy} onClick={saveGlobal} className="px-5 h-10 rounded-xl bg-[var(--ink)] text-white font-bold">Save Global SEO / AIO</button>
        </div>
      </section>

      {/* Per-page SEO + AEO + GEO editor */}
      {page && (
        <section className="bg-white rounded-2xl border border-[var(--border)] p-4 sm:p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-display font-bold text-base text-[var(--ink)]">Per-Page SEO, AEO FAQs & GEO Facts</h2>
            <select value={selectedSlug} onChange={(e) => setSelectedSlug(e.target.value)} className="h-9 px-3 rounded-lg border bg-[var(--surface-subtle)] font-bold">
              {pages.map((p) => <option key={p.slug} value={p.slug}>/{p.slug}</option>)}
            </select>
          </div>

          {/* Live Google SERP Preview */}
          <div className="rounded-xl bg-[var(--canvas)] border border-[var(--border)] p-3.5 space-y-0.5">
            <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Search Result Preview</div>
            <div className="text-base font-semibold text-[#1a0dab] truncate">{page.metaTitleEn || page.titleEn}</div>
            <div className="text-[11px] text-[#006621]">buildogram.store/{page.slug === "home" ? "" : `info/${page.slug}`}</div>
            <div className="text-xs text-[#4d5156] line-clamp-2">{page.metaDescriptionEn || page.summaryEn}</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 font-bold">
              <span>SEO Title (EN) — {(page.metaTitleEn || "").length}/65</span>
              <input value={page.metaTitleEn || ""} onChange={(e) => updatePage({ metaTitleEn: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" />
            </label>
            <label className="space-y-1 font-bold">
              <span>Canonical URL (optional)</span>
              <input value={page.canonicalUrl || ""} onChange={(e) => updatePage({ canonicalUrl: e.target.value })} placeholder="Auto-generated self canonical" className="w-full h-10 px-3 rounded-xl border font-normal" />
            </label>
          </div>
          <label className="block space-y-1 font-bold">
            <span>SEO Meta Description (EN) — {(page.metaDescriptionEn || "").length}/160</span>
            <textarea rows={2} value={page.metaDescriptionEn || ""} onChange={(e) => updatePage({ metaDescriptionEn: e.target.value })} className="w-full p-2.5 rounded-xl border font-normal" />
          </label>
          <label className="block space-y-1 font-bold">
            <span>GEO / AIO Concise Summary (for AI citations)</span>
            <input value={page.llmsSummaryEn} onChange={(e) => updatePage({ llmsSummaryEn: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" />
          </label>
          <label className="flex items-center gap-2 font-bold">
            <input type="checkbox" checked={page.robotsIndex} onChange={(e) => updatePage({ robotsIndex: e.target.checked })} /> Allow indexing in search engines (when APP_ENV=production)
          </label>

          {/* AEO FAQ Builder */}
          <div className="space-y-2 border-t pt-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[var(--ink)]">AEO FAQs (auto-outputs FAQPage JSON-LD)</span>
              <button type="button" onClick={() => updatePage({ faqJson: [...page.faqJson, { question: "", answer: "" }] })} className="inline-flex items-center gap-1 text-[var(--brand-orange-action)] font-bold">
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </div>
            {page.faqJson.map((f, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-[var(--surface-subtle)] space-y-1.5 relative">
                <button type="button" onClick={() => updatePage({ faqJson: page.faqJson.filter((_, i) => i !== idx) })} aria-label="Remove FAQ" className="absolute right-2 top-2 text-[var(--error)]">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <input placeholder="Question" value={f.question} onChange={(e) => { const c = [...page.faqJson]; c[idx]!.question = e.target.value; updatePage({ faqJson: c }); }} className="w-[92%] h-9 px-2.5 rounded-lg border bg-white" />
                <textarea rows={2} placeholder="Direct concise answer" value={f.answer} onChange={(e) => { const c = [...page.faqJson]; c[idx]!.answer = e.target.value; updatePage({ faqJson: c }); }} className="w-full p-2 rounded-lg border bg-white" />
              </div>
            ))}
          </div>

          {/* GEO Key Facts */}
          <div className="space-y-2 border-t pt-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[var(--ink)]">GEO Structured Facts (entity clarity for ChatGPT / Gemini / Perplexity)</span>
              <button type="button" onClick={() => updatePage({ keyFactsJson: [...page.keyFactsJson, { label: "", value: "" }] })} className="inline-flex items-center gap-1 text-[var(--brand-orange-action)] font-bold">
                <Plus className="w-3.5 h-3.5" /> Add Fact
              </button>
            </div>
            {page.keyFactsJson.map((f, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-2">
                <input placeholder="Label (e.g. Service City)" value={f.label} onChange={(e) => { const c = [...page.keyFactsJson]; c[idx]!.label = e.target.value; updatePage({ keyFactsJson: c }); }} className="h-9 px-2.5 rounded-lg border" />
                <input placeholder="Value (e.g. Chennai, TN)" value={f.value} onChange={(e) => { const c = [...page.keyFactsJson]; c[idx]!.value = e.target.value; updatePage({ keyFactsJson: c }); }} className="h-9 px-2.5 rounded-lg border" />
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button type="button" disabled={busy} onClick={savePageSeo} className="px-5 h-10 rounded-xl bg-[var(--brand-orange-action)] text-white font-bold">Save Page SEO / AEO / GEO</button>
          </div>
        </section>
      )}
    </div>
  );
}
