"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Pencil, X, Upload, CheckCircle2 } from "lucide-react";

interface ProductSummary {
  id: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  grade: string | null;
  active: boolean;
  isDemo: boolean;
  category: { id: string; nameEn: string };
  imageUrl: string;
  variantCount: number;
  skus: string;
}

interface DetailedProduct {
  id: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  summaryEn: string;
  summaryTa: string;
  categoryId: string;
  grade: string | null;
  active: boolean;
  metaTitleEn: string | null;
  metaTitleTa: string | null;
  metaDescriptionEn: string | null;
  metaDescriptionTa: string | null;
  faqJson: { question: string; answer: string }[];
  keyFactsJson: { label: string; value: string }[];
  media: { url: string; isPrimary: boolean }[];
  aliases: { term: string }[];
  variants: {
    id: string;
    sku: string;
    labelEn: string;
    unit: string;
    minQty: string;
    stepQty: string;
    defaultMode: "DIRECT" | "RFQ";
    active: boolean;
    offers: {
      zoneId: string;
      zone: { code: string };
      mode: "DIRECT" | "RFQ";
      unitPricePaise: string | null;
      costPaise: string | null;
      freightPaise: number | null;
      taxBasis: "EXCLUSIVE" | "INCLUSIVE" | "UNKNOWN";
      taxPercent: string | null;
    }[];
    stockItems: { zoneId: string; availableQty: string }[];
  }[];
}

export function OpsProductsClient({
  initialProducts,
  categories,
  zones,
}: {
  initialProducts: ProductSummary[];
  categories: { id: string; nameEn: string }[];
  zones: { id: string; code: string; nameEn: string }[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState(false);

  const [createForm, setCreateForm] = useState({
    nameEn: "",
    nameTa: "",
    slug: "",
    categoryId: categories[0]?.id ?? "",
    grade: "",
    summaryEn: "",
    sku: "",
    variantLabelEn: "",
    unit: "bag",
    minQty: "10",
    stepQty: "1",
    mode: "DIRECT" as "DIRECT" | "RFQ",
    unitPriceRupees: "",
    freightRupees: "0",
    taxBasis: "EXCLUSIVE" as "EXCLUSIVE" | "INCLUSIVE" | "UNKNOWN",
    taxPercent: "18",
    stockQty: "100",
    aliasesText: "",
    imageUrl: "",
  });

  const [editing, setEditing] = useState<DetailedProduct | null>(null);
  const [editTab, setEditTab] = useState<"content" | "variants" | "seo">("content");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState(zones[0]?.id ?? "");

  const filtered = initialProducts.filter((p) => {
    const q = search.toLowerCase();
    return (
      !q ||
      p.nameEn.toLowerCase().includes(q) ||
      p.skus.toLowerCase().includes(q) ||
      p.category.nameEn.toLowerCase().includes(q)
    );
  });

  const uploadToCloudinary = async (file: File): Promise<{ url: string; publicId: string } | null> => {
    setUploadingImg(true);
    setErr("");
    try {
      const intentRes = await fetch("/api/v1/media/intents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "CATALOG_IMAGE",
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      });
      const intentData = await intentRes.json();
      if (!intentRes.ok) {
        setErr(intentData?.error?.message || "Could not authorise Cloudinary upload.");
        return null;
      }
      const { intent } = intentData;
      const fd = new FormData();
      fd.append("file", file);
      fd.append("api_key", intent.apiKey);
      fd.append("timestamp", String(intent.timestamp));
      fd.append("signature", intent.signature);
      fd.append("folder", intent.folder);
      fd.append("public_id", intent.publicId);
      fd.append("overwrite", "false");

      const upRes = await fetch(intent.uploadUrl, { method: "POST", body: fd });
      const upJson = await upRes.json();
      if (!upRes.ok || !upJson.secure_url) {
        setErr(upJson?.error?.message || "Cloudinary upload failed.");
        return null;
      }
      return { url: upJson.secure_url as string, publicId: upJson.public_id as string };
    } catch {
      setErr("Network error during Cloudinary image upload.");
      return null;
    } finally {
      setUploadingImg(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const res = await fetch("/api/v1/ops/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data?.error?.message || "Failed to create product.");
        return;
      }
      setMsg(`Created product "${data.product.nameEn}"!`);
      setShowCreate(false);
      setCreateForm({ ...createForm, nameEn: "", nameTa: "", slug: "", sku: "", variantLabelEn: "", summaryEn: "", unitPriceRupees: "", aliasesText: "", imageUrl: "" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const openEditor = async (id: string) => {
    setErr("");
    setMsg("");
    const res = await fetch(`/api/v1/ops/products/${id}`);
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message || "Failed to load product.");
      return;
    }
    const p = data.product;
    setEditing({
      ...p,
      faqJson: Array.isArray(p.faqJson) ? p.faqJson : [],
      keyFactsJson: Array.isArray(p.keyFactsJson) ? p.keyFactsJson : [],
    });
    setEditTab("content");
  };

  const saveProductPatch = async () => {
    if (!editing) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const res = await fetch(`/api/v1/ops/products/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameEn: editing.nameEn,
          nameTa: editing.nameTa,
          summaryEn: editing.summaryEn,
          summaryTa: editing.summaryTa,
          categoryId: editing.categoryId,
          grade: editing.grade,
          active: editing.active,
          aliasesText: editing.aliases.map((a) => a.term).join(", "),
          metaTitleEn: editing.metaTitleEn,
          metaTitleTa: editing.metaTitleTa,
          metaDescriptionEn: editing.metaDescriptionEn,
          metaDescriptionTa: editing.metaDescriptionTa,
          faqJson: editing.faqJson,
          keyFactsJson: editing.keyFactsJson,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data?.error?.message || "Failed to save product.");
        return;
      }
      setMsg(`Saved "${editing.nameEn}" (Content, Tamil, SEO, AEO FAQs & GEO Facts).`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const saveVariantZone = async (v: DetailedProduct["variants"][number], formVals: {
    mode: "DIRECT" | "RFQ";
    unitPriceRupees: string;
    costRupees: string;
    freightRupees: string;
    taxBasis: "EXCLUSIVE" | "INCLUSIVE" | "UNKNOWN";
    taxPercent: string;
    minQty: string;
    stepQty: string;
    stockQty: string;
  }) => {
    if (!editing) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const res = await fetch(`/api/v1/ops/products/${editing.id}/variants`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: v.id, zoneId: selectedZoneId, ...formVals, active: v.active }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data?.error?.message || "Failed to update offer.");
        return;
      }
      setMsg(`Updated ${v.sku} pricing/stock revision.`);
      await openEditor(editing.id);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-2xl text-[var(--ink)]">Products & SKUs</h1>
          <p className="text-xs text-[var(--text-muted)]">Add, edit, upload Cloudinary images, price per Chennai zone, and manage product SEO/AEO/GEO.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-xl bg-[var(--brand-orange-action)] text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      {msg && (
        <div className="rounded-xl bg-[var(--success-soft)] border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-[var(--success)] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl bg-[var(--error-soft)] border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[var(--error)]">
          {err}
        </div>
      )}

      {/* Create New Product Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-[var(--border)] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-[var(--ink)]">New Product + First Variant</h2>
            <button type="button" onClick={() => setShowCreate(false)} aria-label="Close"><X className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <input required placeholder="Product name (English)" value={createForm.nameEn} onChange={(e) => setCreateForm({ ...createForm, nameEn: e.target.value, slug: createForm.slug || e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)]" />
            <input placeholder="Product name (Tamil)" value={createForm.nameTa} onChange={(e) => setCreateForm({ ...createForm, nameTa: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)]" />
            <input required placeholder="URL slug (e.g. opc-53-cement)" value={createForm.slug} onChange={(e) => setCreateForm({ ...createForm, slug: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)] font-mono" />
            <select value={createForm.categoryId} onChange={(e) => setCreateForm({ ...createForm, categoryId: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)]">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
            </select>
            <input placeholder="Grade / Standard (e.g. Fe550D)" value={createForm.grade} onChange={(e) => setCreateForm({ ...createForm, grade: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)]" />
            <input required placeholder="SKU (e.g. CHN-C05)" value={createForm.sku} onChange={(e) => setCreateForm({ ...createForm, sku: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)] font-mono" />
            <input required placeholder="Variant label (e.g. 50 kg Bag)" value={createForm.variantLabelEn} onChange={(e) => setCreateForm({ ...createForm, variantLabelEn: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)]" />
            <input required placeholder="Unit (bag, kg, CFT, piece, m3)" value={createForm.unit} onChange={(e) => setCreateForm({ ...createForm, unit: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)]" />
            <input required placeholder="Min order qty" value={createForm.minQty} onChange={(e) => setCreateForm({ ...createForm, minQty: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)] tabular-nums" />
            <select value={createForm.mode} onChange={(e) => setCreateForm({ ...createForm, mode: e.target.value as "DIRECT" | "RFQ" })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)]">
              <option value="DIRECT">DIRECT (Fixed Price)</option>
              <option value="RFQ">RFQ (Quote Required)</option>
            </select>
            {createForm.mode === "DIRECT" && (
              <>
                <input placeholder="Unit Price (₹)" value={createForm.unitPriceRupees} onChange={(e) => setCreateForm({ ...createForm, unitPriceRupees: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)] tabular-nums" />
                <input placeholder="Zone Freight (₹)" value={createForm.freightRupees} onChange={(e) => setCreateForm({ ...createForm, freightRupees: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)] tabular-nums" />
                <select value={createForm.taxBasis} onChange={(e) => setCreateForm({ ...createForm, taxBasis: e.target.value as "EXCLUSIVE" | "INCLUSIVE" | "UNKNOWN" })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)]">
                  <option value="EXCLUSIVE">GST Exclusive</option>
                  <option value="INCLUSIVE">GST Inclusive</option>
                </select>
                <input placeholder="GST % (e.g. 18)" value={createForm.taxPercent} onChange={(e) => setCreateForm({ ...createForm, taxPercent: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)] tabular-nums" />
                <input placeholder="Opening stock qty" value={createForm.stockQty} onChange={(e) => setCreateForm({ ...createForm, stockQty: e.target.value })} className="h-10 px-3 rounded-xl border border-[var(--border-strong)] tabular-nums" />
              </>
            )}
            <input placeholder="Search aliases (comma separated, English/Tamil)" value={createForm.aliasesText} onChange={(e) => setCreateForm({ ...createForm, aliasesText: e.target.value })} className="sm:col-span-2 h-10 px-3 rounded-xl border border-[var(--border-strong)]" />
            <label className="flex items-center gap-2 px-3 h-10 rounded-xl border border-dashed border-[var(--border-strong)] cursor-pointer hover:bg-[var(--surface-subtle)]">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingImg ? "Uploading…" : createForm.imageUrl ? "Image uploaded ✓" : "Upload to Cloudinary"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const res = await uploadToCloudinary(file);
                  if (res) setCreateForm((f) => ({ ...f, imageUrl: res.url }));
                }}
              />
            </label>
          </div>
          <textarea required rows={2} placeholder="Product description / IS specifications summary" value={createForm.summaryEn} onChange={(e) => setCreateForm({ ...createForm, summaryEn: e.target.value })} className="w-full p-3 rounded-xl border border-[var(--border-strong)] text-xs" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 h-10 rounded-xl border text-xs font-bold">Cancel</button>
            <button type="submit" disabled={busy || uploadingImg} className="px-5 h-10 rounded-xl bg-[var(--ink)] text-white text-xs font-bold disabled:opacity-50">
              {busy ? "Creating…" : "Create Product"}
            </button>
          </div>
        </form>
      )}

      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-3" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products, SKU or category…"
          className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[var(--border-strong)] text-sm"
        />
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[var(--text-muted)] uppercase">
              <tr>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">SKUs</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--canvas)]">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <img src={p.imageUrl} alt="" className="w-9 h-9 rounded-lg object-contain bg-[var(--surface-subtle)] border border-[var(--border)] p-0.5 shrink-0" />
                      <div>
                        <div className="font-bold text-[var(--ink)]">{p.nameEn}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{p.grade || p.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-[var(--text)]">{p.category.nameEn}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                    {p.variantCount} · {p.skus}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${p.active ? "bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--error-soft)] text-[var(--error)]"}`}>
                      {p.active ? "ACTIVE" : "HIDDEN"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => openEditor(p.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-white font-bold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                    >
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Full Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-3">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between bg-[var(--ink)] text-white">
              <div>
                <div className="font-display font-bold text-base">{editing.nameEn}</div>
                <div className="text-[11px] text-slate-300 font-mono">/p/{editing.slug}</div>
              </div>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close editor" className="p-1.5 rounded-lg hover:bg-white/10">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex border-b border-[var(--border)] px-4 gap-1 bg-[var(--surface-subtle)]">
              {(["content", "variants", "seo"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setEditTab(tab)}
                  className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition-colors ${
                    editTab === tab ? "border-[var(--brand-orange-action)] text-[var(--brand-orange-action)] bg-white" : "border-transparent text-[var(--text-muted)]"
                  }`}
                >
                  {tab === "content" ? "Content & Media" : tab === "variants" ? "Prices, Stock & SKUs" : "SEO / AEO FAQs / GEO"}
                </button>
              ))}
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
              {editTab === "content" && (
                <>
                  <div className="flex items-center gap-4">
                    <img src={editing.media[0]?.url || "/catalog/hardware.svg"} alt="" className="w-20 h-20 rounded-xl border bg-[var(--surface-subtle)] object-contain p-1" />
                    <div className="space-y-2">
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--ink)] text-white font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingImg ? "Uploading to Cloudinary…" : "Upload New Photo (Cloudinary)"}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const res = await uploadToCloudinary(f);
                            if (res) {
                              await fetch(`/api/v1/ops/products/${editing.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ imageUrl: res.url, imagePublicId: res.publicId }),
                              });
                              await openEditor(editing.id);
                              setMsg("Product photo uploaded to Cloudinary & saved!");
                            }
                          }}
                        />
                      </label>
                      <div className="text-[11px] text-[var(--text-muted)]">JPEG/PNG/WebP/AVIF · max 5 MB · server-signed upload.</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 font-bold">
                      <span>Name (English)</span>
                      <input value={editing.nameEn} onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" />
                    </label>
                    <label className="space-y-1 font-bold">
                      <span>Name (Tamil)</span>
                      <input value={editing.nameTa} onChange={(e) => setEditing({ ...editing, nameTa: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" />
                    </label>
                    <label className="space-y-1 font-bold">
                      <span>Category</span>
                      <select value={editing.categoryId} onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })} className="w-full h-10 px-3 rounded-xl border bg-[var(--surface-subtle)] font-normal">
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1 font-bold">
                      <span>Grade / Standard</span>
                      <input value={editing.grade || ""} onChange={(e) => setEditing({ ...editing, grade: e.target.value })} className="w-full h-10 px-3 rounded-xl border font-normal" />
                    </label>
                  </div>
                  <label className="block space-y-1 font-bold">
                    <span>Summary (English)</span>
                    <textarea rows={2} value={editing.summaryEn} onChange={(e) => setEditing({ ...editing, summaryEn: e.target.value })} className="w-full p-2.5 rounded-xl border font-normal" />
                  </label>
                  <label className="block space-y-1 font-bold">
                    <span>Summary (Tamil)</span>
                    <textarea rows={2} value={editing.summaryTa} onChange={(e) => setEditing({ ...editing, summaryTa: e.target.value })} className="w-full p-2.5 rounded-xl border font-normal" />
                  </label>
                  <label className="block space-y-1 font-bold">
                    <span>Search Aliases (English / Tamil / Tanglish, comma separated)</span>
                    <input value={editing.aliases.map((a) => a.term).join(", ")} onChange={(e) => setEditing({ ...editing, aliases: e.target.value.split(",").map((t) => ({ term: t.trim() })) })} className="w-full h-10 px-3 rounded-xl border font-normal" />
                  </label>
                  <label className="flex items-center gap-2 font-bold">
                    <input type="checkbox" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} />
                    Published & visible on storefront
                  </label>
                </>
              )}

              {editTab === "variants" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold">Chennai Zone:</span>
                    <select value={selectedZoneId} onChange={(e) => setSelectedZoneId(e.target.value)} className="h-9 px-2.5 rounded-lg border bg-[var(--surface-subtle)] font-bold">
                      {zones.map((z) => <option key={z.id} value={z.id}>{z.code} — {z.nameEn}</option>)}
                    </select>
                  </div>
                  {editing.variants.map((v) => {
                    const offer = v.offers.find((o) => o.zoneId === selectedZoneId);
                    const stock = v.stockItems.find((s) => s.zoneId === selectedZoneId);
                    return (
                      <VariantRowEditor
                        key={`${v.id}-${selectedZoneId}`}
                        variant={v}
                        offer={offer}
                        stockQty={stock?.availableQty ?? "0"}
                        busy={busy}
                        onSave={(vals) => saveVariantZone(v, vals)}
                      />
                    );
                  })}
                </div>
              )}

              {editTab === "seo" && (
                <div className="space-y-3">
                  <label className="block space-y-1 font-bold">
                    <span>SEO Meta Title (English) — {(editing.metaTitleEn || "").length}/65</span>
                    <input value={editing.metaTitleEn || ""} onChange={(e) => setEditing({ ...editing, metaTitleEn: e.target.value })} placeholder={editing.nameEn} className="w-full h-10 px-3 rounded-xl border font-normal" />
                  </label>
                  <label className="block space-y-1 font-bold">
                    <span>SEO Meta Description (English) — {(editing.metaDescriptionEn || "").length}/160</span>
                    <textarea rows={2} value={editing.metaDescriptionEn || ""} onChange={(e) => setEditing({ ...editing, metaDescriptionEn: e.target.value })} className="w-full p-2.5 rounded-xl border font-normal" />
                  </label>
                  <div className="space-y-2 border-t pt-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">AEO Structured FAQs (generates FAQPage JSON-LD)</span>
                      <button type="button" onClick={() => setEditing({ ...editing, faqJson: [...editing.faqJson, { question: "", answer: "" }] })} className="text-[var(--brand-orange-action)] font-bold">+ Add FAQ</button>
                    </div>
                    {editing.faqJson.map((f, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-[var(--surface-subtle)] space-y-1.5">
                        <input placeholder="Question" value={f.question} onChange={(e) => { const c = [...editing.faqJson]; c[idx]!.question = e.target.value; setEditing({ ...editing, faqJson: c }); }} className="w-full h-9 px-2.5 rounded-lg border bg-white" />
                        <textarea rows={2} placeholder="Direct factual answer" value={f.answer} onChange={(e) => { const c = [...editing.faqJson]; c[idx]!.answer = e.target.value; setEditing({ ...editing, faqJson: c }); }} className="w-full p-2 rounded-lg border bg-white" />
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2 border-t pt-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">GEO / AIO Key Facts</span>
                      <button type="button" onClick={() => setEditing({ ...editing, keyFactsJson: [...editing.keyFactsJson, { label: "", value: "" }] })} className="text-[var(--brand-orange-action)] font-bold">+ Add Fact</button>
                    </div>
                    {editing.keyFactsJson.map((f, idx) => (
                      <div key={idx} className="grid grid-cols-2 gap-2">
                        <input placeholder="Fact label (e.g. IS Code)" value={f.label} onChange={(e) => { const c = [...editing.keyFactsJson]; c[idx]!.label = e.target.value; setEditing({ ...editing, keyFactsJson: c }); }} className="h-9 px-2.5 rounded-lg border" />
                        <input placeholder="Fact value (e.g. IS 1786)" value={f.value} onChange={(e) => { const c = [...editing.keyFactsJson]; c[idx]!.value = e.target.value; setEditing({ ...editing, keyFactsJson: c }); }} className="h-9 px-2.5 rounded-lg border" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {editTab !== "variants" && (
              <div className="px-5 py-3 border-t border-[var(--border)] flex justify-end gap-2 bg-[var(--canvas)]">
                <button type="button" onClick={() => setEditing(null)} className="px-4 h-10 rounded-xl border text-xs font-bold">Close</button>
                <button type="button" onClick={saveProductPatch} disabled={busy} className="px-5 h-10 rounded-xl bg-[var(--brand-orange-action)] text-white text-xs font-bold">
                  {busy ? "Saving…" : "Save Changes"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function VariantRowEditor({
  variant,
  offer,
  stockQty,
  busy,
  onSave,
}: {
  variant: DetailedProduct["variants"][number];
  offer?: DetailedProduct["variants"][number]["offers"][number];
  stockQty: string;
  busy: boolean;
  onSave: (v: {
    mode: "DIRECT" | "RFQ";
    unitPriceRupees: string;
    costRupees: string;
    freightRupees: string;
    taxBasis: "EXCLUSIVE" | "INCLUSIVE" | "UNKNOWN";
    taxPercent: string;
    minQty: string;
    stepQty: string;
    stockQty: string;
  }) => void;
}) {
  const [f, setF] = useState({
    mode: (offer?.mode ?? variant.defaultMode) as "DIRECT" | "RFQ",
    unitPriceRupees: offer?.unitPricePaise ? String(Number(offer.unitPricePaise) / 100) : "",
    costRupees: offer?.costPaise ? String(Number(offer.costPaise) / 100) : "",
    freightRupees: offer?.freightPaise !== null && offer?.freightPaise !== undefined ? String(offer.freightPaise / 100) : "",
    taxBasis: (offer?.taxBasis ?? "UNKNOWN") as "EXCLUSIVE" | "INCLUSIVE" | "UNKNOWN",
    taxPercent: offer?.taxPercent ?? "18",
    minQty: variant.minQty,
    stepQty: variant.stepQty,
    stockQty,
  });

  return (
    <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="font-bold text-[var(--ink)]">{variant.labelEn} <span className="font-mono text-[var(--text-muted)]">({variant.sku})</span></span>
        <span className="text-[11px] font-semibold">Unit: {variant.unit}</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value as "DIRECT" | "RFQ" })} className="h-9 px-2 rounded-lg border bg-white font-bold">
          <option value="DIRECT">DIRECT</option>
          <option value="RFQ">RFQ</option>
        </select>
        <input placeholder="Price ₹" value={f.unitPriceRupees} onChange={(e) => setF({ ...f, unitPriceRupees: e.target.value })} className="h-9 px-2 rounded-lg border bg-white tabular-nums" />
        <input placeholder="Cost ₹ (private)" value={f.costRupees} onChange={(e) => setF({ ...f, costRupees: e.target.value })} className="h-9 px-2 rounded-lg border bg-white tabular-nums" />
        <input placeholder="Freight ₹" value={f.freightRupees} onChange={(e) => setF({ ...f, freightRupees: e.target.value })} className="h-9 px-2 rounded-lg border bg-white tabular-nums" />
        <select value={f.taxBasis} onChange={(e) => setF({ ...f, taxBasis: e.target.value as "EXCLUSIVE" | "INCLUSIVE" | "UNKNOWN" })} className="h-9 px-2 rounded-lg border bg-white">
          <option value="EXCLUSIVE">GST Excl.</option>
          <option value="INCLUSIVE">GST Incl.</option>
          <option value="UNKNOWN">Tax Unknown</option>
        </select>
        <input placeholder="GST %" value={f.taxPercent} onChange={(e) => setF({ ...f, taxPercent: e.target.value })} className="h-9 px-2 rounded-lg border bg-white tabular-nums" />
        <input placeholder="Min qty" value={f.minQty} onChange={(e) => setF({ ...f, minQty: e.target.value })} className="h-9 px-2 rounded-lg border bg-white tabular-nums" />
        <input placeholder="Stock qty" value={f.stockQty} onChange={(e) => setF({ ...f, stockQty: e.target.value })} className="h-9 px-2 rounded-lg border bg-white tabular-nums" />
      </div>
      <div className="flex justify-end">
        <button type="button" disabled={busy} onClick={() => onSave(f)} className="px-4 h-8 rounded-lg bg-[var(--ink)] text-white font-bold">
          Save Offer & Stock
        </button>
      </div>
    </div>
  );
}
