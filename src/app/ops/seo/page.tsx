import { getSiteConfig, parseFaqs, parseKeyFacts } from "@/lib/cms";
import { prisma } from "@/server/db";
import { OpsSeoClient } from "@/components/ops-seo-client";

export const dynamic = "force-dynamic";

export default async function OpsSeoPage() {
  const [config, pages] = await Promise.all([
    getSiteConfig(),
    prisma.cmsPage.findMany({ orderBy: { slug: "asc" } }),
  ]);

  return (
    <OpsSeoClient
      initialDefaultMeta={{
        defaultMetaTitle: config.defaultMetaTitle,
        defaultMetaDescription: config.defaultMetaDescription,
        llmsSummaryEn: config.llmsSummaryEn,
        llmsExtraNotes: config.llmsExtraNotes,
      }}
      initialPages={pages.map((p) => ({
        slug: p.slug,
        titleEn: p.titleEn,
        titleTa: p.titleTa,
        summaryEn: p.summaryEn,
        summaryTa: p.summaryTa,
        bodyEn: p.bodyEn,
        bodyTa: p.bodyTa,
        metaTitleEn: p.metaTitleEn,
        metaTitleTa: p.metaTitleTa,
        metaDescriptionEn: p.metaDescriptionEn,
        metaDescriptionTa: p.metaDescriptionTa,
        canonicalUrl: p.canonicalUrl,
        robotsIndex: p.robotsIndex,
        llmsSummaryEn: p.llmsSummaryEn,
        faqJson: parseFaqs(p.faqJson),
        keyFactsJson: parseKeyFacts(p.keyFactsJson),
        published: p.published,
      }))}
    />
  );
}
