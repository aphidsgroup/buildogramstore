import type { MetadataRoute } from "next";
import { prisma } from "@/server/db";
import { serverEnv } from "@/server/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = serverEnv.appOrigin;
  const [categories, products, cmsPages] = await Promise.all([
    prisma.category.findMany({ where: { active: true }, select: { slug: true, updatedAt: true } }),
    prisma.product.findMany({
      where: { active: true, ...(serverEnv.enableDemoData ? {} : { isDemo: false }) },
      select: { slug: true, updatedAt: true },
    }),
    prisma.cmsPage.findMany({ where: { published: true, robotsIndex: true }, select: { slug: true, updatedAt: true } }),
  ]);

  return [
    { url: `${origin}/`, changeFrequency: "daily", priority: 1 },
    { url: `${origin}/categories`, changeFrequency: "weekly", priority: 0.8 },
    ...cmsPages
      .filter((p) => p.slug !== "home")
      .map((p) => ({
        url: `${origin}/info/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.5,
      })),
    ...categories.map((c) => ({
      url: `${origin}/c/${c.slug}`,
      lastModified: c.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((p) => ({
      url: `${origin}/p/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
  ];
}
