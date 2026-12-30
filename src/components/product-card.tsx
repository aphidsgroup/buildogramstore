"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Check, FileText, ShoppingCart } from "lucide-react";
import Decimal from "decimal.js";
import type { PublicProductCardDTO, PublicVariantOfferDTO } from "@/modules/catalog/application/catalog-service";
import { formatInrFromPaise, validateQuantity } from "@/modules/pricing/domain/money";
import { useStore } from "./store-provider";
import { getMessages } from "@/i18n/messages";

export function ProductCard({
  product,
  eager = false,
}: {
  product: PublicProductCardDTO;
  eager?: boolean;
}) {
  const { locale, addOrUpdateItem } = useStore();
  const t = getMessages(locale);
  const v: PublicVariantOfferDTO | undefined = product.variants[0];
  const [qtyStr, setQtyStr] = useState(v?.minQty ?? "1");
  const [error, setError] = useState("");
  const [justAdded, setJustAdded] = useState(false);

  if (!v) return null;

  const isDirect = v.mode === "DIRECT" && v.unitPricePaise !== null;
  const pricePaiseNum = isDirect ? Math.round(Number(v.unitPricePaise)) : null;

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

  const handleAdd = () => {
    const check = validateQuantity(qtyStr, v.minQty, v.stepQty);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setError("");
    addOrUpdateItem({
      variantId: v.variantId,
      sku: v.sku,
      productSlug: product.slug,
      name: product.name,
      variantLabel: v.label,
      unit: v.unit,
      minQty: v.minQty,
      stepQty: v.stepQty,
      qty: check.qty.toString(),
      mode: v.mode,
      isDemo: v.isDemo,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  const stockBadge =
    v.stockStatus === "IN_STOCK"
      ? { label: t.product.inStock, cls: "bg-[var(--success-soft)] text-[var(--success)]" }
      : v.stockStatus === "LOW_STOCK"
        ? { label: t.product.lowStock, cls: "bg-[var(--warning-soft)] text-[var(--warning)]" }
        : v.stockStatus === "OUT_OF_STOCK"
          ? { label: t.product.outOfStock, cls: "bg-[var(--error-soft)] text-[var(--error)]" }
          : { label: t.product.onRequest, cls: "bg-[var(--surface-subtle)] text-[var(--text)]" };

  return (
    <article className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden flex flex-col hover:border-[var(--border-strong)] hover:shadow-[0_6px_20px_-8px_rgba(15,23,42,0.12)] transition-all">
      {/* Upper Showcase Area — Clean Horizontal on Mobile, Crisp Editorial Image Top on Desktop */}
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
          <span className={`hidden sm:inline-block absolute top-2.5 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm ${stockBadge.cls}`}>
            {stockBadge.label}
          </span>
        </div>

        <div className="p-3 sm:px-3.5 sm:pt-3 sm:pb-2 min-w-0 flex-1 flex flex-col justify-center">
          <div className="flex sm:hidden items-center gap-1.5 flex-wrap mb-1">
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${stockBadge.cls}`}>
              {stockBadge.label}
            </span>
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

      {/* Price, Terms & Direct Quantity Action */}
      <div className="px-3 pb-3 sm:px-3.5 sm:pb-3.5 pt-2.5 mt-auto border-t border-[var(--border)] flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="min-w-0">
            {isDirect && pricePaiseNum !== null ? (
              <div className="flex items-baseline gap-1 flex-wrap">
                <span className="font-display font-bold text-lg sm:text-xl text-[var(--ink)] tabular-nums">
                  {formatInrFromPaise(pricePaiseNum)}
                </span>
                <span className="text-xs text-[var(--text-muted)] font-medium">/ {v.unit}</span>
              </div>
            ) : (
              <div className="font-display font-bold text-sm text-[var(--ink)]">
                {t.product.rfqOnly}
              </div>
            )}
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              {isDirect
                ? `${v.taxBasis === "INCLUSIVE" ? t.product.taxInclusive : t.product.taxExclusive}${v.freightPaise !== null ? ` · ${t.product.freightLabel} ${formatInrFromPaise(v.freightPaise)}` : ""}`
                : `${t.product.freightUnknown} · ${t.product.taxUnknown}`}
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
            onClick={handleAdd}
            disabled={v.stockStatus === "OUT_OF_STOCK"}
            className={`flex-1 h-11 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 ${
              justAdded
                ? "bg-[var(--success)] text-white"
                : isDirect
                  ? "bg-[var(--brand-orange-action)] hover:bg-[var(--brand-orange-action-hover)] text-white"
                  : "bg-[var(--ink)] hover:bg-[var(--ink-soft)] text-white"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>{t.product.added}</span>
              </>
            ) : isDirect ? (
              <>
                <ShoppingCart className="w-4 h-4" />
                <span>Add</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>Quote</span>
              </>
            )}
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
