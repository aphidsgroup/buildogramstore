import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getActiveLocale } from "@/server/context";
import { buildFaqJsonLd, getCmsPageBySlug, parseFaqs, parseKeyFacts } from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCmsPageBySlug(slug);
  if (!page || !page.published) return {};
  return {
    title: page.metaTitleEn || page.titleEn,
    description: page.metaDescriptionEn || page.summaryEn,
    robots: page.robotsIndex && process.env.APP_ENV === "production" ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function InfoCmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [locale, page] = await Promise.all([getActiveLocale(), getCmsPageBySlug(slug)]);
  if (!page || !page.published) notFound();

  const faqs = parseFaqs(page.faqJson);
  const facts = parseKeyFacts(page.keyFactsJson);
  const faqLd = buildFaqJsonLd(faqs);

  return (
    <article className="max-w-3xl mx-auto space-y-5 bg-white rounded-2xl border border-[var(--border)] p-5 sm:p-8">
      {faqLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      )}
      <Link href="/" className="text-xs font-semibold text-[var(--brand-orange-action)] hover:underline">← Back to Store</Link>
      <div className="space-y-1.5">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[var(--ink)]">
          {locale === "ta" && page.titleTa ? page.titleTa : page.titleEn}
        </h1>
        {(page.summaryEn || page.summaryTa) && (
          <p className="text-sm text-[var(--text-muted)]">
            {locale === "ta" && page.summaryTa ? page.summaryTa : page.summaryEn}
          </p>
        )}
      </div>

      {facts.length > 0 && (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-xs">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-[var(--text-muted)] font-semibold">{f.label}</dt>
              <dd className="font-bold text-[var(--ink)]">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="text-sm text-[var(--text)] leading-relaxed whitespace-pre-line">
        {locale === "ta" && page.bodyTa ? page.bodyTa : page.bodyEn}
      </div>

      {faqs.length > 0 && (
        <section className="space-y-2.5 pt-4 border-t border-[var(--border)]">
          <h2 className="font-display font-bold text-lg text-[var(--ink)]">Frequently Asked Questions</h2>
          {faqs.map((q) => (
            <div key={q.question} className="p-3.5 rounded-xl bg-[var(--surface-subtle)] space-y-1">
              <h3 className="font-bold text-sm text-[var(--ink)]">{q.question}</h3>
              <p className="text-xs text-[var(--text)] leading-relaxed">{q.answer}</p>
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
