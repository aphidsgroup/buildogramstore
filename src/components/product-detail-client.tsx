"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Check, ShoppingCart, FileText, ArrowRight } from "lucide-react";
import Decimal from "decimal.js";
import type { PublicProductCardDTO } from "@/modules/catalog/application/catalog-service";
import { formatInrFromPaise, validateQuantity } from "@/modules/pricing/domain/money";
import { useStore } from "./store-provider";
import { getMessages } from "@/i18n/messages";

export function ProductDetailClient({ product }: { product: PublicProductCardDTO }) {
  const { locale, addOrUpdateItem, pinCode, supported } = useStore();
  const t = getMessages(locale);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const v = product.variants[selectedIdx] ?? product.variants[0]!;
  const [qtyStr, setQtyStr] = useState(v.minQty);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  const selectVariant = (idx: number) => {
    const next = product.variants[idx];
    if (!next) return;
    setSelectedIdx(idx);
    setQtyStr(next.minQty);
    setError("");
    setAdded(false);
  };

  const isDirect = v.mode === "DIRECT" && v.unitPricePaise !== null;
  const priceNum = isDirect ? Math.round(Number(v.unitPricePaise)) : null;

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

  const estSubtotal = (() => {
    if (!isDirect || priceNum === null) return null;
    try {
      const q = new Decimal(qtyStr);
      if (!q.isFinite() || q.lte(0)) return null;
      return Math.round(q.mul(priceNum).toNumber());
    } catch {
      return null;
    }
  })();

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
    setAdded(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Purchase / Quote Box — FIRST on mobile for thumb-reach (Mobbin Shipt PDP audit), sticky right column on desktop */}
      <div className="order-1 lg:order-2 lg:col-span-5 space-y-4">
        <div className="bg-white rounded-2xl border border-[var(--border)] p-4 sm:p-5 space-y-4 lg:sticky lg:top-20">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--brand-orange-soft)] text-[var(--brand-orange-action)]">
                {product.categoryName}
              </span>
              {v.isDemo && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  Demo / Sample
                </span>
              )}
            </div>
            <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--ink)] leading-snug">
              {product.name}
            </h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">{product.summary}</p>
          </div>

          {/* Variant Comparison Selector */}
          {product.variants.length > 1 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--text-muted)] uppercase">
                {t.product.variants}
              </div>
              <div className="grid grid-cols-1 gap-2">
                {product.variants.map((opt, idx) => {
                  const sel = idx === selectedIdx;
                  return (
                    <button
                      key={opt.variantId}
                      type="button"
                      onClick={() => selectVariant(idx)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between transition-colors ${
                        sel
                          ? "border-[var(--brand-orange-action)] bg-[var(--brand-orange-soft)]"
                          : "border-[var(--border)] hover:bg-[var(--surface-subtle)]"
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-[var(--ink)]">{opt.label}</div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {opt.sku} · Min {opt.minQty} {opt.unit}
                        </div>
                      </div>
                      <div className="text-right text-sm font-bold text-[var(--ink)] tabular-nums">
                        {opt.mode === "DIRECT" && opt.unitPricePaise
                          ? formatInrFromPaise(Math.round(Number(opt.unitPricePaise)))
                          : "Quote"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Price Breakdown */}
          <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] p-3.5 space-y-1.5">
            {isDirect && priceNum !== null ? (
              <>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display font-bold text-2xl text-[var(--ink)] tabular-nums">
                    {formatInrFromPaise(priceNum)}
                  </span>
                  <span className="text-sm text-[var(--text-muted)]">/ {v.unit}</span>
                </div>
                <div className="text-xs text-[var(--text)]">
                  {v.taxBasis === "INCLUSIVE" ? `Includes ${v.taxPercent}% GST` : `+ ${v.taxPercent}% GST extra`}
                  {v.freightPaise !== null && ` · Zone freight ${formatInrFromPaise(v.freightPaise)}`}
                </div>
                {v.availableQty && (
                  <div className="text-xs font-semibold text-[var(--success)]">
                    PIN {pinCode}: {v.availableQty} {v.unit} available (sample)
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="font-display font-bold text-lg text-[var(--ink)]">
                  {t.product.rfqOnly}
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {supported
                    ? `Rates, GST and freight to PIN ${pinCode} are confirmed via supplier quotation.`
                    : `PIN ${pinCode} is outside active coverage. Submit an enquiry for feasibility.`}
                </p>
              </>
            )}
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
                  setAdded(false);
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
            {error && (
              <p className="text-xs font-medium text-[var(--error)]" role="alert">
                {error}
              </p>
            )}
            {estSubtotal !== null && !error && (
              <div className="text-xs text-[var(--text-muted)] flex justify-between pt-0.5 tabular-nums">
                <span>{t.product.subtotalEst} (before freight/tax if excl.):</span>
                <strong className="text-[var(--ink)]">{formatInrFromPaise(estSubtotal)}</strong>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={v.stockStatus === "OUT_OF_STOCK"}
            className={`w-full h-12 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${
              added
                ? "bg-[var(--success)] text-white"
                : isDirect
                  ? "bg-[var(--brand-orange-action)] hover:bg-[var(--brand-orange-action-hover)] text-white"
                  : "bg-[var(--ink)] hover:bg-[var(--ink-soft)] text-white"
            }`}
          >
            {added ? (
              <>
                <Check className="w-4.5 h-4.5" />
                <span>{t.product.added}</span>
              </>
            ) : isDirect ? (
              <>
                <ShoppingCart className="w-4.5 h-4.5" />
                <span>{t.product.addToCart}</span>
              </>
            ) : (
              <>
                <FileText className="w-4.5 h-4.5" />
                <span>{t.product.addToQuote}</span>
              </>
            )}
          </button>

          {added && (
            <Link
              href="/cart"
              className="w-full h-11 rounded-xl border border-[var(--border-strong)] bg-white hover:bg-[var(--surface-subtle)] text-sm font-bold text-[var(--ink)] flex items-center justify-center gap-2"
            >
              <span>{t.product.viewCart}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Visual + Specifications — below buying controls on mobile, left column on desktop */}
      <div className="order-2 lg:order-1 lg:col-span-7 space-y-4">
        <div className="bg-white rounded-2xl border border-[var(--border)] p-6 flex items-center justify-center aspect-[4/3] max-h-[340px] w-full">
          <img
            src={product.imageUrl}
            alt={product.imageAlt}
            className="h-full max-h-[260px] object-contain"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3">
          <h2 className="font-display font-bold text-base text-[var(--ink)]">{t.product.specs}</h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div className="border-b border-[var(--border)] pb-1.5">
              <dt className="text-xs text-[var(--text-muted)]">SKU</dt>
              <dd className="font-semibold text-[var(--ink)] tabular-nums">{v.sku}</dd>
            </div>
            <div className="border-b border-[var(--border)] pb-1.5">
              <dt className="text-xs text-[var(--text-muted)]">Selling unit</dt>
              <dd className="font-semibold text-[var(--ink)]">{v.unit}</dd>
            </div>
            {Object.entries(v.specs).map(([key, val]) => (
              <div key={key} className="border-b border-[var(--border)] pb-1.5">
                <dt className="text-xs text-[var(--text-muted)]">{key}</dt>
                <dd className="font-semibold text-[var(--ink)]">{String(val)}</dd>
              </div>
            ))}
          </dl>
          {v.packNote && <p className="text-xs text-[var(--text-muted)]">{v.packNote}</p>}
        </div>
      </div>
    </div>
  );
}
