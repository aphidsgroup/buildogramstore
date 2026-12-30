"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { WhatsAppIcon } from "./whatsapp-icon";
import Decimal from "decimal.js";
import type { PublicProductCardDTO, PublicVariantOfferDTO } from "@/modules/catalog/application/catalog-service";
import { validateQuantity } from "@/modules/pricing/domain/money";
import { buildWhatsAppQuoteUrl } from "@/lib/whatsapp";
import { useStore } from "./store-provider";
import { getMessages } from "@/i18n/messages";

export function ProductCard({
  product,
  eager = false,
}: {
  product: PublicProductCardDTO;
  eager?: boolean;
}) {
  const { locale, pinCode, locality, whatsappPhone } = useStore();
  const t = getMessages(locale);
  const v: PublicVariantOfferDTO | undefined = product.variants[0];
  const [qtyStr, setQtyStr] = useState(v?.minQty ?? "1");
  const [error, setError] = useState("");

  if (!v) return null;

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
    const check = validateQuantity(qtyStr, v.minQty, v.stepQty);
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

  return (
    <article className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden flex flex-col hover:border-[#FDBA74] hover:shadow-[0_14px_30px_-14px_rgba(252,110,32,0.32)] transition-all">
      {/* Upper Showcase Area */}
      <Link href={`/p/${product.slug}`} className="flex sm:flex-col items-stretch group">
        <div className="w-[100px] h-[100px] sm:w-full sm:h-[168px] bg-[#F1F5F9] shrink-0 overflow-hidden relative flex items-center justify-center border-r sm:border-r-0 sm:border-b border-[var(--border)]">
          <img
            src={product.imageUrl}
            alt={product.imageAlt}
            width={240}
            height={168}
            loading={eager ? "eager" : "lazy"}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
          {product.grade && (
            <span className="hidden sm:inline-block absolute top-2.5 left-2.5 text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#0F172A]/90 text-[#FC6E20] backdrop-blur-sm">
              {product.grade}
            </span>
          )}
          <span className="hidden sm:inline-block absolute top-2.5 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm bg-emerald-50 text-emerald-800 border border-emerald-200">
            {locale === "ta" ? "WhatsApp மேற்கோள்" : "WhatsApp Quote"}
          </span>
        </div>

        <div className="p-3 sm:px-3.5 sm:pt-3 sm:pb-2 min-w-0 flex-1 flex flex-col justify-center">
          <div className="flex sm:hidden items-center gap-1.5 flex-wrap mb-1">
            {product.grade && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[var(--brand-orange-soft)] text-[var(--brand-orange-action)]">
                {product.grade}
              </span>
            )}
          </div>
          <h3 className="text-[14px] sm:text-[15px] font-bold text-[var(--ink)] leading-snug group-hover:text-[var(--brand-orange-action)] line-clamp-2">
            {product.name}
          </h3>
          <div className="flex items-center justify-between gap-2 mt-1 text-xs text-[var(--text-muted)]">
            <span className="truncate">{v.label}</span>
            {product.variants.length > 1 && (
              <span className="shrink-0 text-[11px] font-semibold text-[var(--brand-orange-action)]">
                {product.variants.length} sizes
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* Quantity & WhatsApp Get Quote Action ONLY */}
      <div className="px-3 pb-3 sm:px-3.5 sm:pb-3.5 pt-2.5 mt-auto border-t border-[var(--border)] flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-[var(--ink)]">
              {locale === "ta" ? "உடனடி மேற்கோள்" : "Instant Quote on WhatsApp"}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              {locale === "ta" ? "தளத்திற்கேற்ற விலை & GST" : "Per-site rate, GST & delivery"}
            </div>
          </div>
          <div className="text-right shrink-0 text-[11px] text-[var(--text-muted)] tabular-nums">
            <div>
              MOQ <strong className="text-[var(--ink)]">{v.minQty}</strong> {v.unit}
            </div>
            <div>Step {v.stepQty}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] h-11 overflow-hidden">
            <button
              type="button"
              onClick={() => stepQty(-1)}
              className="w-9 h-full flex items-center justify-center text-[var(--ink)] hover:bg-slate-200"
              aria-label={`Decrease quantity of ${product.name}`}
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="text"
              inputMode="decimal"
              value={qtyStr}
              onChange={(e) => {
                setQtyStr(e.target.value);
                setError("");
              }}
              aria-label={`${t.product.quantity} in ${v.unit}`}
              className="w-14 h-full text-center bg-white text-sm font-bold text-[var(--ink)] tabular-nums border-x border-[var(--border)]"
            />
            <button
              type="button"
              onClick={() => stepQty(1)}
              className="w-9 h-full flex items-center justify-center text-[var(--ink)] hover:bg-slate-200"
              aria-label={`Increase quantity of ${product.name}`}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleWhatsAppQuote}
            className="flex-1 h-11 px-3 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all bg-[#25D366] hover:bg-[#1ebe5a] text-[#052E16] shadow-wa-glow"
          >
            <WhatsAppIcon size={17} className="shrink-0" />
            <span>{locale === "ta" ? "மேற்கோள் பெறுக" : "Get Quote"}</span>
          </button>
        </div>

        {error && (
          <p className="text-xs font-medium text-[var(--error)]" role="alert">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}
