import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/server/db";
import { serverEnv } from "@/server/env";
import {
  normaliseSearchTerm,
  extractDimensionTokens,
  extractGradeTokens,
} from "@/modules/catalog/domain/search";
import type { Locale } from "@/i18n/messages";
import type { PurchaseMode, StockStatus, TaxBasis } from "@prisma/client";

export interface ZoneCoverageDTO {
  pinCode: string;
  supported: boolean;
  zoneId: string | null;
  zoneCode: string | null;
  zoneName: string | null;
  locality: string | null;
  expressEligible: boolean;
  codMaxPaise: number | null;
  slots: {
    id: string;
    code: string;
    label: string;
    cutoffNote: string;
    isExpress: boolean;
  }[];
}

export interface PublicVariantOfferDTO {
  variantId: string;
  sku: string;
  label: string;
  unit: string;
  baseUnit: string;
  precisionScale: number;
  minQty: string;
  stepQty: string;
  nominalMassKgPerM: string | null;
  defaultLengthM: string | null;
  packNote: string | null;
  specs: Record<string, string>;
  mode: PurchaseMode;
  unitPricePaise: string | null; // NEVER includes costPaise!
  taxBasis: TaxBasis;
  taxPercent: string | null;
  freightPaise: number | null;
  loadingPaise: number;
  unloadingPaise: number;
  expressEligible: boolean;
  codAllowed: boolean;
  leadTimeNote: string | null;
  validUntil: string | null;
  stockStatus: StockStatus;
  availableQty: string | null;
  sellerName: string | null;
  isDemo: boolean;
  imageUrl?: string | null;
}

export interface PublicProductCardDTO {
  productId: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  summary: string;
  grade: string | null;
  imageUrl: string;
  imageAlt: string;
  isDemo: boolean;
  variants: PublicVariantOfferDTO[];
}

const getCachedZoneCoverage = unstable_cache(
  async (cleanPin: string, locale: Locale): Promise<ZoneCoverageDTO> => {
    const zp = await prisma.zonePin.findUnique({
      where: { pinCode: cleanPin },
      include: {
        zone: {
          include: {
            slots: {
              where: { active: true },
              orderBy: { sortOrder: "asc" },
            },
          },
        },
      },
    });

    if (!zp || !zp.active || !zp.zone.active) {
      return {
        pinCode: cleanPin,
        supported: false,
        zoneId: null,
        zoneCode: null,
        zoneName: null,
        locality: null,
        expressEligible: false,
        codMaxPaise: null,
        slots: [],
      };
    }

    return {
      pinCode: zp.pinCode,
      supported: true,
      zoneId: zp.zone.id,
      zoneCode: zp.zone.code,
      zoneName: locale === "ta" ? zp.zone.nameTa : zp.zone.nameEn,
      locality: locale === "ta" ? zp.localityTa : zp.localityEn,
      expressEligible: zp.expressEligible,
      codMaxPaise: zp.codMaxPaise,
      slots: zp.zone.slots
        .filter((s) => !s.isExpress || zp.expressEligible)
        .map((s) => ({
          id: s.id,
          code: s.code,
          label: locale === "ta" ? s.labelTa : s.labelEn,
          cutoffNote: locale === "ta" ? s.cutoffNoteTa : s.cutoffNoteEn,
          isExpress: s.isExpress,
        })),
    };
  },
  ["zone-coverage-v1"],
  { revalidate: 300, tags: ["zones"] },
);

export const getZoneCoverage = cache(async (pinCode: string, locale: Locale): Promise<ZoneCoverageDTO> => {
  const cleanPin = pinCode.trim();
  if (!/^\d{6}$/.test(cleanPin)) {
    return {
      pinCode: cleanPin,
      supported: false,
      zoneId: null,
      zoneCode: null,
      zoneName: null,
      locality: null,
      expressEligible: false,
      codMaxPaise: null,
      slots: [],
    };
  }
  return getCachedZoneCoverage(cleanPin, locale);
});

const getCachedActivePins = unstable_cache(
  async (locale: Locale) => {
    const rows = await prisma.zonePin.findMany({
      where: { active: true, zone: { active: true } },
      include: { zone: true },
      orderBy: { pinCode: "asc" },
    });
    return rows.map((r) => ({
      pinCode: r.pinCode,
      locality: locale === "ta" ? r.localityTa : r.localityEn,
      zoneName: locale === "ta" ? r.zone.nameTa : r.zone.nameEn,
      expressEligible: r.expressEligible,
    }));
  },
  ["active-pins-v1"],
  { revalidate: 300, tags: ["zones"] },
);

export const listActivePins = cache(async (locale: Locale) => getCachedActivePins(locale));

const getCachedCategories = unstable_cache(
  async (locale: Locale) => {
    const rows = await prisma.category.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      include: {
        _count: {
          select: {
            products: {
              where: {
                active: true,
                ...(serverEnv.enableDemoData ? {} : { isDemo: false }),
              },
            },
          },
        },
      },
    });
    return rows.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: locale === "ta" ? c.nameTa : c.nameEn,
      description: locale === "ta" ? c.descriptionTa : c.descriptionEn,
      iconKey: c.iconKey,
      productCount: c._count.products,
    }));
  },
  ["categories-v1"],
  { revalidate: 120, tags: ["catalog"] },
);

export const listCategories = cache(async (locale: Locale) => getCachedCategories(locale));

function mapProductToDTO(
  p: {
    id: string;
    slug: string;
    nameEn: string;
    nameTa: string;
    summaryEn: string;
    summaryTa: string;
    grade: string | null;
    specsJson: unknown;
    isDemo: boolean;
    category: { slug: string; nameEn: string; nameTa: string };
    media: { url: string; altEn: string; altTa: string }[];
    variants: {
      id: string;
      sku: string;
      labelEn: string;
      labelTa: string;
      unit: string;
      baseUnit: string;
      precisionScale: number;
      minQty: { toString(): string };
      stepQty: { toString(): string };
      nominalMassKgPerM: { toString(): string } | null;
      defaultLengthM: { toString(): string } | null;
      packNoteEn: string | null;
      packNoteTa: string | null;
      defaultMode: PurchaseMode;
      specsJson: unknown;
      isDemo: boolean;
      offers: {
        mode: PurchaseMode;
        unitPricePaise: { toString(): string } | null;
        taxBasis: TaxBasis;
        taxPercent: { toString(): string } | null;
        freightPaise: number | null;
        loadingPaise: number;
        unloadingPaise: number;
        minQty: { toString(): string };
        stepQty: { toString(): string };
        expressEligible: boolean;
        codAllowed: boolean;
        leadTimeNoteEn: string | null;
        leadTimeNoteTa: string | null;
        validUntil: Date;
        seller: { legalName: string };
      }[];
      stockItems: { status: StockStatus; availableQty: { toString(): string } }[];
    }[];
  },
  locale: Locale,
  zoneId: string | null,
): PublicProductCardDTO {
  const img = p.media[0];
  return {
    productId: p.id,
    slug: p.slug,
    categorySlug: p.category.slug,
    categoryName: locale === "ta" ? p.category.nameTa : p.category.nameEn,
    name: locale === "ta" ? p.nameTa : p.nameEn,
    summary: locale === "ta" ? p.summaryTa : p.summaryEn,
    grade: p.grade,
    imageUrl: img?.url || `/catalog/${p.category.slug === "tmt-steel" ? "steel" : p.category.slug}.svg`,
    imageAlt: img ? (locale === "ta" ? img.altTa : img.altEn) : p.nameEn,
    isDemo: p.isDemo,
    variants: p.variants.map((v) => {
      const offer = zoneId ? v.offers[0] : undefined;
      const stock = zoneId ? v.stockItems[0] : undefined;
      const isExpired = offer ? offer.validUntil.getTime() < Date.now() : true;
      const effectiveMode: PurchaseMode =
        !offer || isExpired || offer.unitPricePaise === null || offer.freightPaise === null || offer.taxBasis === "UNKNOWN"
          ? "RFQ"
          : offer.mode;

      return {
        variantId: v.id,
        sku: v.sku,
        label: locale === "ta" ? v.labelTa : v.labelEn,
        unit: v.unit,
        baseUnit: v.baseUnit,
        precisionScale: v.precisionScale,
        minQty: (offer && !isExpired ? offer.minQty : v.minQty).toString(),
        stepQty: (offer && !isExpired ? offer.stepQty : v.stepQty).toString(),
        nominalMassKgPerM: v.nominalMassKgPerM?.toString() ?? null,
        defaultLengthM: v.defaultLengthM?.toString() ?? null,
        packNote: locale === "ta" ? v.packNoteTa : v.packNoteEn,
        specs: {
          ...(p.specsJson && typeof p.specsJson === "object" && !Array.isArray(p.specsJson)
            ? (p.specsJson as Record<string, string>)
            : {}),
          ...(v.specsJson && typeof v.specsJson === "object" && !Array.isArray(v.specsJson)
            ? (v.specsJson as Record<string, string>)
            : {}),
          ...(v.nominalMassKgPerM ? { "Nominal Mass": `${v.nominalMassKgPerM.toString()} kg/m` } : {}),
          ...(v.defaultLengthM ? { "Standard Length": `${v.defaultLengthM.toString()} m` } : {}),
        },
        mode: effectiveMode,
        unitPricePaise: offer && !isExpired && effectiveMode === "DIRECT" ? offer.unitPricePaise?.toString() ?? null : null,
        taxBasis: offer && !isExpired ? offer.taxBasis : "UNKNOWN",
        taxPercent: offer && !isExpired ? offer.taxPercent?.toString() ?? null : null,
        freightPaise: offer && !isExpired ? offer.freightPaise : null,
        loadingPaise: offer && !isExpired ? offer.loadingPaise : 0,
        unloadingPaise: offer && !isExpired ? offer.unloadingPaise : 0,
        expressEligible: offer && !isExpired ? offer.expressEligible : false,
        codAllowed: offer && !isExpired ? offer.codAllowed : false,
        leadTimeNote: offer && !isExpired ? (locale === "ta" ? offer.leadTimeNoteTa : offer.leadTimeNoteEn) : null,
        validUntil: offer && !isExpired ? offer.validUntil.toISOString() : null,
        stockStatus: stock ? stock.status : "ON_REQUEST",
        availableQty: stock ? stock.availableQty.toString() : null,
        sellerName: offer && !isExpired ? offer.seller.legalName : null,
        isDemo: v.isDemo,
        imageUrl:
          v.specsJson &&
          typeof v.specsJson === "object" &&
          !Array.isArray(v.specsJson) &&
          typeof (v.specsJson as Record<string, unknown>).variantImageUrl === "string"
            ? ((v.specsJson as Record<string, unknown>).variantImageUrl as string)
            : null,
      };
    }),
  };
}

function buildProductInclude(zoneId: string | null) {
  return {
    category: { select: { slug: true, nameEn: true, nameTa: true } },
    media: {
      where: { isPrimary: true },
      take: 1,
      select: { url: true, altEn: true, altTa: true },
    },
    variants: {
      where: {
        active: true,
        ...(serverEnv.enableDemoData ? {} : { isDemo: false }),
      },
      orderBy: { sortOrder: "asc" as const },
      select: {
        id: true,
        sku: true,
        labelEn: true,
        labelTa: true,
        unit: true,
        baseUnit: true,
        precisionScale: true,
        minQty: true,
        stepQty: true,
        nominalMassKgPerM: true,
        defaultLengthM: true,
        packNoteEn: true,
        packNoteTa: true,
        defaultMode: true,
        specsJson: true,
        isDemo: true,
        // STRICT PROJECTION: costPaise is intentionally EXCLUDED from public offers
        offers: zoneId
          ? {
              where: {
                zoneId,
                active: true,
                ...(serverEnv.enableDemoData ? {} : { isDemo: false }),
              },
              orderBy: { version: "desc" as const },
              take: 1,
              select: {
                mode: true,
                unitPricePaise: true,
                taxBasis: true,
                taxPercent: true,
                freightPaise: true,
                loadingPaise: true,
                unloadingPaise: true,
                minQty: true,
                stepQty: true,
                expressEligible: true,
                codAllowed: true,
                leadTimeNoteEn: true,
                leadTimeNoteTa: true,
                validUntil: true,
                seller: { select: { legalName: true } },
              },
            }
          : {
              where: { id: "__none__" },
              select: {
                mode: true,
                unitPricePaise: true,
                taxBasis: true,
                taxPercent: true,
                freightPaise: true,
                loadingPaise: true,
                unloadingPaise: true,
                minQty: true,
                stepQty: true,
                expressEligible: true,
                codAllowed: true,
                leadTimeNoteEn: true,
                leadTimeNoteTa: true,
                validUntil: true,
                seller: { select: { legalName: true } },
              },
            },
        stockItems: zoneId
          ? {
              where: { zoneId },
              take: 1,
              select: { status: true, availableQty: true },
            }
          : {
              where: { id: "__none__" },
              select: { status: true, availableQty: true },
            },
      },
    },
  };
}

const getCachedCatalogProducts = unstable_cache(
  async (
    locale: Locale,
    zoneId: string | null,
    categorySlug: string,
    query: string,
    mode: string,
    limit: number,
  ): Promise<PublicProductCardDTO[]> => {
    const rawQuery = query.trim();
    const normQuery = normaliseSearchTerm(rawQuery);
    const dimTokens = extractDimensionTokens(rawQuery);
    const gradeTokens = extractGradeTokens(rawQuery);

    const products = await prisma.product.findMany({
      where: {
        active: true,
        ...(serverEnv.enableDemoData ? {} : { isDemo: false }),
        ...(categorySlug ? { category: { slug: categorySlug } } : {}),
        ...(normQuery
          ? {
              OR: [
                { nameEn: { contains: rawQuery, mode: "insensitive" } },
                { nameTa: { contains: rawQuery, mode: "insensitive" } },
                { grade: { contains: rawQuery, mode: "insensitive" } },
                { aliases: { some: { normalisedTerm: { contains: normQuery } } } },
                { variants: { some: { sku: { equals: rawQuery, mode: "insensitive" } } } },
                { variants: { some: { labelEn: { contains: rawQuery, mode: "insensitive" } } } },
                ...(dimTokens.length > 0
                  ? [
                      {
                        aliases: {
                          some: {
                            OR: dimTokens.map((t) => ({ normalisedTerm: { contains: t } })),
                          },
                        },
                      },
                    ]
                  : []),
                ...(gradeTokens.length > 0
                  ? gradeTokens.map((g) => ({
                      grade: { contains: g, mode: "insensitive" as const },
                    }))
                  : []),
              ],
            }
          : {}),
      },
      include: buildProductInclude(zoneId),
      orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
      take: limit,
    });

    let mapped = products.map((p) => mapProductToDTO(p, locale, zoneId));

    // Precision ranking, strict grade matching & dimension filtering:
    // Never substitute Fe550D when user explicitly asked for Fe500D (and vice versa).
    if (normQuery) {
      if (gradeTokens.length > 0) {
        mapped = mapped.filter((prod) => {
          const gradeHay = normaliseSearchTerm(
            `${prod.grade ?? ""} ${prod.name} ${prod.variants.map((v) => v.label).join(" ")}`,
          );
          return gradeTokens.every((g) => {
            const escaped = g.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(gradeHay);
          });
        });
      }

      if (dimTokens.length > 0) {
        mapped = mapped
          .map((prod) => {
            const matching = prod.variants.filter((v) => {
              const hay = normaliseSearchTerm(`${v.sku} ${v.label} ${JSON.stringify(v.specs)}`);
              return dimTokens.every((d) => hay.includes(d));
            });
            if (matching.length === 0) return null;
            return { ...prod, variants: matching };
          })
          .filter((p): p is PublicProductCardDTO => p !== null);
      }

      mapped = mapped
        .map((prod) => {
          const skuExact = prod.variants.some((v) => v.sku.toLowerCase() === rawQuery.toLowerCase());
          const score =
            (skuExact ? 100 : 0) +
            (gradeTokens.some((g) => normaliseSearchTerm(prod.grade ?? "").includes(g)) ? 20 : 0) +
            (dimTokens.length > 0 ? 15 : 0);
          return { prod, score };
        })
        .sort((a, b) => b.score - a.score)
        .map((x) => x.prod);
    }

    if (mode === "DIRECT" || mode === "RFQ") {
      mapped = mapped
        .map((p) => ({
          ...p,
          variants: p.variants.filter((v) => v.mode === mode),
        }))
        .filter((p) => p.variants.length > 0);
    }

    return mapped;
  },
  ["catalog-products-v1"],
  { revalidate: 60, tags: ["catalog"] },
);

export async function listCatalogProducts(params: {
  locale: Locale;
  zoneId: string | null;
  categorySlug?: string;
  query?: string;
  mode?: "DIRECT" | "RFQ";
  limit?: number;
}): Promise<PublicProductCardDTO[]> {
  const limit = Math.min(params.limit ?? 40, 100);
  return getCachedCatalogProducts(
    params.locale,
    params.zoneId,
    params.categorySlug ?? "",
    params.query ?? "",
    params.mode ?? "",
    limit,
  );
}

const getCachedProductBySlug = unstable_cache(
  async (slug: string, locale: Locale, zoneId: string | null): Promise<PublicProductCardDTO | null> => {
    const product = await prisma.product.findFirst({
      where: {
        slug,
        active: true,
        ...(serverEnv.enableDemoData ? {} : { isDemo: false }),
      },
      include: buildProductInclude(zoneId),
    });
    if (!product) return null;
    return mapProductToDTO(product, locale, zoneId);
  },
  ["product-by-slug-v1"],
  { revalidate: 60, tags: ["catalog"] },
);

export const getProductBySlug = cache(
  async (slug: string, locale: Locale, zoneId: string | null): Promise<PublicProductCardDTO | null> =>
    getCachedProductBySlug(slug, locale, zoneId),
);
