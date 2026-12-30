"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useStore } from "./store-provider";
import { getMessages } from "@/i18n/messages";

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

export function SearchBar({ initialQuery = "", showChips = false }: { initialQuery?: string; showChips?: boolean }) {
  const router = useRouter();
  const { locale } = useStore();
  const t = getMessages(locale);
  const [q, setQ] = useState(initialQuery);

  const go = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) {
      router.push("/search");
      return;
    }
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="w-full space-y-2">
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
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label="Search construction materials"
          className="w-full h-12 pl-10 pr-20 rounded-xl bg-white border border-[var(--border-strong)] text-[15px] text-[var(--ink)] placeholder:text-[var(--text-muted)] shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ("")}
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
