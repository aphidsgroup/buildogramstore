import Link from "next/link";
import { getActiveLocale, getSelectedPinCode } from "@/server/context";
import { getZoneCoverage, listCatalogProducts } from "@/modules/catalog/application/catalog-service";
import { SearchBar } from "@/components/search-bar";
import { ProductCard } from "@/components/product-card";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; mode?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const mode = sp.mode === "DIRECT" || sp.mode === "RFQ" ? sp.mode : undefined;
  const [locale, pinCode] = await Promise.all([getActiveLocale(), getSelectedPinCode()]);
  const coverage = await getZoneCoverage(pinCode, locale);
  const products = await listCatalogProducts({
    locale,
    zoneId: coverage.supported ? coverage.zoneId : null,
    query: q || undefined,
    mode,
  });

  return (
    <div className="space-y-4">
      <SearchBar initialQuery={q} showChips />

      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="font-display font-bold text-lg text-[var(--ink)]">
          {q ? `Results for “${q}”` : "All materials"}
          <span className="ml-2 text-xs font-semibold text-[var(--text-muted)]">
            ({products.length})
          </span>
        </h1>

        <div className="flex items-center gap-1.5">
          {[
            { label: "All", val: "" },
            { label: "Direct Order", val: "DIRECT" },
            { label: "Quote Only", val: "RFQ" },
          ].map((f) => {
            const active = (mode ?? "") === f.val;
            const href = `/search?${new URLSearchParams({
              ...(q ? { q } : {}),
              ...(f.val ? { mode: f.val } : {}),
            }).toString()}`;
            return (
              <Link
                key={f.label}
                href={href}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  active
                    ? "bg-[var(--ink)] text-white border-[var(--ink)]"
                    : "bg-white text-[var(--text)] border-[var(--border)] hover:bg-[var(--surface-subtle)]"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </div>
      </div>

      {products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[var(--border)] p-8 text-center space-y-3">
          <h2 className="font-display font-bold text-lg text-[var(--ink)]">
            No exact match found for “{q}”
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
            Try searching by grade (Fe550D, PPC, M20), diameter (12mm, 20mm), or Tamil terms (ஜல்லி, கம்பி). Or submit this item as a custom RFQ.
          </p>
          <Link
            href="/quotes/new"
            className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[var(--brand-orange-action)] text-white text-sm font-bold"
          >
            Request missing item
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {products.map((p) => (
            <ProductCard key={p.productId} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
