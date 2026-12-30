"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import { useStore } from "./store-provider";
import { getMessages } from "@/i18n/messages";
import {
  normaliseSearchTerm,
  extractDimensionTokens,
  extractGradeTokens,
} from "@/modules/catalog/domain/search";
import type { SearchIndexItem } from "@/app/api/v1/search-index/route";

const QUICK_CHIPS = [
  { label: "12mm Fe550D", q: "12mm Fe550D" },
  { label: "PPC Cement", q: "PPC Cement" },
  { label: "M-Sand", q: "M-Sand" },
  { label: "20mm Jalli", q: "20mm jalli" },
  { label: "ஜல்லி", q: "ஜல்லி" },
  { label: "கம்பி", q: "கம்பி" },
  { label: "AAC Block", q: "AAC block" },
  { label: "Dr. Fixit", q: "Dr. Fixit" },
  { label: "1.5 mm²", q: "1.5 sqmm" },
];

// Shared module-level in-memory index so search reacts in < 1 ms across all pages!
let cachedIndex: SearchIndexItem[] | null = null;
let inflightIndexPromise: Promise<SearchIndexItem[]> | null = null;

function loadSearchIndex(): Promise<SearchIndexItem[]> {
  if (cachedIndex) return Promise.resolve(cachedIndex);
  if (inflightIndexPromise) return inflightIndexPromise;
  inflightIndexPromise = fetch("/api/v1/search-index")
    .then((r) => (r.ok ? r.json() : { items: [] }))
    .then((data: { items?: SearchIndexItem[] }) => {
      const items = Array.isArray(data.items) ? data.items : [];
      if (items.length > 0) cachedIndex = items;
      return items;
    })
    .catch(() => [])
    .finally(() => {
      inflightIndexPromise = null;
    });
  return inflightIndexPromise;
}

function rankLocalSuggestions(items: SearchIndexItem[], rawQuery: string, limit = 8): SearchIndexItem[] {
  const norm = normaliseSearchTerm(rawQuery);
  if (!norm) return [];
  const rawLower = rawQuery.trim().toLowerCase();
  const dimTokens = extractDimensionTokens(rawQuery);
  const gradeTokens = extractGradeTokens(rawQuery);
  const words = norm.split(" ").filter(Boolean);

  const scored: { item: SearchIndexItem; score: number }[] = [];

  for (const item of items) {
    // Strict grade separation: never substitute Fe550D for Fe500D!
    if (gradeTokens.length > 0) {
      const gradeHay = normaliseSearchTerm(
        `${item.grade ?? ""} ${item.nameEn} ${item.nameTa} ${item.vLabelsEn.join(" ")}`,
      );
      const allGradesMatch = gradeTokens.every((g) => {
        const esc = g.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`(?:^|[^a-z0-9])${esc}(?:$|[^a-z0-9])`).test(gradeHay);
      });
      if (!allGradesMatch) continue;
    }

    // Exact dimension matching (e.g., 12mm vs 16mm, 1.5sqmm vs 2.5sqmm)
    if (dimTokens.length > 0) {
      const dimHay = normaliseSearchTerm(`${item.skus.join(" ")} ${item.vLabelsEn.join(" ")} ${item.hay}`);
      if (!dimTokens.every((d) => dimHay.includes(d))) continue;
    }

    // Every word must appear somewhere in haystack
    if (!words.every((w) => item.hay.includes(w))) continue;

    const nameEnLower = item.nameEn.toLowerCase();
    const nameTaLower = item.nameTa.toLowerCase();
    const skuExact = item.skus.some((s) => s.toLowerCase() === rawLower);
    let score = 10;
    if (skuExact) score += 200;
    if (nameEnLower.startsWith(rawLower) || nameTaLower.startsWith(rawLower)) score += 60;
    else if (nameEnLower.includes(rawLower) || nameTaLower.includes(rawLower)) score += 35;
    if (item.grade && normaliseSearchTerm(item.grade).includes(norm)) score += 20;
    if (dimTokens.length > 0) score += 10;
    scored.push({ item, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item);
}

export function SearchBar({ initialQuery = "", showChips = false }: { initialQuery?: string; showChips?: boolean }) {
  const router = useRouter();
  const { locale } = useStore();
  const t = getMessages(locale);
  const listboxId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [q, setQ] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState<SearchIndexItem[]>(() => cachedIndex ?? []);
  const [indexReady, setIndexReady] = useState<boolean>(() => cachedIndex !== null);
  const [activeIdx, setActiveIdx] = useState(-1);

  const ensureIndex = () => {
    if (cachedIndex) {
      if (!indexReady) {
        setIndex(cachedIndex);
        setIndexReady(true);
      }
      return;
    }
    void loadSearchIndex().then((items) => {
      setIndex(items);
      setIndexReady(true);
    });
  };

  // Warm the edge-cached search index once during browser idle time so the VERY FIRST keystroke is 0 ms!
  useEffect(() => {
    if (cachedIndex) return;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(
        () => {
          void loadSearchIndex().then((items) => {
            setIndex(items);
            setIndexReady(true);
          });
        },
        { timeout: 1500 },
      );
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => {
      void loadSearchIndex().then((items) => {
        setIndex(items);
        setIndexReady(true);
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIdx(-1);
      }
    };
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, []);

  const trimmed = q.trim();
  const suggestions = useMemo(() => {
    if (!trimmed || !indexReady) return [];
    return rankLocalSuggestions(index, trimmed, 8);
  }, [index, indexReady, trimmed]);

  const showDropdown = open && trimmed.length > 0;
  const hasMatches = suggestions.length > 0;

  const go = (val: string) => {
    const tVal = val.trim();
    setOpen(false);
    setActiveIdx(-1);
    if (!tVal) {
      router.push("/search");
      return;
    }
    router.push(`/search?q=${encodeURIComponent(tVal)}`);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      setActiveIdx(-1);
      return;
    }
    if (!showDropdown || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1 < suggestions.length ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((prev) => (prev - 1 >= 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === "Enter" && activeIdx >= 0) {
      const picked = suggestions[activeIdx];
      if (picked) {
        e.preventDefault();
        setOpen(false);
        setActiveIdx(-1);
        router.push(`/p/${picked.slug}`);
      }
    }
  };

  return (
    <div ref={wrapperRef} className="w-full space-y-2 relative z-30">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
        role="search"
        className="relative flex items-center"
      >
        <Search className="w-4.5 h-4.5 text-[var(--text-muted)] absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          inputMode="search"
          value={q}
          onChange={(e) => {
            const val = e.target.value;
            setQ(val);
            setActiveIdx(-1);
            if (!val.trim()) {
              setOpen(false);
            } else {
              ensureIndex();
              setOpen(true);
            }
          }}
          onFocus={() => {
            ensureIndex();
            if (q.trim().length > 0) setOpen(true);
          }}
          onMouseEnter={ensureIndex}
          onKeyDown={onKeyDown}
          placeholder={t.searchPlaceholder}
          aria-label="Search construction materials"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown && hasMatches ? listboxId : undefined}
          aria-activedescendant={
            showDropdown && hasMatches && activeIdx >= 0 ? `${listboxId}-opt-${activeIdx}` : undefined
          }
          autoComplete="off"
          className="w-full h-12 pl-10 pr-20 rounded-xl bg-white border border-[var(--border-strong)] text-[15px] text-[var(--ink)] placeholder:text-[var(--text-muted)] shadow-[0_1px_2px_rgba(15,23,42,0.04)] focus:outline-none focus:ring-2 focus:ring-[#FC6E20]/30 focus:border-[#FC6E20]"
        />
        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setOpen(false);
              setActiveIdx(-1);
            }}
            aria-label="Clear search"
            className="absolute right-12 w-8 h-8 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--ink)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="submit"
          className="absolute right-1.5 h-9 px-3 rounded-lg bg-[var(--ink)] text-white text-xs font-bold hover:bg-[var(--ink-soft)]"
        >
          Go
        </button>

        {/* Instant 0ms In-Memory Autocomplete Dropdown (strict ARIA 1.2 listbox) */}
        {showDropdown && (
          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[var(--border-strong)] rounded-2xl shadow-[0_16px_40px_-12px_rgba(15,23,42,0.18)] overflow-hidden z-50 max-h-[380px] overflow-y-auto">
            {!indexReady ? (
              <div className="px-4 py-3.5 text-xs text-[var(--text-muted)] flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#FC6E20]" />
                <span>{locale === "ta" ? "பொருட்கள் தயாராகிறது…" : "Loading catalogue index…"}</span>
              </div>
            ) : hasMatches ? (
              <>
                <ul
                  id={listboxId}
                  role="listbox"
                  aria-label="Product suggestions"
                  className="divide-y divide-[var(--border)]"
                >
                  {suggestions.map((item, idx) => {
                    const active = idx === activeIdx;
                    const displayName = locale === "ta" ? item.nameTa : item.nameEn;
                    const displayCat = locale === "ta" ? item.catTa : item.catEn;
                    return (
                      <li
                        key={item.id}
                        id={`${listboxId}-opt-${idx}`}
                        role="option"
                        aria-selected={active}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setOpen(false);
                          setActiveIdx(-1);
                          router.push(`/p/${item.slug}`);
                        }}
                        className={`flex items-center gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                          active ? "bg-[#FFF1E8]" : "hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <div className="w-11 h-11 rounded-lg bg-[#F8FAFC] border border-[var(--border)] p-1 shrink-0 flex items-center justify-center overflow-hidden">
                          <img
                            src={item.img}
                            alt={displayName}
                            width={40}
                            height={40}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-bold text-[var(--ink)] truncate">
                            {displayName}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] mt-0.5 flex-wrap">
                            <span>{displayCat}</span>
                            {item.grade && (
                              <span className="px-1.5 py-0 rounded bg-slate-100 text-slate-700 font-semibold">
                                {item.grade}
                              </span>
                            )}
                            {item.vCount > 0 && (
                              <span>
                                · {item.vCount}{" "}
                                {locale === "ta" ? "வகை" : item.vCount === 1 ? "variant" : "variants"}
                              </span>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                      </li>
                    );
                  })}
                </ul>
                <button
                  type="button"
                  onClick={() => go(trimmed)}
                  className="w-full px-4 py-2.5 text-xs font-bold text-[var(--brand-orange-action)] bg-[var(--canvas)] hover:bg-[#FFF1E8] border-t border-[var(--border)] flex items-center justify-center gap-1.5"
                >
                  <span>
                    {locale === "ta"
                      ? `“${trimmed}” அனைத்து முடிவுகளையும் பார்க்க`
                      : `See all results for “${trimmed}”`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <div className="px-4 py-4 text-center space-y-1.5">
                <div className="text-xs font-bold text-[var(--ink)]">
                  {locale === "ta"
                    ? `“${trimmed}” பொருட்கள் கிடைக்கவில்லை`
                    : `No exact product match for “${trimmed}”`}
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {locale === "ta"
                    ? "Fe550D, PPC, 20மிமீ ஜல்லி, கம்பி அல்லது Dr. Fixit என முயற்சிக்கவும்."
                    : "Try Fe550D, PPC, 20mm jalli, கம்பி, 1.5 mm², or Dr. Fixit."}
                </p>
              </div>
            )}
          </div>
        )}
      </form>

      {showChips && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {QUICK_CHIPS.map((c) => (
            <button
              key={c.q}
              type="button"
              onClick={() => {
                setQ(c.q);
                go(c.q);
              }}
              className="shrink-0 px-2.5 py-1 rounded-full bg-white border border-[var(--border)] hover:border-[var(--brand-orange-border)] hover:bg-[var(--brand-orange-soft)] text-xs font-medium text-[var(--ink)] transition-colors"
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
