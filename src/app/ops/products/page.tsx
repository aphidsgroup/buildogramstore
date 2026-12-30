import { prisma } from "@/server/db";
import { OpsProductsClient } from "@/components/ops-products-client";

export const dynamic = "force-dynamic";

export default async function OpsProductsPage() {
  const [products, categories, zones] = await Promise.all([
    prisma.product.findMany({
      include: {
        category: { select: { id: true, nameEn: true } },
        media: { where: { isPrimary: true }, take: 1, select: { url: true } },
        variants: { select: { sku: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
    prisma.category.findMany({ select: { id: true, nameEn: true }, orderBy: { sortOrder: "asc" } }),
    prisma.zone.findMany({ select: { id: true, code: true, nameEn: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <OpsProductsClient
      initialProducts={products.map((p) => ({
        id: p.id,
        slug: p.slug,
        nameEn: p.nameEn,
        nameTa: p.nameTa,
        grade: p.grade,
        active: p.active,
        isDemo: p.isDemo,
        category: p.category,
        imageUrl: p.media[0]?.url || "/catalog/hardware.svg",
        variantCount: p.variants.length,
        skus: p.variants.map((v) => v.sku).join(", "),
      }))}
      categories={categories}
      zones={zones}
    />
  );
}
