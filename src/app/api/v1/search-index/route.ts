import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { prisma } from "@/server/db";
import { serverEnv } from "@/server/env";
import { normaliseSearchTerm } from "@/modules/catalog/domain/search";

export interface SearchIndexItem {
  id: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  catEn: string;
  catTa: string;
  grade: string | null;
  img: string;
  vCount: number;
  skus: string[];
  vLabelsEn: string[];
  vLabelsTa: string[];
  hay: string;
}

const getCachedSearchIndex = unstable_cache(
  async (): Promise<SearchIndexItem[]> => {
    const products = await prisma.product.findMany({
      where: {
        active: true,
        ...(serverEnv.enableDemoData ? {} : { isDemo: false }),
      },
      orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
      select: {
        id: true,
        slug: true,
        nameEn: true,
        nameTa: true,
        grade: true,
        category: { select: { slug: true, nameEn: true, nameTa: true } },
        brand: { select: { name: true } },
        media: { where: { isPrimary: true }, take: 1, select: { url: true } },
        aliases: { select: { normalisedTerm: true } },
        variants: {
          where: {
            active: true,
            ...(serverEnv.enableDemoData ? {} : { isDemo: false }),
          },
          orderBy: { sortOrder: "asc" },
          select: { sku: true, labelEn: true, labelTa: true },
        },
      },
    });

    return products.map((p) => {
      const img =
        p.media[0]?.url ||
        `/catalog/${p.category.slug === "tmt-steel" ? "steel" : p.category.slug}.svg`;
      const skus = p.variants.map((v) => v.sku);
      const vLabelsEn = p.variants.map((v) => v.labelEn);
      const vLabelsTa = p.variants.map((v) => v.labelTa);
      const hay = normaliseSearchTerm(
        [
          p.nameEn,
          p.nameTa,
          p.brand?.name ?? "",
          p.category.nameEn,
          p.category.nameTa,
          p.grade ?? "",
          ...p.aliases.map((a) => a.normalisedTerm),
          ...skus,
          ...vLabelsEn,
          ...vLabelsTa,
        ].join(" "),
      );

      return {
        id: p.id,
        slug: p.slug,
        nameEn: p.nameEn,
        nameTa: p.nameTa,
        catEn: p.category.nameEn,
        catTa: p.category.nameTa,
        grade: p.grade,
        img,
        vCount: p.variants.length,
        skus,
        vLabelsEn,
        vLabelsTa,
        hay,
      };
    });
  },
  ["public-search-index-v1"],
  { revalidate: 120, tags: ["catalog"] },
);

export async function GET() {
  try {
    const items = await getCachedSearchIndex();
    return NextResponse.json(
      { items },
      {
        headers: {
          // Public non-sensitive catalogue metadata only (zero prices, zero user data, zero costPaise).
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
        },
      },
    );
  } catch (err) {
    console.error("GET /api/v1/search-index error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ items: [] }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
