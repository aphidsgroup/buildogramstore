"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, ShoppingBag, FileText, AlertTriangle, CheckCircle2, ArrowRight, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/store-provider";
import { useSession } from "@/lib/auth-client";
import { getMessages } from "@/i18n/messages";
import { formatInrFromPaise, validateQuantity } from "@/modules/pricing/domain/money";
import type { CartReviewSummary } from "@/modules/commerce/application/commerce-service";

interface SiteRow {
  id: string;
  label: string;
  locality: string;
  pinCode: string;
  addressLine1: string;
}

export default function CartPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { items, updateQty, removeItem, clearItems, locale, isOffline, pinCode } = useStore();
  const t = getMessages(locale);

  const [sites, setSites] = useState<SiteRow[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState("");
  const [review, setReview] = useState<CartReviewSummary | null>(null);
  const [reviewError, setReviewError] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [orderBusy, setOrderBusy] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<{ reference: string; orderId: string } | null>(null);
  const [priceConflict, setPriceConflict] = useState("");
  const [rfqBusy, setRfqBusy] = useState(false);
  const [rfqSuccess, setRfqSuccess] = useState<string | null>(null);
  const [idemKey, setIdemKey] = useState("");

  const directItems = items.filter((i) => i.mode === "DIRECT");
  const rfqItems = items.filter((i) => i.mode === "RFQ");

  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/v1/sites")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.sites?.length) {
          setSites(data.sites);
          setSelectedSiteId((prev) => prev || data.sites[0].id);
        }
      })
      .catch(() => {});
  }, [session?.user]);

  const handleReview = async () => {
    setReviewError("");
    setPriceConflict("");
    setReview(null);
    if (!session?.user) {
      router.push("/auth?next=/cart");
      return;
    }
    if (!selectedSiteId) {
      setReviewError("Add a delivery site first to compute site-specific prices and freight.");
      return;
    }
    if (isOffline) {
      setReviewError(t.cart.offlineNotice);
      return;
    }
    setReviewBusy(true);
    try {
      const res = await fetch("/api/v1/cart/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId: selectedSiteId,
          items: directItems.map((i) => ({ variantId: i.variantId, qty: i.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data?.error?.message || "Could not review cart.");
        return;
      }
      setReview(data);
      setIdemKey(`ord_${crypto.randomUUID()}`);
    } catch {
      setReviewError("Network error while validating prices. Nothing was ordered.");
    } finally {
      setReviewBusy(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!review || !selectedSiteId) return;
    if (isOffline) {
      setReviewError(t.cart.offlineNotice);
      return;
    }
    setOrderBusy(true);
    setReviewError("");
    setPriceConflict("");
    try {
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idemKey || `ord_${crypto.randomUUID()}`,
        },
        body: JSON.stringify({
          reviewId: review.reviewId,
          siteId: selectedSiteId,
          paymentMethod: "COD",
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data?.error?.code === "PRICE_CHANGED") {
        setPriceConflict(data.error.message);
        setReview(null);
        return;
      }
      if (!res.ok) {
        setReviewError(data?.error?.message || "Order could not be placed.");
        return;
      }
      // Keep RFQ items intact when committing ONLY direct items! (B04)
      clearItems("DIRECT");
      setReview(null);
      setOrderSuccess({ reference: data.reference, orderId: data.orderId });
    } catch {
      setReviewError("Network interrupted. Check Orders before retrying — safe idempotency key preserved.");
    } finally {
      setOrderBusy(false);
    }
  };

  const handleSubmitRfqGroup = async () => {
    setReviewError("");
    if (!session?.user) {
      router.push("/auth?next=/cart");
      return;
    }
    if (!selectedSiteId) {
      setReviewError("Select or create a delivery site first.");
      return;
    }
    if (isOffline) {
      setReviewError(t.cart.offlineNotice);
      return;
    }
    setRfqBusy(true);
    try {
      const res = await fetch("/api/v1/rfqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId: selectedSiteId,
          notes: "Submitted from Buildogram.store mixed cart RFQ group.",
          lines: rfqItems.map((i) => ({
            variantId: i.variantId,
            customName: `${i.name} — ${i.variantLabel}`,
            specification: i.sku,
            unit: i.unit,
            qty: i.qty,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data?.error?.message || "Unable to submit quote request.");
        return;
      }
      clearItems("RFQ");
      setRfqSuccess(data.rfq.reference);
    } catch {
      setReviewError("Network error while submitting quote request.");
    } finally {
      setRfqBusy(false);
    }
  };

  if (orderSuccess && items.length === 0) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-[var(--border)] p-6 text-center space-y-4 mt-4">
        <CheckCircle2 className="w-12 h-12 text-[var(--success)] mx-auto" />
        <h1 className="font-display font-bold text-2xl text-[var(--ink)]">Order placed</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Reference: <strong className="text-[var(--ink)] tabular-nums">{orderSuccess.reference}</strong>
          <br />Payment status: <strong>Unpaid (COD)</strong>
        </p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <Link
            href={`/orders/${orderSuccess.orderId}`}
            className="min-h-[44px] px-5 rounded-xl bg-[var(--ink)] text-white text-sm font-bold inline-flex items-center justify-center"
          >
            Track order
          </Link>
          <Link
            href="/"
            className="min-h-[44px] px-5 rounded-xl border border-[var(--border-strong)] text-[var(--ink)] text-sm font-bold inline-flex items-center justify-center"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--ink)]">
          {t.cart.title}
        </h1>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearItems();
              setReview(null);
            }}
            className="text-xs font-semibold text-[var(--error)] hover:underline"
          >
            {t.cart.clearDraft}
          </button>
        )}
      </div>

      {orderSuccess && (
        <div className="rounded-xl bg-[var(--success-soft)] border border-emerald-200 text-[var(--success)] p-3.5 text-sm flex items-center justify-between gap-2">
          <span>
            Direct order <strong>{orderSuccess.reference}</strong> placed! Your remaining quote items are preserved below.
          </span>
          <Link href={`/orders/${orderSuccess.orderId}`} className="font-bold underline shrink-0">
            View
          </Link>
        </div>
      )}

      {rfqSuccess && (
        <div className="rounded-xl bg-[var(--success-soft)] border border-emerald-200 text-[var(--success)] p-3.5 text-sm flex items-center justify-between gap-2">
          <span>
            Quote request <strong>{rfqSuccess}</strong> submitted! Our team will issue a landed quote.
          </span>
          <Link href="/quotes" className="font-bold underline shrink-0">
            View Quotes
          </Link>
        </div>
      )}

      {priceConflict && (
        <div className="rounded-xl bg-[var(--warning-soft)] border border-amber-300 text-[var(--warning)] p-3.5 text-sm flex items-start gap-2" role="alert">
          <AlertTriangle className="w-4.5 h-4.5 shrink-0 mt-0.5" />
          <div>
            <strong>{t.checkout.priceChangedTitle}:</strong> {priceConflict} Click “Review order & fees” to see the updated authoritative total.
          </div>
        </div>
      )}

      {reviewError && (
        <div className="rounded-xl bg-[var(--error-soft)] border border-red-200 text-[var(--error)] p-3.5 text-sm" role="alert">
          {reviewError}
        </div>
      )}

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[var(--border)] p-10 text-center space-y-3">
          <ShoppingBag className="w-10 h-10 text-[var(--text-muted)] mx-auto" />
          <h2 className="font-display font-bold text-lg text-[var(--ink)]">{t.cart.emptyTitle}</h2>
          <p className="text-sm text-[var(--text-muted)] max-w-sm mx-auto">{t.cart.emptySub}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[var(--brand-orange-action)] text-white text-sm font-bold"
          >
            {t.cart.browseCta}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 space-y-4">
            {/* Delivery Site Selector */}
            <section className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-sm text-[var(--ink)] uppercase tracking-wide">
                  {t.checkout.siteLabel}
                </h2>
                <Link href="/sites" className="text-xs font-semibold text-[var(--brand-orange-action)] hover:underline">
                  Manage sites →
                </Link>
              </div>
              {!session?.user ? (
                <div className="text-sm text-[var(--text-muted)] flex items-center justify-between gap-2 flex-wrap">
                  <span>Sign in to select a saved Chennai site and calculate delivered totals.</span>
                  <Link
                    href="/auth?next=/cart"
                    className="px-3.5 py-2 rounded-lg bg-[var(--ink)] text-white text-xs font-bold"
                  >
                    Sign in
                  </Link>
                </div>
              ) : sites.length === 0 ? (
                <div className="text-sm text-[var(--text-muted)] flex items-center justify-between gap-2 flex-wrap">
                  <span>No saved delivery sites yet (browsing PIN {pinCode}).</span>
                  <Link
                    href="/sites"
                    className="px-3.5 py-2 rounded-lg bg-[var(--brand-orange-action)] text-white text-xs font-bold"
                  >
                    + Add site
                  </Link>
                </div>
              ) : (
                <select
                  value={selectedSiteId}
                  onChange={(e) => {
                    setSelectedSiteId(e.target.value);
                    setReview(null);
                  }}
                  aria-label="Choose delivery site"
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-sm font-semibold text-[var(--ink)]"
                >
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} — {s.locality}, {s.pinCode}
                    </option>
                  ))}
                </select>
              )}
            </section>

            {/* GROUP 1: DIRECT ORDER ITEMS */}
            {directItems.length > 0 && (
              <section className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
                <div className="px-4 py-3 bg-[var(--brand-orange-soft)] border-b border-orange-200 flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-[var(--brand-orange-action)]">
                    {t.cart.directGroup}
                  </span>
                  <span className="text-xs font-bold text-[var(--ink)]">{directItems.length} item(s)</span>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {directItems.map((item) => {
                    const check = validateQuantity(item.qty, item.minQty, item.stepQty);
                    return (
                      <div key={item.variantId} className="p-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <Link href={`/p/${item.productSlug}`} className="font-bold text-sm text-[var(--ink)] hover:underline">
                            {item.name}
                          </Link>
                          <div className="text-xs text-[var(--text-muted)]">{item.variantLabel} · {item.sku}</div>
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={item.qty}
                              onChange={(e) => {
                                updateQty(item.variantId, e.target.value);
                                setReview(null);
                              }}
                              aria-label={`Quantity for ${item.name}`}
                              className="w-20 h-9 px-2 rounded-lg border border-[var(--border-strong)] text-sm font-bold text-[var(--ink)] tabular-nums text-center"
                            />
                            <span className="text-xs font-medium text-[var(--text-muted)]">
                              {item.unit} (min {item.minQty}, step {item.stepQty})
                            </span>
                          </div>
                          {!check.ok && (
                            <p className="text-xs text-[var(--error)] mt-1">{check.message}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            removeItem(item.variantId);
                            setReview(null);
                          }}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--error-soft)] hover:text-[var(--error)]"
                          aria-label={`${t.cart.remove} ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="p-3.5 border-t border-[var(--border)] bg-[var(--canvas)] space-y-2">
                  {!session?.user ? (
                    <div className="flex items-center gap-2">
                      <Link
                        href="/auth?next=/cart"
                        className="flex-1 h-11 rounded-xl bg-[var(--brand-orange-action)] hover:bg-[var(--brand-orange-action-hover)] text-white text-sm font-bold flex items-center justify-center"
                      >
                        Sign in to check site rates
                      </Link>
                    </div>
                  ) : !selectedSiteId ? (
                    <Link
                      href="/sites"
                      className="w-full h-11 rounded-xl bg-[var(--brand-orange-action)] hover:bg-[var(--brand-orange-action-hover)] text-white text-sm font-bold flex items-center justify-center"
                    >
                      Add delivery site to review fees
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={handleReview}
                      disabled={reviewBusy}
                      className="w-full h-11 rounded-xl bg-[var(--brand-orange-action)] hover:bg-[var(--brand-orange-action-hover)] text-white text-sm font-bold disabled:opacity-60"
                    >
                      {reviewBusy ? "Validating live prices…" : t.cart.reviewOrder}
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* GROUP 2: RFQ ITEMS (EXPLICITLY SEPARATED — NEVER ₹0) */}
            {rfqItems.length > 0 && (
              <section className="bg-white rounded-2xl border border-[var(--border)] overflow-hidden">
                <div className="px-4 py-3 bg-[var(--ink)] text-white flex items-center justify-between">
                  <span className="font-display font-bold text-sm flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[var(--brand-orange)]" />
                    {t.cart.rfqGroup}
                  </span>
                  <span className="text-xs font-bold text-slate-300">{rfqItems.length} item(s)</span>
                </div>
                <div className="px-4 py-2 bg-[var(--surface-subtle)] border-b border-[var(--border)] text-xs text-[var(--text-muted)]">
                  {t.cart.rfqGroupNote}
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {rfqItems.map((item) => (
                    <div key={item.variantId} className="p-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm text-[var(--ink)]">{item.name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{item.variantLabel} · {item.sku}</div>
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={item.qty}
                            onChange={(e) => updateQty(item.variantId, e.target.value)}
                            aria-label={`Quantity for ${item.name}`}
                            className="w-20 h-9 px-2 rounded-lg border border-[var(--border-strong)] text-sm font-bold text-[var(--ink)] tabular-nums text-center"
                          />
                          <span className="text-xs font-medium text-[var(--text-muted)]">{item.unit}</span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            Rate on quote
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--error-soft)] hover:text-[var(--error)]"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="p-3.5 border-t border-[var(--border)] bg-[var(--canvas)]">
                  <button
                    type="button"
                    onClick={handleSubmitRfqGroup}
                    disabled={rfqBusy}
                    className="w-full h-11 rounded-xl bg-[var(--ink)] hover:bg-[var(--ink-soft)] text-white text-sm font-bold disabled:opacity-60"
                  >
                    {rfqBusy ? "Submitting RFQ…" : t.cart.submitRfq}
                  </button>
                </div>
              </section>
            )}

            <p className="text-[11px] text-[var(--text-muted)] px-1">{t.cart.sharedDeviceNote}</p>
          </div>

          {/* Right Column: Sticky Authoritative Review Summary */}
          <aside className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-[var(--border)] p-4 sm:p-5 space-y-4 lg:sticky lg:top-20">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[var(--success)]" />
                <h2 className="font-display font-bold text-base text-[var(--ink)]">
                  Authoritative Price Review
                </h2>
              </div>

              {!review ? (
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  Click <strong>“Review order & fees”</strong> to validate live stock, exact units, GST basis and site freight on the server before confirming.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    Zone: <strong className="text-[var(--ink)]">{review.zoneName}</strong> (PIN {review.pinCode})
                  </div>

                  {review.errors.length > 0 && (
                    <div className="rounded-xl bg-[var(--error-soft)] border border-red-200 p-3 space-y-1 text-xs text-[var(--error)]">
                      {review.errors.map((e) => (
                        <div key={`${e.variantId}-${e.code}`}>• {e.message}</div>
                      ))}
                    </div>
                  )}

                  <dl className="space-y-2 text-sm border-y border-[var(--border)] py-3 tabular-nums">
                    <div className="flex justify-between">
                      <dt className="text-[var(--text-muted)]">{t.checkout.itemsSubtotal}</dt>
                      <dd className="font-semibold text-[var(--ink)]">{formatInrFromPaise(review.itemsSubtotalPaise)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--text-muted)]">{t.checkout.freight}</dt>
                      <dd className="font-semibold text-[var(--ink)]">{formatInrFromPaise(review.freightPaise)}</dd>
                    </div>
                    {review.taxPaise > 0 && (
                      <div className="flex justify-between">
                        <dt className="text-[var(--text-muted)]">{t.checkout.tax}</dt>
                        <dd className="font-semibold text-[var(--ink)]">{formatInrFromPaise(review.taxPaise)}</dd>
                      </div>
                    )}
                    {review.includedTaxPaise > 0 && (
                      <div className="flex justify-between text-xs text-[var(--text-muted)]">
                        <dt>{t.checkout.taxIncluded}</dt>
                        <dd>{formatInrFromPaise(review.includedTaxPaise)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-[var(--border)] text-base font-bold text-[var(--ink)]">
                      <dt>{t.checkout.totalPayable}</dt>
                      <dd>{formatInrFromPaise(review.totalPaise)}</dd>
                    </div>
                  </dl>

                  <div className="rounded-xl bg-[var(--surface-subtle)] p-3 text-xs text-[var(--text)]">
                    <strong>{t.checkout.codLabel}:</strong> {t.checkout.codNote}
                  </div>

                  <button
                    type="button"
                    onClick={handlePlaceOrder}
                    disabled={orderBusy || review.errors.length > 0 || review.directLines.length === 0}
                    className="w-full h-12 rounded-xl bg-[var(--success)] hover:bg-emerald-800 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <span>{orderBusy ? t.checkout.placing : t.checkout.placeOrderBtn}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
