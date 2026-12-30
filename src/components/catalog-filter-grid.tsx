"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { PublicProductCardDTO } from "@/modules/catalog/application/catalog-service";
import { ProductCard } from "./product-card";
import { useStore } from "./store-provider";

const STAGES = [
  { id: "all", labelEn: "All Stages", labelTa: "அனைத்து நிலைகள்", cats: [] as string[] },
  { id: "structure", labelEn: "Foundation & RCC", labelTa: "அஸ்திவாரம் & RCC", cats: ["cement", "tmt-steel", "sand", "aggregates", "rmc"] },
  { id: "masonry", labelEn: "Walls & Masonry", labelTa: "சுவர் & கட்டுமானம்", cats: ["blocks", "bricks", "sand", "cement"] },
  { id: "protection", labelEn: "Waterproofing", labelTa: "வாட்டர்ப்ரூஃபிங்", cats: ["waterproofing"] },
  { id: "mep", labelEn: "Plumbing & Electrical", labelTa: "பிளம்பிங் & எலக்ட்ரிக்கல்", cats: ["plumbing", "electrical", "hardware"] },
  { id: "finishes", labelEn: "Tiles & Finishes", labelTa: "டைல்ஸ் & ஃபினிஷிங்", cats: ["finishes"] },
];

export function CatalogFilterGrid({ products }: { products: PublicProductCardDTO[] }) {
  const { locale } = useStore();
  const [stage, setStage] = useState("all");

  const visible = useMemo(() => {
    const activeStage = STAGES.find((s) => s.id === stage);
    return products.filter((p) => {
      return !activeStage || activeStage.cats.length === 0 || activeStage.cats.includes(p.categorySlug);
    });
  }, [products, stage]);

  return (
    <section aria-labelledby="popular-heading" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 id="popular-heading" className="font-display font-bold text-xl sm:text-2xl text-[var(--ink)] tracking-tight">
            {locale === "ta" ? "பிரபல கட்டுமானப் பொருட்கள்" : "Building materials catalog"}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
            {locale === "ta"
              ? "அளவைத் தேர்ந்தெடுத்து WhatsApp-இல் நேரடியாக மேற்கோள் பெறுங்கள்."
              : "Choose your exact quantity and get a written quote directly on WhatsApp."}
          </p>
        </div>
        <span className="text-xs font-bold text-[var(--text-muted)] tabular-nums shrink-0">
          {visible.length} {locale === "ta" ? "பொருட்கள்" : "products"}
        </span>
      </div>

      {/* Construction Stage Horizontal Finder */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {STAGES.map((st) => {
          const active = stage === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setStage(st.id)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                active
                  ? "bg-[var(--ink)] text-white border-[var(--ink)]"
                  : "bg-white text-[var(--text)] border-[var(--border)] hover:border-[var(--brand-orange-border)] hover:bg-[var(--brand-orange-soft)]"
              }`}
            >
              {locale === "ta" ? st.labelTa : st.labelEn}
            </button>
          );
        })}
        <Link
          href="/search"
          className="shrink-0 px-3 py-2 text-xs font-bold text-[var(--brand-orange-action)] hover:underline whitespace-nowrap"
        >
          {locale === "ta" ? "மேலும் தேடுக →" : "Full search →"}
        </Link>
      </div>

      {/* Responsive Product Showcase */}
      {visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[var(--border)] p-8 text-center space-y-2">
          <p className="font-semibold text-[var(--ink)]">No materials match this filter.</p>
          <button
            type="button"
            onClick={() => setStage("all")}
            className="text-xs font-bold text-[var(--brand-orange-action)] underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visible.map((product, idx) => (
            <ProductCard key={product.productId} product={product} eager={idx < 6} />
          ))}
        </div>
      )}
    </section>
  );
}
