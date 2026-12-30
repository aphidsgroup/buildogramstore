import Link from "next/link";
import { notFound } from "next/navigation";
import { getActiveLocale, getSelectedPinCode } from "@/server/context";
import {
  getZoneCoverage,
  listCategories,
  listCatalogProducts,
} from "@/modules/catalog/application/catalog-service";
import { ProductCard } from "@/components/product-card";
import { SearchBar } from "@/components/search-bar";

export const dynamic = "force-dynamic";

export default async function CategoryListingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [locale, pinCode] = await Promise.all([getActiveLocale(), getSelectedPinCode()]);
  const coverage = await getZoneCoverage(pinCode, locale);
  const categories = await listCategories(locale);
  const current = categories.find((c) => c.slug === slug);
  if (!current) notFound();

  const products = await listCatalogProducts({
    locale,
    zoneId: coverage.supported ? coverage.zoneId : null,
    categorySlug: slug,
  });

  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
        <Link href="/" className="hover:underline">Home</Link>
        <span>/</span>
        <Link href="/categories" className="hover:underline">Categories</Link>
        <span>/</span>
        <span className="text-[var(--ink)] font-semibold">{current.name}</span>
      </nav>

      <div className="space-y-1">
        <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--ink)]">{current.name}</h1>
        <p className="text-sm text-[var(--text-muted)]">{current.description}</p>
      </div>

      <SearchBar />

      {products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[var(--border)] p-8 text-center space-y-2">
          <p className="font-semibold text-[var(--ink)]">No published items in this category yet.</p>
          <Link
            href="/quotes/new"
            className="inline-block px-4 py-2 rounded-xl bg-[var(--ink)] text-white text-sm font-bold"
          >
            Request custom quote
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
