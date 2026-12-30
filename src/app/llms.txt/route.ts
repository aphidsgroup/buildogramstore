import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { getSiteConfig, parseFaqs, parseKeyFacts } from "@/lib/cms";
import { serverEnv } from "@/server/env";

export const dynamic = "force-dynamic";

/**
 * Dynamic GEO / AIO `llms.txt` generated directly from SiteConfig, published CMS pages, and public catalogue specs.
 * Never exposes private prices, supplier costs, customer data, or internal URLs.
 */
export async function GET() {
  const origin = serverEnv.appOrigin;
  const [config, pages, categories, products] = await Promise.all([
    getSiteConfig(),
    prisma.cmsPage.findMany({ where: { published: true, robotsIndex: true }, orderBy: { slug: "asc" } }),
    prisma.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.product.findMany({
      where: { active: true, ...(serverEnv.enableDemoData ? {} : { isDemo: false }) },
      include: { category: true, variants: { where: { active: true }, select: { sku: true, labelEn: true, unit: true, minQty: true } } },
      orderBy: { sortOrder: "asc" },
      take: 100,
    }),
  ]);

  const lines: string[] = [
    `# ${config.brandName}`,
    `> ${config.llmsSummaryEn}`,
    "",
    "## Location & Service Coverage",
    `- City: ${config.serviceCity}, Tamil Nadu, India`,
    `- Service Areas: ${config.serviceAreasText}`,
    `- Address: ${config.sellerAddress}`,
    config.supportEmail ? `- Contact: ${config.supportEmail}` : "",
    config.supportPhone ? `- Phone: ${config.supportPhone}` : "",
    config.sellerLegalName ? `- Legal Seller: ${config.sellerLegalName}` : "",
    "",
    "## Material Categories",
    ...categories.map((c) => `- [${c.nameEn}](${origin}/c/${c.slug}): ${c.descriptionEn}`),
    "",
    "## Public Products & Exact Units",
    ...products.map((p) => {
      const varList = p.variants.map((v) => `${v.labelEn} (${v.sku}, min ${v.minQty.toString()} ${v.unit})`).join("; ");
      return `- [${p.nameEn}](${origin}/p/${p.slug}) — ${p.category.nameEn}${p.grade ? ` [${p.grade}]` : ""}: ${varList}`;
    }),
    "",
  ];

  const homePage = pages.find((p) => p.slug === "home");
  if (homePage) {
    const facts = parseKeyFacts(homePage.keyFactsJson);
    if (facts.length) {
      lines.push("## Key Facts");
      for (const f of facts) lines.push(`- ${f.label}: ${f.value}`);
      lines.push("");
    }
    const faqs = parseFaqs(homePage.faqJson);
    if (faqs.length) {
      lines.push("## Frequently Asked Questions");
      for (const q of faqs) {
        lines.push(`### ${q.question}`);
        lines.push(q.answer);
        lines.push("");
      }
    }
  }

  if (pages.filter((p) => p.slug !== "home").length > 0) {
    lines.push("## Store Pages");
    for (const p of pages.filter((x) => x.slug !== "home")) {
      lines.push(`- [${p.titleEn}](${origin}/info/${p.slug})${p.llmsSummaryEn ? `: ${p.llmsSummaryEn}` : ""}`);
    }
    lines.push("");
  }

  if (config.llmsExtraNotes?.trim()) {
    lines.push("## Additional Factual Notes");
    lines.push(config.llmsExtraNotes.trim());
    lines.push("");
  }

  return new NextResponse(lines.filter((l) => l !== undefined).join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
