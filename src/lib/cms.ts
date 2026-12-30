import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/server/db";

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface KeyFactEntry {
  label: string;
  value: string;
}

export function parseFaqs(raw: unknown): FaqEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is FaqEntry => Boolean(x && typeof x.question === "string" && typeof x.answer === "string"))
    .map((x) => ({ question: x.question.trim(), answer: x.answer.trim() }))
    .filter((x) => x.question && x.answer);
}

export function parseKeyFacts(raw: unknown): KeyFactEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is KeyFactEntry => Boolean(x && typeof x.label === "string" && typeof x.value === "string"))
    .map((x) => ({ label: x.label.trim(), value: x.value.trim() }))
    .filter((x) => x.label && x.value);
}

const getCachedSiteConfig = unstable_cache(
  async () => {
    try {
      const existing = await prisma.siteConfig.findUnique({ where: { id: "default" } });
      if (existing) return existing;
      return await prisma.siteConfig.create({ data: { id: "default" } });
    } catch {
      return {
        id: "default",
        brandName: "BUILDOGRAM.store",
        taglineEn: "Construction Materials • Chennai",
        taglineTa: "கட்டுமானப் பொருட்கள் • சென்னை",
        announcementEnabled: false,
        announcementEn: "",
        announcementTa: "",
        sellerLegalName: "",
        sellerGstin: "",
        sellerAddress: "Porur, Chennai 600089, Tamil Nadu, India",
        supportPhone: "",
        supportEmail: "buildogram.in@gmail.com",
        serviceCity: "Chennai",
        serviceAreasText:
          "Porur, Poonamallee, Velachery, Thoraipakkam, Sholinganallur, Tambaram, Anna Nagar, Guindy, Thiruvanmiyur",
        defaultMetaTitle: "Buildogram.store — Construction Materials • Chennai",
        defaultMetaDescription:
          "Engineer-led construction materials store for Chennai. Compare IS-grade cement, TMT Fe550D steel, M-Sand, P-Sand, jalli, AAC blocks, RMC, plywood, power tools and finishing items.",
        llmsSummaryEn:
          "Buildogram.store is a Chennai-first, engineer-led construction materials platform serving homeowners, site engineers, contractors and purchase teams.",
        llmsExtraNotes: "",
        updatedAt: new Date(),
      };
    }
  },
  ["site-config-v1"],
  { revalidate: 300, tags: ["site-config"] },
);

export const getSiteConfig = cache(async () => getCachedSiteConfig());

const getCachedCmsPage = unstable_cache(
  async (slug: string) => {
    try {
      return await prisma.cmsPage.findUnique({ where: { slug } });
    } catch {
      return null;
    }
  },
  ["cms-page-v1"],
  { revalidate: 300, tags: ["cms-pages"] },
);

export const getCmsPageBySlug = cache(async (slug: string) => getCachedCmsPage(slug));

/** Generate clean schema.org JSON-LD FAQPage object for AEO (Answer Engine Optimization). */
export function buildFaqJsonLd(faqs: FaqEntry[]) {
  if (faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
}
