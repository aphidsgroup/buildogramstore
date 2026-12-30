import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { getOptionalActor } from "@/server/context";
import { canManageProcurement } from "@/modules/orders/domain/lifecycle";
import { prisma } from "@/server/db";
import { ProductDetailClient } from "@/components/product-detail-client";
import type { PublicProductCardDTO } from "@/modules/catalog/application/catalog-service";

export const dynamic = "force-dynamic";

/**
 * Protected staff-only draft storefront preview using the real ProductDetailClient.
 * Never accessible publicly; unpriced drafts strictly show Request Quote (never ₹0).
 */
export default async function OpsImportCandidatePreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await getOptionalActor(await headers());
  if (!actor) redirect("/auth");
  if (!canManageProcurement(actor.globalRole)) redirect("/");

  const { id } = await params;
  const cand = await prisma.importCandidate.findUnique({ where: { id } }).catch(() => null);
  if (!cand) notFound();

  const gen = (cand.generatedJson as {
    titleEn?: string;
    titleTa?: string;
    summaryEn?: string;
    summaryTa?: string;
    variantLabelEn?: string;
    altTextEn?: string;
    specTable?: Array<{ labelEn: string; value: string }>;
  } | null) ?? {};

  const specs: Record<string, string> = {};
  for (const row of gen.specTable ?? []) {
    specs[row.labelEn] = row.value;
  }

  const previewDto: PublicProductCardDTO = {
    productId: `preview-${cand.id}`,
    slug: `preview-${cand.externalKey.toLowerCase()}`,
    categorySlug: cand.categorySlug,
    categoryName: cand.categorySlug,
    name: gen.titleEn || cand.externalKey,
    summary: gen.summaryEn || "Unpublished draft preview — verified facts only.",
    grade: cand.grade,
    imageUrl: "/catalog/cement.svg",
    imageAlt: gen.altTextEn || gen.titleEn || "Draft preview placeholder",
    isDemo: true,
    variants: [
      {
        variantId: `preview-var-${cand.id}`,
        sku: `DRAFT-${cand.externalKey}`,
        label: gen.variantLabelEn || cand.grade || "Draft spec",
        unit: cand.sellingUnit || "nos",
        baseUnit: cand.baseUnit || cand.sellingUnit || "nos",
        precisionScale: 0,
        minQty: "1",
        stepQty: "1",
        nominalMassKgPerM: null,
        defaultLengthM: null,
        packNote: cand.packSize,
        specs,
        mode: "RFQ",
        unitPricePaise: null, // Unpriced drafts NEVER show ₹0!
        taxBasis: "UNKNOWN",
        taxPercent: null,
        freightPaise: null,
        loadingPaise: 0,
        unloadingPaise: 0,
        expressEligible: false,
        codAllowed: false,
        leadTimeNote: "Confirmed on RFQ",
        validUntil: null,
        stockStatus: "ON_REQUEST",
        availableQty: null,
        sellerName: null,
        isDemo: true,
      },
    ],
  };

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>PROTECTED DRAFT PREVIEW</strong> — Not published on storefront. Missing selling price routes to Request Quote (RFQ).
        </span>
        <Link href="/ops/imports" className="underline font-bold">
          Back to Catalogue Import
        </Link>
      </div>
      <ProductDetailClient product={previewDto} />
    </div>
  );
}
