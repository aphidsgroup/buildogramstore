"use client";

import React, { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { WhatsAppIcon } from "./whatsapp-icon";
import Decimal from "decimal.js";
import type { PublicProductCardDTO } from "@/modules/catalog/application/catalog-service";
import { isSealedPackUnit, validateQuantity } from "@/modules/pricing/domain/money";
import { buildWhatsAppQuoteUrl } from "@/lib/whatsapp";
import { useStore } from "./store-provider";
import { getMessages } from "@/i18n/messages";

export function ProductDetailClient({ product }: { product: PublicProductCardDTO }) {
  const { locale, pinCode, locality, supported, whatsappPhone } = useStore();
  const t = getMessages(locale);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const v = product.variants[selectedIdx] ?? product.variants[0]!;
  const [qtyStr, setQtyStr] = useState(v.minQty);
  const [error, setError] = useState("");

  const selectVariant = (idx: number) => {
    const next = product.variants[idx];
    if (!next) return;
    setSelectedIdx(idx);
    setQtyStr(next.minQty);
    setError("");
  };

  const stepQty = (dir: 1 | -1) => {
    setError("");
    try {
      const cur = new Decimal(qtyStr || v.minQty);
      const step = new Decimal(v.stepQty);
      const min = new Decimal(v.minQty);
      const next = cur.plus(dir === 1 ? step : step.neg());
      setQtyStr(next.lt(min) ? min.toString() : next.toString());
    } catch {
      setQtyStr(v.minQty);
    }
  };

  const handleWhatsAppQuote = () => {
    const check = validateQuantity(qtyStr, v.minQty, v.stepQty, v.unit);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setError("");
    const waUrl = buildWhatsAppQuoteUrl({
      phone: whatsappPhone,
      productName: product.name,
      variantLabel: v.label,
      sku: v.sku,
      qty: check.qty.toString(),
      unit: v.unit,
      pinCode,
      locality,
      productSlug: product.slug,
      locale,
    });
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const activeImageUrl = v.imageUrl || product.imageUrl;
  const pdpNetPack = (() => {
    if (!isSealedPackUnit(v.unit)) return null;
    const qty = Number(qtyStr);
    if (!Number.isInteger(qty) || qty <= 0) return null;
    const m = v.label.match(/(\d+(?:\.\d+)?)\s*(ml|l|litre|kg|g|m|sq\.?\s*ft|sqft)\b/i);
    if (!m) return null;
    const perPack = new Decimal(m[1]!);
    const rawU = m[2]!.toLowerCase();
    const normU = rawU === "litre" ? "L" : rawU === "l" ? "L" : rawU === "ml" ? "ml" : rawU === "sqft" ? "sq.ft" : rawU;
    const total = perPack.mul(qty);
    return normU === "ml" && total.gte(1000)
      ? `${qty} × ${perPack.toString()} ml = ${total.div(1000).toString()} L`
      : `${qty} × ${perPack.toString()} ${normU} = ${total.toString()} ${normU}`;
  })();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Quote Box — FIRST on mobile for thumb-reach, sticky right column on desktop */}
      <div className="order-1 lg:order-2 lg:col-span-5 space-y-4">
        <div className="bg-white rounded-2xl border border-[var(--border)] p-4 sm:p-5 space-y-4 lg:sticky lg:top-20">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--brand-orange-soft)] text-[var(--brand-orange-action)]">
                {product.categoryName}
              </span>
              {product.grade && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800">
                  {product.grade}
                </span>
              )}
            </div>
            <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--ink)] leading-snug">
              {product.name}
            </h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">{product.summary}</p>
          </div>

          {/* Variant Comparison Selector (shown clearly even for single-variant items) */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-[var(--text-muted)] uppercase">
              {product.variants.length > 1
                ? `${t.product.variants} (${product.variants.length})`
                : locale === "ta"
                  ? "தேர்ந்தெடுக்கப்பட்ட வகை"
                  : "Selected Variant"}
            </div>
            <div className="grid grid-cols-1 gap-2">
              {product.variants.map((opt, idx) => {
                const sel = idx === selectedIdx;
                return (
                  <button
                    key={opt.variantId}
                    type="button"
                    onClick={() => selectVariant(idx)}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                      sel
                        ? "border-[#FC6E20] bg-[#FFF1E8]"
                        : "border-[var(--border)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--ink)]">{opt.label}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {opt.sku} · Min {opt.minQty} {opt.unit}
                        {opt.nominalMassKgPerM ? ` · ${opt.nominalMassKgPerM} kg/m` : ""}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#15803D] shrink-0">
                      {sel ? "Selected" : "Choose"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Direct WhatsApp Quote Note */}
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-1">
            <div className="font-display font-bold text-base text-[var(--ink)]">
              {locale === "ta" ? "WhatsApp-இல் நேரடி மேற்கோள்" : "Direct Quote on WhatsApp"}
            </div>
            <p className="text-xs text-[var(--text)]">
              {supported
                ? locale === "ta"
                  ? `பொருள், அளவு மற்றும் PIN ${pinCode} (${locality}) விவரங்கள் தானாக WhatsApp செய்தியில் சேர்க்கப்படும்.`
                  : `Your selected variant, quantity and PIN ${pinCode} (${locality}) are pre-filled directly in WhatsApp for a written rate, GST and freight quote.`
                : `PIN ${pinCode} is outside default Chennai coverage — send your requirement on WhatsApp to confirm delivery feasibility.`}
            </p>
          </div>

          {/* Direct Quantity Entry */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="pdp-qty" className="font-bold text-[var(--ink)]">
                {t.product.quantity} ({v.unit})
              </label>
              <span className="text-[var(--text-muted)] tabular-nums">
                Min {v.minQty} · Step {v.stepQty}
              </span>
            </div>
            <div className="flex items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] h-12 overflow-hidden">
              <button
                type="button"
                onClick={() => stepQty(-1)}
                className="w-12 h-full flex items-center justify-center hover:bg-slate-200"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4.5 h-4.5" />
              </button>
              <input
                id="pdp-qty"
                type="text"
                inputMode="decimal"
                value={qtyStr}
                onChange={(e) => {
                  setQtyStr(e.target.value);
                  setError("");
                }}
                className="flex-1 h-full text-center bg-white text-base font-bold text-[var(--ink)] tabular-nums border-x border-[var(--border)]"
              />
              <button
                type="button"
                onClick={() => stepQty(1)}
                className="w-12 h-full flex items-center justify-center hover:bg-slate-200"
                aria-label="Increase quantity"
              >
                <Plus className="w-4.5 h-4.5" />
              </button>
            </div>
            {pdpNetPack && !error && (
              <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5 tabular-nums">
                Net total: {pdpNetPack}
              </p>
            )}
            {error && (
              <p className="text-xs font-medium text-[var(--error)]" role="alert">
                {error}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleWhatsAppQuote}
            className="w-full h-12 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-all bg-[#25D366] hover:bg-[#1ebe5a] text-[#052E16] shadow-wa-glow"
          >
            <WhatsAppIcon size={19} className="shrink-0" />
            <span>
              {locale === "ta" ? "WhatsApp-இல் மேற்கோள் பெறுக" : "Get Quote on WhatsApp"}
            </span>
          </button>
        </div>
      </div>

      {/* Visual + Specifications — below quote controls on mobile, left column on desktop */}
      <div className="order-2 lg:order-1 lg:col-span-7 space-y-4">
        <div className="bg-white rounded-2xl border border-[var(--border)] p-6 flex items-center justify-center aspect-[4/3] max-h-[340px] w-full">
          <img
            src={activeImageUrl}
            alt={product.imageAlt}
            className="h-full max-h-[280px] w-full object-contain"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3">
          <h2 className="font-display font-bold text-base text-[var(--ink)]">{t.product.specs}</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
            <div className="border-b border-[var(--border)] pb-2">
              <dt className="text-xs text-[var(--text-muted)]">SKU</dt>
              <dd className="font-semibold text-[var(--ink)] tabular-nums font-mono text-xs mt-0.5">{v.sku}</dd>
            </div>
            <div className="border-b border-[var(--border)] pb-2">
              <dt className="text-xs text-[var(--text-muted)]">Selling unit</dt>
              <dd className="font-semibold text-[var(--ink)] mt-0.5">{v.unit}</dd>
            </div>
            {Object.entries(v.specs).map(([key, val]) => (
              <div key={key} className="border-b border-[var(--border)] pb-2">
                <dt className="text-xs text-[var(--text-muted)]">{key}</dt>
                <dd className="font-semibold text-[var(--ink)] mt-0.5 break-words">{String(val)}</dd>
              </div>
            ))}
          </dl>
          {v.packNote && <p className="text-xs text-[var(--text-muted)]">{v.packNote}</p>}
        </div>
      </div>
    </div>
  );
}
