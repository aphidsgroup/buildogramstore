import Link from "next/link";
import { getActiveLocale } from "@/server/context";
import { listCategories } from "@/modules/catalog/application/catalog-service";
import { SearchBar } from "@/components/search-bar";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const locale = await getActiveLocale();
  const categories = await listCategories(locale);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--ink)]">
          {locale === "ta" ? "அனைத்துப் பொருள் வகைகள்" : "All material categories"}
        </h1>
        <SearchBar />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/c/${cat.slug}`}
            className="bg-white border border-[var(--border)] rounded-2xl p-3.5 flex items-center gap-3.5 hover:border-[var(--brand-orange-border)] transition-colors"
          >
            <div className="w-16 h-16 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] shrink-0 overflow-hidden">
              <img
                src={`/catalog/${cat.iconKey}.svg`}
                alt=""
                width={64}
                height={64}
                className="w-full h-full object-contain p-1"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display font-bold text-base text-[var(--ink)]">{cat.name}</h2>
              <p className="text-xs text-[var(--text-muted)] line-clamp-2 mt-0.5">{cat.description}</p>
              <div className="text-[11px] font-semibold text-[var(--brand-orange-action)] mt-1">
                {cat.productCount} {cat.productCount === 1 ? "item" : "items"} →
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
