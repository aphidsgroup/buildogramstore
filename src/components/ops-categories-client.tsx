"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

interface CatRow {
  id: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  descriptionEn: string;
  descriptionTa: string;
  iconKey: string;
  sortOrder: number;
  active: boolean;
  _count: { products: number };
}

export function OpsCategoriesClient({ categories }: { categories: CatRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState<Omit<CatRow, "id" | "_count"> & { id?: string }>({
    slug: "",
    nameEn: "",
    nameTa: "",
    descriptionEn: "",
    descriptionTa: "",
    iconKey: "hardware",
    sortOrder: categories.length + 1,
    active: true,
  });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/v1/ops/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data?.error?.message || "Save failed.");
        return;
      }
      setMsg(`Saved category "${data.category.nameEn}".`);
      setForm({ slug: "", nameEn: "", nameTa: "", descriptionEn: "", descriptionTa: "", iconKey: "hardware", sortOrder: categories.length + 2, active: true });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="font-display font-bold text-2xl text-[var(--ink)]">Categories</h1>
      {msg && <div className="rounded-xl bg-[var(--success-soft)] border border-emerald-200 px-3 py-2 text-xs font-semibold text-[var(--success)]">{msg}</div>}

      <form onSubmit={save} className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3 text-xs">
        <div className="font-display font-bold text-sm text-[var(--ink)] flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-[var(--brand-orange-action)]" />
          {form.id ? `Editing: ${form.nameEn}` : "Add New Category"}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input required placeholder="Name (English)" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value, slug: form.id ? form.slug : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-") })} className="h-10 px-3 rounded-xl border" />
          <input required placeholder="Name (Tamil)" value={form.nameTa} onChange={(e) => setForm({ ...form, nameTa: e.target.value })} className="h-10 px-3 rounded-xl border" />
          <input required placeholder="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="h-10 px-3 rounded-xl border font-mono" />
          <input placeholder="Description (English)" value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} className="sm:col-span-2 h-10 px-3 rounded-xl border" />
          <input type="number" placeholder="Order" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className="h-10 px-3 rounded-xl border tabular-nums" />
        </div>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 font-bold">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active
          </label>
          <div className="flex gap-2">
            {form.id && <button type="button" onClick={() => setForm({ slug: "", nameEn: "", nameTa: "", descriptionEn: "", descriptionTa: "", iconKey: "hardware", sortOrder: categories.length + 1, active: true })} className="px-3 h-9 rounded-lg border font-bold">Cancel</button>}
            <button type="submit" disabled={busy} className="px-4 h-9 rounded-lg bg-[var(--ink)] text-white font-bold">
              {busy ? "Saving…" : "Save Category"}
            </button>
          </div>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[var(--text-muted)] uppercase">
            <tr>
              <th className="px-4 py-2.5">Category</th>
              <th className="px-4 py-2.5">Tamil</th>
              <th className="px-4 py-2.5">Products</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-2.5 font-bold text-[var(--ink)]">{c.nameEn} <span className="font-mono font-normal text-[var(--text-muted)]">({c.slug})</span></td>
                <td className="px-4 py-2.5">{c.nameTa}</td>
                <td className="px-4 py-2.5 tabular-nums">{c._count.products}</td>
                <td className="px-4 py-2.5 text-right">
                  <button type="button" onClick={() => setForm({ id: c.id, slug: c.slug, nameEn: c.nameEn, nameTa: c.nameTa, descriptionEn: c.descriptionEn, descriptionTa: c.descriptionTa, iconKey: c.iconKey, sortOrder: c.sortOrder, active: c.active })} className="px-3 py-1 rounded-lg border font-bold">
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
