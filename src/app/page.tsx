import Link from "next/link";
import { ArrowRight, FileSpreadsheet, ShieldCheck, Truck, Layers, ClipboardCheck, Scale } from "lucide-react";
import { getActiveLocale, getSelectedPinCode } from "@/server/context";
import {
  getZoneCoverage,
  listActivePins,
  listCategories,
  listCatalogProducts,
} from "@/modules/catalog/application/catalog-service";
import { getMessages } from "@/i18n/messages";
import { SearchBar } from "@/components/search-bar";
import { CatalogFilterGrid } from "@/components/catalog-filter-grid";
import { ZoneChipsStrip } from "@/components/zone-chips-strip";
import { TmtCalculator } from "@/components/tmt-calculator";
import { buildFaqJsonLd, getCmsPageBySlug, getSiteConfig, parseFaqs } from "@/lib/cms";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [locale, pinCode, config, homeCms] = await Promise.all([
    getActiveLocale(),
    getSelectedPinCode(),
    getSiteConfig(),
    getCmsPageBySlug("home"),
  ]);
  const coverage = await getZoneCoverage(pinCode, locale);
  const [categories, products, activePins] = await Promise.all([
    listCategories(locale),
    listCatalogProducts({
      locale,
      zoneId: coverage.supported ? coverage.zoneId : null,
      limit: 30,
    }),
    listActivePins(locale),
  ]);
  const t = getMessages(locale);
  const homeFaqs = homeCms ? parseFaqs(homeCms.faqJson) : [];
  const faqLd = buildFaqJsonLd(homeFaqs);

  // Map each category to its photorealistic Cloudinary image when available (fallback to SVG)
  const categoryPhotoMap = new Map<string, string>();
  for (const p of products) {
    if (!categoryPhotoMap.has(p.categorySlug) && p.imageUrl.startsWith("https://")) {
      categoryPhotoMap.set(p.categorySlug, p.imageUrl);
    }
  }

  return (
    <div className="space-y-8">
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}

      {/* CMS-controlled Announcement Bar (edited from /ops/cms) */}
      {config.announcementEnabled &&
        (locale === "ta" ? config.announcementTa || config.announcementEn : config.announcementEn) && (
          <div className="rounded-xl bg-[var(--brand-orange-soft)] border border-[var(--brand-orange-border)] px-3.5 py-2 text-xs font-semibold text-[var(--brand-orange-action)]">
            {locale === "ta" ? config.announcementTa || config.announcementEn : config.announcementEn}
          </div>
        )}

      {/* Flagship Compact Engineering Storefront Header — straight into shopping, zero corporate bloat */}
      <section className="space-y-3">
        <SearchBar showChips />

        <div className="rounded-3xl bg-white border border-[#FED7AA]/80 px-5 py-5 sm:px-8 sm:py-8 relative overflow-hidden shadow-[0_14px_40px_-20px_rgba(252,110,32,0.28)]">
          {/* buildogram.in airy architectural graph-paper grid + warm orange radial glow */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(circle at 86% 24%, rgba(252,110,32,0.20), transparent 46%), radial-gradient(circle at 12% 85%, rgba(251,146,60,0.12), transparent 40%), linear-gradient(to right, rgba(15,23,42,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.04) 1px, transparent 1px)",
              backgroundSize: "100% 100%, 100% 100%, 30px 30px, 30px 30px",
            }}
          />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF1E8] border border-[#FDBA74] text-[11px] font-bold text-[#B43406] tracking-wide uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FC6E20]" />
                {coverage.supported
                  ? `${coverage.zoneName} · PIN ${coverage.pinCode}`
                  : `PIN ${coverage.pinCode} · Outside active coverage`}
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl lg:text-[36px] leading-[1.12] text-[#0F172A] tracking-tight">
                {locale === "ta" ? (
                  <>
                    சென்னை கட்டுமானப் பொருட்கள் —{" "}
                    <span className="text-brand-gradient">சரியான தரம் & தள விலை</span>
                  </>
                ) : (
                  <>
                    Chennai construction materials,{" "}
                    <span className="text-brand-gradient">priced with engineering clarity.</span>
                  </>
                )}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {locale === "ta" ? "IS தர விவரக்குறிப்புகள்" : "IS-standard grades"}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF1E8] border border-[#FDBA74] text-[#9A3412] font-semibold">
                  <Scale className="w-3.5 h-3.5 text-[#FC6E20]" />
                  {locale === "ta" ? "துல்லியமான அலகு & MOQ" : "Exact units & MOQs"}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-900 font-semibold">
                  <Truck className="w-3.5 h-3.5 text-sky-600" />
                  {locale === "ta" ? "மண்டல வாரியான டெலிவரி" : "Zone-verified freight"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/quotes/new"
                className="inline-flex items-center gap-2 min-h-[46px] px-5 sm:px-6 rounded-full bg-brand-gradient hover:brightness-105 text-[#0F172A] text-xs sm:text-sm font-bold shadow-brand-glow transition-all whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {t.home.rfqCta}
              </Link>
              <Link
                href="/categories"
                className="inline-flex items-center gap-1.5 min-h-[46px] px-5 rounded-full bg-white hover:bg-[#FFF1E8] border border-[var(--border-strong)] text-[#0F172A] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
              >
                {t.home.viewAll}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Photorealistic Category Grid (fixes English break-all wrapping!) */}
      <section aria-labelledby="cat-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="cat-heading" className="font-display font-bold text-xl sm:text-2xl text-[var(--ink)]">
            {t.home.browseCategories}
          </h2>
          <Link
            href="/categories"
            className="text-xs sm:text-sm font-bold text-[var(--brand-orange-action)] inline-flex items-center gap-1 hover:underline shrink-0 whitespace-nowrap"
          >
            {t.home.viewAll}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {categories.map((cat) => {
            const photoUrl = categoryPhotoMap.get(cat.slug) || `/catalog/${cat.iconKey}.svg`;
            const isPhoto = photoUrl.startsWith("https://");
            return (
              <Link
                key={cat.id}
                href={`/c/${cat.slug}`}
                className="group bg-white border border-[var(--border)] rounded-2xl overflow-hidden flex flex-col hover:border-[#FC6E20] hover:shadow-[0_12px_26px_-14px_rgba(252,110,32,0.4)] transition-all min-w-0"
              >
                <div className="aspect-[4/3] w-full bg-[#F1F5F9] overflow-hidden flex items-center justify-center border-b border-[var(--border)]">
                  <img
                    src={photoUrl}
                    alt=""
                    width={180}
                    height={135}
                    loading="eager"
                    className={
                      isPhoto
                        ? "w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        : "w-14 h-14 object-contain p-1 group-hover:scale-105 transition-transform duration-200"
                    }
                  />
                </div>
                <div className="px-2 py-2 text-center flex-1 flex items-center justify-center">
                  <span
                    className={`text-[11px] sm:text-xs font-bold text-[var(--ink)] leading-tight line-clamp-2 group-hover:text-[var(--brand-orange-action)] ${
                      locale === "ta" ? "break-words" : ""
                    }`}
                  >
                    {cat.name}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Interactive Tabbed + Construction-Stage Filterable Product Showcase */}
      <CatalogFilterGrid products={products} />

      {/* How Direct Ordering & Bulk RFQ Work — Builds Trust for First-Time Chennai Buyers */}
      <section aria-labelledby="how-heading" className="bg-white rounded-2xl border border-[var(--border)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="how-heading" className="font-display font-bold text-xl text-[var(--ink)]">
              {locale === "ta" ? "ஆர்டர் மற்றும் மேற்கோள் செயல்முறை" : "How procurement works on Buildogram.store"}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              {locale === "ta"
                ? "நேரடி ஆர்டர் அல்லது மொத்த பொருள் மேற்கோள் — எதுவும் மறைக்கப்பட்ட கட்டணமில்லை."
                : "Built for real construction sites — separate direct orders from variable-freight bulk quotes."}
            </p>
          </div>
          <Link href="/quotes/new" className="text-xs font-bold text-[var(--brand-orange-action)] hover:underline shrink-0">
            Start a BOQ request →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: Layers,
              step: "01",
              title: locale === "ta" ? "சரியான தரம் & PIN தேர்வு" : "Pick exact grade & site PIN",
              desc:
                locale === "ta"
                  ? "Fe500D, Fe550D, M-Sand, P-Sand, 20மிமீ ஜல்லி ஆகியவற்றை தனித்தனியாகத் தேடி அளவை உள்ளிடவும்."
                  : "Search by grade, diameter or Tamil term. Type exact quantities (like 250 bags or 3.5 m³) validated against MOQ and step rules.",
            },
            {
              icon: ClipboardCheck,
              step: "02",
              title: locale === "ta" ? "முழுமையான கட்டணச் சரிபார்ப்பு" : "Authoritative price & freight review",
              desc:
                locale === "ta"
                  ? "பொருள் விலை, GST, போக்குவரத்து ஆகியவை சர்வரில் சரிபார்க்கப்பட்ட பிறகே ஆர்டர் உறுதியாகும்."
                  : "Stocked items compute delivered totals transparently. Bulk items go to RFQ — unpriced lines are never billed as ₹0.",
            },
            {
              icon: Truck,
              step: "03",
              title: locale === "ta" ? "பகுதி டெலிவரி & கண்காணிப்பு" : "Tracked dispatch & receipts",
              desc:
                locale === "ta"
                  ? "ஒவ்வொரு லோடு டெலிவரி அளவும், குறைபாடு அறிக்கைகளும், மறு ஆர்டரும் உங்கள் கணக்கில் சேமிக்கப்படும்."
                  : "Track partial site drops (e.g., 60 then 40), log shortages/damages, and reorder later with fresh validated prices.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="rounded-xl bg-[var(--canvas)] border border-[var(--border)] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-[var(--brand-orange-soft)] text-[var(--brand-orange-action)] flex items-center justify-center">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <span className="font-display font-bold text-xs text-[var(--text-muted)] tabular-nums">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base text-[var(--ink)]">{item.title}</h3>
                <p className="text-xs text-[var(--text)] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Engineer RFQ + TMT Weight Utility Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0F172A] text-white rounded-2xl p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
          <div className="space-y-2.5 relative">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FC6E20] uppercase tracking-wide">
              <FileSpreadsheet className="w-4 h-4" />
              Bulk & BOQ Procurement
            </div>
            <h2 className="font-display font-bold text-xl sm:text-2xl leading-snug">
              {t.home.rfqCardTitle}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">{t.home.rfqCardSub}</p>
            <ul className="text-xs text-slate-300 space-y-1 pt-1">
              <li>• Multi-item steel, sand, aggregates, AAC & RMC lists</li>
              <li>• Confidential supplier bid comparison by Buildogram ops</li>
              <li>• Versioned quote revisions with clear validity window</li>
            </ul>
          </div>
          <div className="relative">
            <Link
              href="/quotes/new"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#FC6E20] hover:bg-[#fb923c] text-[#0F172A] text-sm font-bold transition-colors"
            >
              {t.home.rfqCta}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <TmtCalculator />
      </section>

      {/* Interactive Chennai Service Areas Strip */}
      <ZoneChipsStrip pins={activePins} />

      {/* AEO FAQ section managed directly from /ops/seo */}
      {homeFaqs.length > 0 && (
        <section aria-labelledby="faq-heading" className="bg-white rounded-2xl border border-[var(--border)] p-5 sm:p-6 space-y-4">
          <h2 id="faq-heading" className="font-display font-bold text-xl text-[var(--ink)]">
            {locale === "ta" ? "அடிக்கடி கேட்கப்படும் கேள்விகள்" : "Frequently Asked Questions"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {homeFaqs.map((q) => (
              <div key={q.question} className="rounded-xl bg-[var(--canvas)] border border-[var(--border)] p-4 space-y-1.5">
                <h3 className="font-bold text-sm text-[var(--ink)] leading-snug">{q.question}</h3>
                <p className="text-xs text-[var(--text)] leading-relaxed">{q.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
