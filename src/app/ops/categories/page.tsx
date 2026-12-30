import { prisma } from "@/server/db";
import { OpsCategoriesClient } from "@/components/ops-categories-client";

export const dynamic = "force-dynamic";

export default async function OpsCategoriesPage() {
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return <OpsCategoriesClient categories={categories} />;
}
