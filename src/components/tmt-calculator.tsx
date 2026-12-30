"use client";

import React, { useMemo, useState } from "react";
import { Calculator } from "lucide-react";
import { TMT_NOMINAL_MASSES, calculateTmtEstimate } from "@/modules/catalog/domain/tmt-weight";

export function TmtCalculator({ compact = false }: { compact?: boolean }) {
  const [dia, setDia] = useState(12);
  const [lengthM, setLengthM] = useState("12");
  const [countStr, setCountStr] = useState("50");

  const result = useMemo(() => {
    const count = parseInt(countStr, 10);
    if (!Number.isInteger(count) || count <= 0) return null;
    return calculateTmtEstimate(dia, lengthM, count);
  }, [dia, lengthM, countStr]);

  return (
    <section className="bg-white rounded-2xl border border-[var(--border)] p-4 space-y-3">
      <div className="flex items-start gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-[var(--brand-orange-soft)] text-[var(--brand-orange-action)] flex items-center justify-center shrink-0">
          <Calculator className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display font-bold text-base text-[var(--ink)]">
            TMT Steel Weight Estimator
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            IS 1786 nominal mass estimate only — never used as measured billing weight.
          </p>
        </div>
      </div>

      <div className={`grid gap-2.5 ${compact ? "grid-cols-3" : "grid-cols-1 sm:grid-cols-3"}`}>
        <label className="text-xs font-semibold text-[var(--text)] space-y-1 block">
          <span>Diameter</span>
          <select
            value={dia}
            onChange={(e) => setDia(Number(e.target.value))}
            className="w-full h-11 px-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-sm font-bold text-[var(--ink)]"
          >
            {TMT_NOMINAL_MASSES.map((s) => (
              <option key={s.diameterMm} value={s.diameterMm}>
                {s.diameterMm} mm ({s.kgPerMeter} kg/m)
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-semibold text-[var(--text)] space-y-1 block">
          <span>Bar length (m)</span>
          <input
            type="text"
            inputMode="decimal"
            value={lengthM}
            onChange={(e) => setLengthM(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-[var(--border-strong)] bg-white text-sm font-bold text-[var(--ink)] tabular-nums"
          />
        </label>

        <label className="text-xs font-semibold text-[var(--text)] space-y-1 block">
          <span>No. of bars</span>
          <input
            type="number"
            min={1}
            max={100000}
            inputMode="numeric"
            value={countStr}
            onChange={(e) => setCountStr(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-[var(--border-strong)] bg-white text-sm font-bold text-[var(--ink)] tabular-nums"
          />
        </label>
      </div>

      {result ? (
        <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] p-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">
              Estimated weight (theoretical)
            </div>
            <div className="font-display font-bold text-xl text-[var(--ink)] tabular-nums">
              {result.totalKg} kg{" "}
              <span className="text-sm font-semibold text-[var(--text-muted)]">
                ({result.totalTonnes} MT)
              </span>
            </div>
          </div>
          <div className="text-xs text-[var(--text-muted)] tabular-nums">
            {result.kgPerBar} kg / bar · {result.kgPerMeter} kg/m
          </div>
        </div>
      ) : (
        <p className="text-xs text-[var(--error)]">Enter a valid bar length (0–24 m) and bar count.</p>
      )}
    </section>
  );
}
