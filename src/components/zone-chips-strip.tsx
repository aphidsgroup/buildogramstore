"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Check } from "lucide-react";
import { useStore } from "./store-provider";

export function ZoneChipsStrip({
  pins,
}: {
  pins: { pinCode: string; locality: string; expressEligible: boolean }[];
}) {
  const router = useRouter();
  const { pinCode, setPinCoverage, locale } = useStore();
  const [busyPin, setBusyPin] = useState<string | null>(null);

  const selectPin = async (target: string) => {
    setBusyPin(target);
    try {
      const res = await fetch("/api/v1/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinCode: target, locale }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setPinCoverage(data.coverage.pinCode, data.coverage.locality || "Outside coverage", Boolean(data.coverage.supported));
      router.refresh();
    } finally {
      setBusyPin(null);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-[var(--border)] p-4 sm:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <div className="flex items-center gap-2">
          <MapPin className="w-4.5 h-4.5 text-[var(--brand-orange-action)]" />
          <h2 className="font-display font-bold text-base sm:text-lg text-[var(--ink)]">
            {locale === "ta" ? "சென்னை டெலிவரி மண்டலங்கள்" : "Active Chennai service PIN codes"}
          </h2>
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          {locale === "ta" ? "தள விலை பார்க்க PIN தேர்ந்தெடுக்கவும்" : "Tap your site PIN to switch live zone offers"}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {pins.map((p) => {
          const active = p.pinCode === pinCode;
          return (
            <button
              key={p.pinCode}
              type="button"
              disabled={busyPin !== null}
              onClick={() => void selectPin(p.pinCode)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                active
                  ? "bg-[var(--brand-orange-soft)] border-[var(--brand-orange-action)] text-[var(--brand-orange-action)]"
                  : "bg-[var(--canvas)] border-[var(--border)] text-[var(--ink)] hover:border-[var(--border-strong)]"
              }`}
            >
              {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span className="font-bold tabular-nums">{p.pinCode}</span>
              <span className="text-[var(--text-muted)]">{p.locality}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
