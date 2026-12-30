"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  LayoutGrid,
  ClipboardList,
  ShoppingCart,
  User,
  MapPin,
  ChevronDown,
  X,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  Globe,
  RefreshCw,
} from "lucide-react";
import { WhatsAppIcon } from "./whatsapp-icon";
import { useStore } from "./store-provider";
import { normalizeWhatsAppDigits } from "@/lib/whatsapp";
import { getMessages } from "@/i18n/messages";

import { SiteFooter } from "./site-footer";

export interface PinOption {
  pinCode: string;
  locality: string;
  zoneName: string;
  expressEligible: boolean;
}

export interface FooterCategory {
  slug: string;
  name: string;
}

export interface FooterConfig {
  brandName: string;
  sellerAddress: string;
  supportEmail: string;
  supportPhone: string;
  serviceAreasText: string;
}

export function AppShell({
  children,
  availablePins,
  isDemo,
  isStaff,
  footerCategories = [],
  footerConfig,
}: {
  children: React.ReactNode;
  availablePins: PinOption[];
  isDemo: boolean;
  isStaff: boolean;
  footerCategories?: FooterCategory[];
  footerConfig?: FooterConfig;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    totalLineCount,
    pinCode,
    locality,
    supported,
    setPinCoverage,
    locale,
    isOffline,
    items,
    whatsappPhone,
  } = useStore();
  const t = getMessages(locale);

  const [pinSheetOpen, setPinSheetOpen] = useState(false);
  const [pinInput, setPinInput] = useState(pinCode);
  const [pinError, setPinError] = useState("");
  const [pinBusy, setPinBusy] = useState(false);
  const [swUpdateWaiting, setSwUpdateWaiting] = useState<ServiceWorker | null>(null);
  const [isAutoPinPrompt, setIsAutoPinPrompt] = useState(false);

  const markPinPromptSeen = () => {
    try {
      localStorage.setItem("bg_store_pin_prompt_seen_v1", "1");
    } catch {
      // ignore storage errors
    }
  };

  const closePinSheet = () => {
    markPinPromptSeen();
    setIsAutoPinPrompt(false);
    setPinSheetOpen(false);
  };

  // First-time homepage location chooser popup (runs once per browser on "/" only)
  useEffect(() => {
    if (pathname !== "/") return;
    try {
      if (localStorage.getItem("bg_store_pin_prompt_seen_v1") === "1") return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      markPinPromptSeen();
      setIsAutoPinPrompt(true);
      setPinError("");
      setPinSheetOpen(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  // Allow Escape key to close the location dialog
  useEffect(() => {
    if (!pinSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        try {
          localStorage.setItem("bg_store_pin_prompt_seen_v1", "1");
        } catch {
          // ignore storage errors
        }
        setIsAutoPinPrompt(false);
        setPinSheetOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pinSheetOpen]);

  // Register Service Worker safely with non-destructive update prompt (B14)
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        if (reg.waiting) setSwUpdateWaiting(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              setSwUpdateWaiting(nw);
            }
          });
        });
      })
      .catch(() => {
        // fail gracefully
      });
  }, []);

  const applyPin = async (targetPin: string) => {
    const clean = targetPin.trim();
    if (!/^\d{6}$/.test(clean)) {
      setPinError("Enter a valid 6-digit PIN code.");
      return;
    }
    setPinBusy(true);
    setPinError("");
    try {
      const res = await fetch("/api/v1/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinCode: clean, locale }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinError(data?.error?.message || "Unable to verify PIN.");
        return;
      }
      const cov = data.coverage;
      markPinPromptSeen();
      setIsAutoPinPrompt(false);
      setPinCoverage(cov.pinCode, cov.locality || "Outside coverage", Boolean(cov.supported));
      setPinSheetOpen(false);
      router.refresh();
    } catch {
      setPinError("Network unavailable. Reconnect to check delivery coverage.");
    } finally {
      setPinBusy(false);
    }
  };

  const toggleLanguage = async () => {
    const next = locale === "en" ? "ta" : "en";
    await fetch("/api/v1/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: next }),
    }).catch(() => {});
    router.refresh();
  };

  const isCheckoutPath = pathname.startsWith("/checkout");
  const isOpsPath = pathname.startsWith("/ops");

  // Dedicated full-screen Admin Dashboard mode — hide storefront header, PIN bar, cart & bottom nav.
  if (isOpsPath) {
    return (
      <div className="min-h-dvh bg-[#F1F5F9] text-[var(--text)]">
        {children}
      </div>
    );
  }

  const navItems = [
    { href: "/", label: t.nav.home, icon: Home, match: (p: string) => p === "/" },
    {
      href: "/categories",
      label: t.nav.categories,
      icon: LayoutGrid,
      match: (p: string) => p.startsWith("/categories") || p.startsWith("/c/") || p.startsWith("/search"),
    },
    {
      href: "/orders",
      label: t.nav.orders,
      icon: ClipboardList,
      match: (p: string) => p.startsWith("/orders") || p.startsWith("/quotes"),
    },
    {
      href: "/cart",
      label: t.nav.cart,
      icon: ShoppingCart,
      badge: totalLineCount,
      match: (p: string) => p.startsWith("/cart") || p.startsWith("/checkout"),
    },
    {
      href: "/account",
      label: t.nav.account,
      icon: User,
      match: (p: string) => p.startsWith("/account") || p.startsWith("/sites") || p.startsWith("/auth"),
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--canvas)] text-[var(--text)]">
      {/* Honest Demo Banner (never rendered in production when ENABLE_DEMO_DATA=false) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[var(--border)]">
        {isDemo && (
          <div className="bg-[#0F172A] text-[#F8FAFC] text-[10px] sm:text-xs px-3 py-1 text-center font-medium leading-tight">
            <span className="inline-flex items-center gap-1.5 max-w-full">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FC6E20] shrink-0" aria-hidden="true" />
              <span className="truncate">{t.demoBanner}</span>
            </span>
          </div>
        )}

        {/* Offline Banner */}
        {isOffline && (
          <div
            role="status"
            className="bg-[var(--warning-soft)] text-[var(--warning)] border-b border-amber-200 text-xs px-3 py-2 flex items-center justify-center gap-2 font-semibold"
          >
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{t.cart.offlineNotice}</span>
          </div>
        )}

        {/* Row 1: Brand + Desktop Nav + (Desktop PIN/Cart/Account) + Language Toggle */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-[68px] flex items-center justify-between gap-2">
          {/* Left: Official BUILDOGRAM.store Logo Lockup */}
          <Link
            href="/"
            className="flex items-center shrink-0 min-h-[44px] pr-1 rounded-lg"
            aria-label="BUILDOGRAM.store Home"
          >
            <img
              src="/brand/buildogram-store-logo.png"
              alt="BUILDOGRAM.store — Building Materials • Interiors • Hardware"
              width={960}
              height={191}
              className="h-9 sm:h-[46px] lg:h-[50px] w-auto object-contain shrink-0"
            />
          </Link>

          {/* Desktop Inline Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {navItems.slice(0, 3).map((n) => {
              const active = n.match(pathname);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[var(--brand-orange-soft)] text-[var(--brand-orange-action)]"
                      : "text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  {n.label}
                </Link>
              );
            })}
            <Link
              href="/quotes"
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                pathname.startsWith("/quotes")
                  ? "bg-[var(--brand-orange-soft)] text-[var(--brand-orange-action)]"
                  : "text-[var(--text)] hover:bg-[var(--surface-subtle)]"
              }`}
            >
              {t.nav.quotes}
            </Link>
            {isStaff && (
              <Link
                href="/ops"
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  pathname.startsWith("/ops")
                    ? "bg-[var(--ink)] text-white"
                    : "text-[var(--ink)] bg-[var(--surface-subtle)] hover:bg-slate-200"
                }`}
              >
                {t.nav.ops}
              </Link>
            )}
          </nav>

          {/* Right: Desktop PIN Pill + Language Toggle + Desktop Cart/Account */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPinInput(pinCode);
                setPinError("");
                setPinSheetOpen(true);
              }}
              className={`hidden sm:flex items-center gap-1 px-2.5 min-h-[38px] rounded-full border text-left transition-colors max-w-[230px] ${
                supported
                  ? "bg-[var(--surface-subtle)] border-[var(--border)] hover:border-[var(--border-strong)]"
                  : "bg-[var(--error-soft)] border-red-200 text-[var(--error)]"
              }`}
              title={`${t.deliverTo} ${pinCode}`}
            >
              <MapPin
                className={`w-3.5 h-3.5 shrink-0 ${
                  supported ? "text-[var(--brand-orange-action)]" : "text-[var(--error)]"
                }`}
              />
              <span className="truncate text-xs font-semibold text-[var(--ink)] tabular-nums">
                {pinCode}
                <span className="font-normal text-[var(--text-muted)]">
                  {" · "}
                  {locality}
                </span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center gap-1 px-2.5 min-h-[34px] sm:min-h-[38px] rounded-full border border-[var(--border)] bg-white hover:bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--ink)] shrink-0 whitespace-nowrap"
              title={`Switch language to ${t.common.languageSwitch}`}
            >
              <Globe className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              <span>{locale === "en" ? "தமிழ்" : "EN"}</span>
            </button>

            <Link
              href="/cart"
              className="hidden lg:flex items-center gap-1.5 px-3 min-h-[38px] rounded-full bg-[var(--ink)] text-white text-xs font-semibold hover:bg-[var(--ink-soft)] shrink-0"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>{t.nav.cart}</span>
              {totalLineCount > 0 && (
                <span className="bg-[var(--brand-orange)] text-[#0F172A] px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums leading-none">
                  {totalLineCount}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              className="hidden lg:flex items-center justify-center w-9 h-9 rounded-full border border-[var(--border)] bg-white hover:bg-[var(--surface-subtle)] text-[var(--ink)]"
              aria-label={t.nav.account}
            >
              <User className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Row 2 (Mobile-Only): Full-Width Native Delivery PIN / Locality Strip */}
        <div className="sm:hidden border-t border-[var(--border)] bg-[var(--surface-subtle)]/80 px-3">
          <button
            type="button"
            onClick={() => {
              setPinInput(pinCode);
              setPinError("");
              setPinSheetOpen(true);
            }}
            className="w-full h-9 flex items-center justify-between gap-2 text-left"
            title={`${t.deliverTo} ${pinCode}`}
          >
            <span className="flex items-center gap-1.5 min-w-0 text-xs">
              <MapPin
                className={`w-3.5 h-3.5 shrink-0 ${
                  supported ? "text-[var(--brand-orange-action)]" : "text-[var(--error)]"
                }`}
              />
              <span className="font-bold text-[var(--ink)] tabular-nums shrink-0">{pinCode}</span>
              <span className="text-[var(--text-muted)] truncate">{locality}</span>
            </span>
            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[var(--brand-orange-action)] shrink-0">
              <span>{locale === "en" ? "Change" : "மாற்று"}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-3 pb-10">
        {!supported && (
          <div className="mb-3 rounded-xl border border-amber-200 bg-[var(--warning-soft)] px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-[var(--warning)]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="font-semibold">PIN {pinCode}:</strong> {t.outsideCoverage}. You can still browse specifications and submit an RFQ enquiry.
            </div>
          </div>
        )}
        {children}
      </main>

      {footerConfig && (
        <SiteFooter
          brandName={footerConfig.brandName}
          sellerAddress={footerConfig.sellerAddress}
          supportEmail={footerConfig.supportEmail}
          supportPhone={footerConfig.supportPhone}
          serviceAreasText={footerConfig.serviceAreasText}
          categories={footerCategories}
        />
      )}

      {/* Floating WhatsApp Pill matching buildogram.in */}
      {!isCheckoutPath && !pathname.startsWith("/auth") && (
        <aside
          aria-label="Quick WhatsApp support"
          className="fixed bottom-[calc(84px+env(safe-area-inset-bottom))] lg:bottom-6 right-3 lg:right-6 z-40"
        >
          <a
            href={`https://wa.me/${normalizeWhatsAppDigits(whatsappPhone)}?text=${encodeURIComponent(
              locale === "ta"
                ? `வணக்கம் Buildogram.store! சென்னை (${pinCode}) கட்டுமானப் பொருள் மேற்கோள் வேண்டும்.`
                : `Hello Buildogram.store! I need a construction materials quote for PIN ${pinCode} (${locality}).`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 sm:gap-2 h-11 sm:h-12 px-3.5 sm:px-5 rounded-full bg-[#25D366] hover:bg-[#1ebe5a] text-[#052E16] text-xs sm:text-sm font-bold shadow-wa-glow transition-transform hover:scale-[1.03]"
          >
            <WhatsAppIcon size={18} className="shrink-0 sm:w-5 sm:h-5" />
            <span className="hidden sm:inline">{locale === "ta" ? "WhatsApp-இல் பேசுக" : "Chat with us"}</span>
            <span className="sm:hidden">WhatsApp</span>
          </a>
        </aside>
      )}

      {/* Service Worker Safe Update Banner (never reloads automatically during checkout) */}
      {swUpdateWaiting && !isCheckoutPath && (
        <div className="fixed bottom-20 lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-sm z-50 bg-[var(--ink)] text-white rounded-xl shadow-lg p-3.5 flex items-center gap-3">
          <RefreshCw className="w-4 h-4 text-[var(--brand-orange)] shrink-0" />
          <div className="text-xs flex-1">
            <div className="font-semibold">New version ready</div>
            <div className="text-slate-300">Reload safely when you’re done.</div>
          </div>
          <button
            type="button"
            onClick={() => {
              swUpdateWaiting.postMessage({ type: "SKIP_WAITING" });
              window.location.reload();
            }}
            className="px-3 py-1.5 rounded-lg bg-[var(--brand-orange)] text-[#0F172A] text-xs font-bold shrink-0"
          >
            Update
          </button>
        </div>
      )}

      {/* Mobile Native-Style Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/98 backdrop-blur border-t border-[var(--border)] safe-pb"
      >
        <div className="grid grid-cols-5 h-15">
          {navItems.map((n) => {
            const Icon = n.icon;
            const active = n.match(pathname);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors min-h-[44px] ${
                  active ? "text-[var(--brand-orange-action)]" : "text-[var(--text-muted)]"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {active && (
                  <span
                    className="absolute top-0 left-4 right-4 h-[2.5px] rounded-b-full bg-[var(--brand-orange)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                  {n.badge !== undefined && n.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--brand-orange-action)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {n.badge > 99 ? "99+" : n.badge}
                    </span>
                  )}
                </span>
                <span className="truncate max-w-full px-0.5">{n.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* PIN / Delivery Area Popup (auto-opens once on first homepage visit) */}
      {pinSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-sheet-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePinSheet();
          }}
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl max-h-[88dvh] flex flex-col shadow-2xl">
            <div className="flex items-start justify-between gap-2 px-4 py-3.5 border-b border-[var(--border)]">
              <div>
                <h2 id="pin-sheet-title" className="font-display font-bold text-base text-[var(--ink)]">
                  {t.selectPin}
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {locale === "ta"
                    ? "துல்லியமான WhatsApp மேற்கோள் & டெலிவரிக்கு உங்கள் சென்னை பகுதியைத் தேர்ந்தெடுக்கவும்."
                    : "Choose your Chennai delivery area for accurate availability and WhatsApp quotes."}
                </p>
              </div>
              <button
                type="button"
                onClick={closePinSheet}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--surface-subtle)] shrink-0"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4">
              {items.length > 0 && (
                <div className="text-xs rounded-lg bg-[var(--warning-soft)] text-[var(--warning)] border border-amber-200 px-3 py-2">
                  You have {items.length} item(s) in your list. Changing PIN refreshes zone availability.
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void applyPin(pinInput);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit PIN (e.g. 600089)"
                  className="flex-1 min-h-[44px] px-3 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-base tabular-nums text-[var(--ink)]"
                  autoFocus={!isAutoPinPrompt}
                />
                <button
                  type="submit"
                  disabled={pinBusy}
                  className="min-h-[44px] px-5 rounded-full bg-brand-gradient hover:brightness-105 text-[#0F172A] text-sm font-bold shadow-brand-glow disabled:opacity-60"
                >
                  {pinBusy ? "…" : "Apply"}
                </button>
              </form>
              {pinError && (
                <p className="text-xs text-[var(--error)] font-medium" role="alert">
                  {pinError}
                </p>
              )}

              <div>
                <div className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide mb-2">
                  {locale === "ta" ? "சென்னை டெலிவரி பகுதிகள்" : "Active Chennai delivery areas"}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {availablePins.map((p) => {
                    const selected = p.pinCode === pinCode;
                    return (
                      <button
                        key={p.pinCode}
                        type="button"
                        onClick={() => void applyPin(p.pinCode)}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-left min-h-[44px] transition-colors ${
                          selected
                            ? "border-[var(--brand-orange-action)] bg-[var(--brand-orange-soft)]"
                            : "border-[var(--border)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold text-[var(--ink)] tabular-nums">
                            {p.pinCode}{" "}
                            <span className="font-semibold text-[var(--text)]">· {p.locality}</span>
                          </div>
                          <div className="text-xs text-[var(--text-muted)]">{p.zoneName}</div>
                        </div>
                        {selected && (
                          <CheckCircle2 className="w-4 h-4 text-[var(--brand-orange-action)] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
