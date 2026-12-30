import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getActiveLocale, getSelectedPinCode } from "@/server/context";
import { getProductBySlug, getZoneCoverage } from "@/modules/catalog/application/catalog-service";
import { ProductDetailClient } from "@/components/product-detail-client";
import { TmtCalculator } from "@/components/tmt-calculator";
import { prisma } from "@/server/db";
import { buildFaqJsonLd, parseFaqs, parseKeyFacts } from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const raw = await prisma.product.findUnique({
    where: { slug },
    select: { nameEn: true, summaryEn: true, metaTitleEn: true, metaDescriptionEn: true, media: { where: { isPrimary: true }, take: 1, select: { url: true } } },
  });
  if (!raw) return {};
  return {
    title: raw.metaTitleEn || raw.nameEn,
    description: raw.metaDescriptionEn || raw.summaryEn.slice(0, 158),
    openGraph: raw.media[0]?.url ? { images: [raw.media[0].url] } : undefined,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [locale, pinCode] = await Promise.all([getActiveLocale(), getSelectedPinCode()]);
  const coverage = await getZoneCoverage(pinCode, locale);
  const [product, seoRow] = await Promise.all([
    getProductBySlug(slug, locale, coverage.supported ? coverage.zoneId : null),
    prisma.product.findUnique({ where: { slug }, select: { faqJson: true, keyFactsJson: true } }),
  ]);
  if (!product) notFound();

  const faqs = seoRow ? parseFaqs(seoRow.faqJson) : [];
  const facts = seoRow ? parseKeyFacts(seoRow.keyFactsJson) : [];
  const faqLd = buildFaqJsonLd(faqs);

  return (
    <div className="space-y-5">
      {faqLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      )}
      <nav aria-label="Breadcrumb" className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 flex-wrap">
        <Link href="/" className="hover:underline">Home</Link>
        <span>/</span>
        <Link href={`/c/${product.categorySlug}`} className="hover:underline">
          {product.categoryName}
        </Link>
        <span>/</span>
        <span className="text-[var(--ink)] font-semibold">{product.name}</span>
      </nav>

      <ProductDetailClient product={product} />

      {product.categorySlug === "tmt-steel" && <TmtCalculator />}

      {(facts.length > 0 || faqs.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {facts.length > 0 && (
            <div className="lg:col-span-5 bg-white rounded-2xl border border-[var(--border)] p-4 space-y-2.5">
              <h2 className="font-display font-bold text-base text-[var(--ink)]">Quick Technical Facts</h2>
              <dl className="divide-y divide-[var(--border)] text-xs">
                {facts.map((f) => (
                  <div key={f.label} className="py-2 flex justify-between gap-2">
                    <dt className="text-[var(--text-muted)] font-semibold">{f.label}</dt>
                    <dd className="font-bold text-[var(--ink)] text-right">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {faqs.length > 0 && (
            <div className={`${facts.length > 0 ? "lg:col-span-7" : "lg:col-span-12"} bg-white rounded-2xl border border-[var(--border)] p-4 space-y-2.5`}>
              <h2 className="font-display font-bold text-base text-[var(--ink)]">Frequently Asked Questions</h2>
              {faqs.map((q) => (
                <div key={q.question} className="p-3 rounded-xl bg-[var(--surface-subtle)] space-y-1">
                  <h3 className="font-bold text-sm text-[var(--ink)]">{q.question}</h3>
                  <p className="text-xs text-[var(--text)] leading-relaxed">{q.answer}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
