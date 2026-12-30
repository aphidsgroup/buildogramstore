import fs from "fs";
import path from "path";
import crypto from "crypto";
import { spawnSync } from "child_process";
import { PrismaClient, type Prisma } from "@prisma/client";
import {
  EXPANSION_NEW_CATEGORIES,
  EXPANSION_PRODUCTS,
  EXISTING_FAMILY_VARIANT_ADDITIONS,
  type ExpansionVariant,
} from "./verified-catalog-expansion";
import { normaliseSearchTerm, escapeCsvCell } from "../../src/modules/catalog/domain/search";

interface QueueRow {
  id: number;
  source: string;
  category: string;
  url: string;
  item: string;
  status: string;
  mediaStatus: string;
  conflict: string;
}

const ISOLATED_SCHEMA: string = "catalogue_exp_dev";
const PENDING_PHOTO_URL = "/catalog/photo-pending.svg";
const REPORT_DIR = path.resolve(process.cwd(), "catalogue-importer", "expansion", "reports");

// Generic cross-brand placeholders that must NEVER remain on branded products
const BANNED_BRANDED_PLACEHOLDERS = new Set([
  "gen-cement.jpg",
  "gen-steel.jpg",
  "gen-aac.jpg",
  "gen-waterproofing.jpg",
  "gen-plumbing.jpg",
  "gen-electrical.jpg",
  "gen-tiles.jpg",
]);

// Unbranded commodity SKUs where an unbranded studio illustration is honest (not impersonating a brand pack)
const UNBRANDED_COMMODITY_SLUGS = new Set([
  "washed-msand-zone-ii",
  "plastering-psand-fine",
  "blue-metal-jalli-aggregates",
  "wire-cut-red-clay-bricks",
  "ready-mix-concrete-m20-m25-m30",
  "gi-binding-wire-fasteners",
]);

function loadEnvLocal() {
  for (const name of [".env.local", ".env"]) {
    const envPath = path.resolve(process.cwd(), name);
    if (!fs.existsSync(envPath)) continue;
    for (const rawLine of fs.readFileSync(envPath, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq > 0) {
        const k = line.slice(0, eq).trim();
        const v = line.slice(eq + 1).trim();
        if (!process.env[k]) process.env[k] = v;
      }
    }
  }
}

function withSchema(urlStr: string, schema: string): string {
  const u = new URL(urlStr);
  u.searchParams.set("schema", schema);
  return u.toString();
}

function htmlEsc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function deriveRequestedShot(brand: string, nameEn: string, sku: string, labelEn: string): string {
  return `Authorised clean front/back retail photo for ${brand} — ${nameEn} (${labelEn}, SKU ${sku}), showing brand mark, exact grade/model, and net pack size; written commercial usage rights required.`;
}

function stableKey(prefix: string, raw: string): string {
  return `${prefix}-${crypto.createHash("sha1").update(raw).digest("hex").slice(0, 12).toUpperCase()}`;
}

function basenameOfUrl(url: string): string {
  try {
    return path.basename(new URL(url).pathname);
  } catch {
    return path.basename(url);
  }
}

async function main() {
  loadEnvLocal();
  const rawDirect = process.env.DIRECT_URL || "";
  if (!rawDirect) {
    throw new Error("DIRECT_URL is required to create isolated schema catalogue_exp_dev (never touches public.*).");
  }
  if (ISOLATED_SCHEMA === "public") {
    throw new Error("REFUSED: ISOLATED_SCHEMA must never be public.");
  }

  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const queuePath = path.resolve(process.cwd(), "catalogue-importer", "expansion", "queue-52-research.json");
  const queueRows = JSON.parse(fs.readFileSync(queuePath, "utf8")) as QueueRow[];

  // 1) Read baseline strictly READ-ONLY from public schema
  const pubDb = new PrismaClient({ datasources: { db: { url: rawDirect } } });
  let baselineCategories;
  let baselineBrands;
  let baselineProducts;
  let baselineSiteConfig;
  let baselineZones;
  let baselinePins;
  let baselineSlots;
  try {
    baselineCategories = await pubDb.category.findMany({ orderBy: { sortOrder: "asc" } });
    baselineBrands = await pubDb.brand.findMany({ where: { isDemo: false, active: true } });
    baselineProducts = await pubDb.product.findMany({
      where: { isDemo: false, active: true },
      include: {
        category: true,
        brand: true,
        media: true,
        aliases: true,
        variants: { where: { active: true }, orderBy: { sortOrder: "asc" } },
      },
      orderBy: { sortOrder: "asc" },
    });
    baselineSiteConfig = await pubDb.siteConfig.findUnique({ where: { id: "default" } });
    baselineZones = await pubDb.zone.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
    baselinePins = await pubDb.zonePin.findMany({ where: { active: true }, orderBy: { pinCode: "asc" } });
    baselineSlots = await pubDb.deliverySlot.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  } finally {
    await pubDb.$disconnect();
  }

  // Baseline counts by category
  const beforeByCategory = new Map<string, { nameEn: string; families: number; variants: number }>();
  for (const c of baselineCategories) {
    beforeByCategory.set(c.slug, { nameEn: c.nameEn, families: 0, variants: 0 });
  }
  for (const p of baselineProducts) {
    const entry = beforeByCategory.get(p.category.slug) ?? { nameEn: p.category.nameEn, families: 0, variants: 0 };
    entry.families += 1;
    entry.variants += p.variants.length;
    beforeByCategory.set(p.category.slug, entry);
  }
  const beforeTotals = {
    categories: baselineCategories.length,
    families: baselineProducts.length,
    variants: baselineProducts.reduce((sum, p) => sum + p.variants.length, 0),
    authorisedBrandPackPhotos: 0,
    sharedGenericPlaceholderFamilies: baselineProducts.filter((p) => {
      const m = p.media.find((x) => x.isPrimary) ?? p.media[0];
      return m ? BANNED_BRANDED_PLACEHOLDERS.has(basenameOfUrl(m.url)) : false;
    }).length,
  };

  console.log(`Baseline (read-only public): ${beforeTotals.families} families, ${beforeTotals.variants} variants, ${beforeTotals.categories} categories`);

  // 2) Push Prisma schema strictly into isolated schema `catalogue_exp_dev`
  const isolatedUrl = withSchema(rawDirect, ISOLATED_SCHEMA);
  console.log(`Pushing Prisma schema into isolated schema "${ISOLATED_SCHEMA}" (public.* untouched)...`);
  const push = spawnSync("pnpm", ["prisma", "db", "push", "--skip-generate", "--accept-data-loss"], {
    env: { ...process.env, DATABASE_URL: isolatedUrl, DIRECT_URL: isolatedUrl },
    encoding: "utf8",
    shell: true,
  });
  if (push.status !== 0) {
    throw new Error(`Isolated schema push failed: ${push.stderr || push.stdout}`);
  }

  const db = new PrismaClient({ datasources: { db: { url: isolatedUrl } } });
  try {
    // 3) Copy SiteConfig, Zones, Pins, Delivery Slots into isolated schema
    if (baselineSiteConfig) {
      const { updatedAt: _u, ...cfgData } = baselineSiteConfig;
      void _u;
      await db.siteConfig.upsert({
        where: { id: "default" },
        update: cfgData,
        create: cfgData,
      });
    } else {
      await db.siteConfig.upsert({
        where: { id: "default" },
        update: {},
        create: { id: "default", supportPhone: "+91 93602 32456" },
      });
    }

    const zoneIdMap = new Map<string, string>();
    for (const z of baselineZones) {
      const rec = await db.zone.upsert({
        where: { code: z.code },
        update: { nameEn: z.nameEn, nameTa: z.nameTa, city: z.city, active: z.active, sortOrder: z.sortOrder },
        create: { code: z.code, nameEn: z.nameEn, nameTa: z.nameTa, city: z.city, active: z.active, sortOrder: z.sortOrder },
      });
      zoneIdMap.set(z.id, rec.id);
    }
    for (const pin of baselinePins) {
      const newZoneId = zoneIdMap.get(pin.zoneId);
      if (!newZoneId) continue;
      await db.zonePin.upsert({
        where: { pinCode: pin.pinCode },
        update: { zoneId: newZoneId, localityEn: pin.localityEn, localityTa: pin.localityTa, expressEligible: pin.expressEligible, codMaxPaise: pin.codMaxPaise, active: true },
        create: { pinCode: pin.pinCode, zoneId: newZoneId, localityEn: pin.localityEn, localityTa: pin.localityTa, expressEligible: pin.expressEligible, codMaxPaise: pin.codMaxPaise, active: true },
      });
    }
    for (const slot of baselineSlots) {
      const newZoneId = zoneIdMap.get(slot.zoneId);
      if (!newZoneId) continue;
      await db.deliverySlot.upsert({
        where: { code: slot.code },
        update: { zoneId: newZoneId, labelEn: slot.labelEn, labelTa: slot.labelTa, cutoffNoteEn: slot.cutoffNoteEn, cutoffNoteTa: slot.cutoffNoteTa, isExpress: slot.isExpress, active: true, sortOrder: slot.sortOrder },
        create: { zoneId: newZoneId, code: slot.code, labelEn: slot.labelEn, labelTa: slot.labelTa, cutoffNoteEn: slot.cutoffNoteEn, cutoffNoteTa: slot.cutoffNoteTa, isExpress: slot.isExpress, active: true, sortOrder: slot.sortOrder },
      });
    }

    // 4) Seed baseline categories + 2 new expansion categories = 14 categories
    const catMap = new Map<string, string>();
    for (const c of baselineCategories) {
      const rec = await db.category.upsert({
        where: { slug: c.slug },
        update: { nameEn: c.nameEn, nameTa: c.nameTa, descriptionEn: c.descriptionEn, descriptionTa: c.descriptionTa, iconKey: c.iconKey, sortOrder: c.sortOrder, active: true },
        create: { slug: c.slug, nameEn: c.nameEn, nameTa: c.nameTa, descriptionEn: c.descriptionEn, descriptionTa: c.descriptionTa, iconKey: c.iconKey, sortOrder: c.sortOrder, active: true },
      });
      catMap.set(c.slug, rec.id);
    }
    for (const c of EXPANSION_NEW_CATEGORIES) {
      const rec = await db.category.upsert({
        where: { slug: c.slug },
        update: { ...c, active: true },
        create: { ...c, active: true },
      });
      catMap.set(c.slug, rec.id);
    }

    // 5) Seed baseline brands
    const brandMap = new Map<string, string>();
    for (const b of baselineBrands) {
      const rec = await db.brand.upsert({
        where: { slug: b.slug },
        update: { name: b.name, isDemo: false, active: true },
        create: { slug: b.slug, name: b.name, isDemo: false, active: true },
      });
      brandMap.set(b.slug, rec.id);
    }

    // 6) Seed baseline 22 products cleanly — replacing ALL branded/shared generic photos with /catalog/photo-pending.svg!
    let baselineBrandedReplacedCount = 0;
    for (const p of baselineProducts) {
      const categoryId = catMap.get(p.category.slug);
      if (!categoryId) continue;
      const brandId = p.brand ? brandMap.get(p.brand.slug) ?? null : null;
      const prod = await db.product.upsert({
        where: { slug: p.slug },
        update: {
          categoryId,
          brandId,
          nameEn: p.nameEn,
          nameTa: p.nameTa,
          summaryEn: p.summaryEn,
          summaryTa: p.summaryTa,
          grade: p.grade,
          specsJson: p.specsJson as Prisma.InputJsonValue,
          keyFactsJson: p.keyFactsJson as Prisma.InputJsonValue,
          faqJson: p.faqJson as Prisma.InputJsonValue,
          metaTitleEn: p.metaTitleEn,
          metaTitleTa: p.metaTitleTa,
          metaDescriptionEn: p.metaDescriptionEn,
          metaDescriptionTa: p.metaDescriptionTa,
          sortOrder: p.sortOrder,
          isDemo: false,
          active: true,
        },
        create: {
          slug: p.slug,
          categoryId,
          brandId,
          nameEn: p.nameEn,
          nameTa: p.nameTa,
          summaryEn: p.summaryEn,
          summaryTa: p.summaryTa,
          grade: p.grade,
          specsJson: p.specsJson as Prisma.InputJsonValue,
          keyFactsJson: p.keyFactsJson as Prisma.InputJsonValue,
          faqJson: p.faqJson as Prisma.InputJsonValue,
          metaTitleEn: p.metaTitleEn,
          metaTitleTa: p.metaTitleTa,
          metaDescriptionEn: p.metaDescriptionEn,
          metaDescriptionTa: p.metaDescriptionTa,
          sortOrder: p.sortOrder,
          isDemo: false,
          active: true,
        },
      });

      const isCommodity = UNBRANDED_COMMODITY_SLUGS.has(p.slug);
      const origMedia = p.media.find((x) => x.isPrimary) ?? p.media[0];
      const usePendingFallback = !isCommodity;
      if (usePendingFallback) baselineBrandedReplacedCount++;

      await db.mediaAsset.upsert({
        where: { publicId: `buildogram-exp/${p.slug}` },
        update: {
          url: usePendingFallback ? PENDING_PHOTO_URL : (origMedia?.url ?? PENDING_PHOTO_URL),
          altEn: usePendingFallback
            ? `${p.nameEn} — authorised retail pack photo pending`
            : `${p.nameEn} — unbranded illustrative studio reference`,
          altTa: usePendingFallback
            ? `${p.nameTa} — அங்கீகரிக்கப்பட்ட தயாரிப்புப் படம் விரைவில்`
            : `${p.nameTa} — பொதுவான மாதிரி குறிப்பு படம்`,
          isPrimary: true,
          isDemo: false,
        },
        create: {
          productId: prod.id,
          publicId: `buildogram-exp/${p.slug}`,
          url: usePendingFallback ? PENDING_PHOTO_URL : (origMedia?.url ?? PENDING_PHOTO_URL),
          altEn: usePendingFallback
            ? `${p.nameEn} — authorised retail pack photo pending`
            : `${p.nameEn} — unbranded illustrative studio reference`,
          altTa: usePendingFallback
            ? `${p.nameTa} — அங்கீகரிக்கப்பட்ட தயாரிப்புப் படம் விரைவில்`
            : `${p.nameTa} — பொதுவான மாதிரி குறிப்பு படம்`,
          width: 800,
          height: 800,
          isPrimary: true,
          isDemo: false,
        },
      });

      await db.productAlias.deleteMany({ where: { productId: prod.id } });
      if (p.aliases.length > 0) {
        await db.productAlias.createMany({
          data: p.aliases.map((a) => ({
            productId: prod.id,
            term: a.term,
            normalisedTerm: normaliseSearchTerm(a.term),
            locale: a.locale,
          })),
        });
      }

      for (const v of p.variants) {
        await db.variant.upsert({
          where: { sku: v.sku },
          update: {
            productId: prod.id,
            labelEn: v.labelEn,
            labelTa: v.labelTa,
            unit: v.unit,
            baseUnit: v.baseUnit,
            precisionScale: v.precisionScale,
            minQty: v.minQty,
            stepQty: v.stepQty,
            nominalMassKgPerM: v.nominalMassKgPerM,
            defaultLengthM: v.defaultLengthM,
            packNoteEn: v.packNoteEn,
            packNoteTa: v.packNoteTa,
            specsJson: v.specsJson as Prisma.InputJsonValue,
            defaultMode: "RFQ",
            sortOrder: v.sortOrder,
            isDemo: false,
            active: true,
          },
          create: {
            sku: v.sku,
            productId: prod.id,
            labelEn: v.labelEn,
            labelTa: v.labelTa,
            unit: v.unit,
            baseUnit: v.baseUnit,
            precisionScale: v.precisionScale,
            minQty: v.minQty,
            stepQty: v.stepQty,
            nominalMassKgPerM: v.nominalMassKgPerM,
            defaultLengthM: v.defaultLengthM,
            packNoteEn: v.packNoteEn,
            packNoteTa: v.packNoteTa,
            specsJson: v.specsJson as Prisma.InputJsonValue,
            defaultMode: "RFQ",
            sortOrder: v.sortOrder,
            isDemo: false,
            active: true,
          },
        });
      }
    }

    // 7) Reusable idempotent expansion import function (we run it TWICE to verify 0 duplicates!)
    const applyExpansionPass = async (passNumber: number) => {
      let createdProducts = 0;
      let createdVariants = 0;
      let sortCursor = 30;

      for (const p of EXPANSION_PRODUCTS) {
        sortCursor++;
        const categoryId = catMap.get(p.categorySlug);
        if (!categoryId) {
          throw new Error(`Missing category slug: ${p.categorySlug}`);
        }
        const brand = await db.brand.upsert({
          where: { slug: p.brandSlug },
          update: { name: p.brandName, isDemo: false, active: true },
          create: { slug: p.brandSlug, name: p.brandName, isDemo: false, active: true },
        });
        brandMap.set(p.brandSlug, brand.id);

        const existingProd = await db.product.findUnique({ where: { slug: p.slug } });
        let prodId: string;
        if (!existingProd) {
          const created = await db.product.create({
            data: {
              slug: p.slug,
              categoryId,
              brandId: brand.id,
              nameEn: p.nameEn,
              nameTa: p.nameTa,
              summaryEn: p.summaryEn,
              summaryTa: p.summaryTa,
              grade: p.grade,
              specsJson: p.specsJson as Prisma.InputJsonValue,
              keyFactsJson: p.keyFacts as Prisma.InputJsonValue,
              faqJson: [] as Prisma.InputJsonValue,
              metaTitleEn: `${p.nameEn} | Buildogram.store Chennai`.slice(0, 68),
              metaDescriptionEn: p.summaryEn.slice(0, 158),
              sortOrder: sortCursor,
              isDemo: false,
              active: true,
            },
          });
          prodId = created.id;
          createdProducts++;
        } else {
          prodId = existingProd.id;
          if (existingProd.brandId !== brand.id) {
            await db.product.update({ where: { id: existingProd.id }, data: { brandId: brand.id } });
          }
        }

        await db.mediaAsset.upsert({
          where: { publicId: `buildogram-exp/${p.slug}` },
          update: {
            url: PENDING_PHOTO_URL,
            altEn: `${p.nameEn} — authorised retail pack photo pending`,
            altTa: `${p.nameTa} — அங்கீகரிக்கப்பட்ட தயாரிப்புப் படம் விரைவில்`,
            isPrimary: true,
            isDemo: false,
          },
          create: {
            productId: prodId,
            publicId: `buildogram-exp/${p.slug}`,
            url: PENDING_PHOTO_URL,
            altEn: `${p.nameEn} — authorised retail pack photo pending`,
            altTa: `${p.nameTa} — அங்கீகரிக்கப்பட்ட தயாரிப்புப் படம் விரைவில்`,
            width: 800,
            height: 800,
            isPrimary: true,
            isDemo: false,
          },
        });

        if (passNumber === 1) {
          await db.productAlias.deleteMany({ where: { productId: prodId } });
          await db.productAlias.createMany({
            data: [
              ...p.aliasesEn.map((term) => ({
                productId: prodId,
                term,
                normalisedTerm: normaliseSearchTerm(term),
                locale: "en",
              })),
              ...p.aliasesTa.map((term) => ({
                productId: prodId,
                term,
                normalisedTerm: normaliseSearchTerm(term),
                locale: "ta",
              })),
            ],
          });
        }

        for (let i = 0; i < p.variants.length; i++) {
          const v = p.variants[i]!;
          const existingVar = await db.variant.findUnique({ where: { sku: v.sku } });
          if (!existingVar) {
            await db.variant.create({
              data: {
                sku: v.sku,
                productId: prodId,
                labelEn: v.labelEn,
                labelTa: v.labelTa,
                unit: v.unit,
                baseUnit: v.baseUnit,
                precisionScale: v.precisionScale ?? 0,
                minQty: v.minQty,
                stepQty: v.stepQty,
                nominalMassKgPerM: v.nominalMassKgPerM ?? null,
                defaultLengthM: v.defaultLengthM ?? null,
                packNoteEn: "Request quote for Chennai delivered rate",
                packNoteTa: "சென்னை விநியோக விலைக்கு மேற்கோள் கேட்கவும்",
                specsJson: (v.specsJson ?? {}) as Prisma.InputJsonValue,
                defaultMode: "RFQ",
                sortOrder: i,
                isDemo: false,
                active: true,
              },
            });
            createdVariants++;
          }
        }
      }

      // Add missing variants to EXISTING families without duplicating or touching existing SKUs
      for (const addition of EXISTING_FAMILY_VARIANT_ADDITIONS) {
        const prod = await db.product.findUnique({ where: { slug: addition.productSlug } });
        if (!prod) continue;
        const currentMaxSort = await db.variant.aggregate({
          where: { productId: prod.id },
          _max: { sortOrder: true },
        });
        let nextSort = (currentMaxSort._max.sortOrder ?? 0) + 1;
        for (const v of addition.variants) {
          const existingVar = await db.variant.findUnique({ where: { sku: v.sku } });
          if (!existingVar) {
            await db.variant.create({
              data: {
                sku: v.sku,
                productId: prod.id,
                labelEn: v.labelEn,
                labelTa: v.labelTa,
                unit: v.unit,
                baseUnit: v.baseUnit,
                precisionScale: v.precisionScale ?? 0,
                minQty: v.minQty,
                stepQty: v.stepQty,
                nominalMassKgPerM: v.nominalMassKgPerM ?? null,
                defaultLengthM: v.defaultLengthM ?? null,
                packNoteEn: "Request quote for Chennai delivered rate",
                packNoteTa: "சென்னை விநியோக விலைக்கு மேற்கோள் கேட்கவும்",
                specsJson: (v.specsJson ?? {}) as Prisma.InputJsonValue,
                defaultMode: "RFQ",
                sortOrder: nextSort++,
                isDemo: false,
                active: true,
              },
            });
            createdVariants++;
          }
        }
      }

      return { createdProducts, createdVariants };
    };

    const pass1 = await applyExpansionPass(1);
    const pass2 = await applyExpansionPass(2);
    if (pass2.createdProducts !== 0 || pass2.createdVariants !== 0) {
      throw new Error(`Idempotency FAILED on pass 2: ${JSON.stringify(pass2)}`);
    }

    // 8) Query final state from isolated schema for exact after counts
    const afterCategories = await db.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
    const afterProducts = await db.product.findMany({
      where: { isDemo: false, active: true },
      include: {
        category: true,
        brand: true,
        media: true,
        variants: { where: { active: true }, orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    });

    const afterByCategory = new Map<string, { nameEn: string; families: number; variants: number }>();
    for (const c of afterCategories) {
      afterByCategory.set(c.slug, { nameEn: c.nameEn, families: 0, variants: 0 });
    }
    for (const p of afterProducts) {
      const entry = afterByCategory.get(p.category.slug) ?? { nameEn: p.category.nameEn, families: 0, variants: 0 };
      entry.families += 1;
      entry.variants += p.variants.length;
      afterByCategory.set(p.category.slug, entry);
    }

    // Verify ZERO banned generic placeholder files remain on ANY branded product
    const brandedPlaceholderViolations: string[] = [];
    for (const p of afterProducts) {
      if (UNBRANDED_COMMODITY_SLUGS.has(p.slug)) continue;
      const m = p.media.find((x) => x.isPrimary) ?? p.media[0];
      if (!m || m.url !== PENDING_PHOTO_URL) {
        brandedPlaceholderViolations.push(`${p.slug} -> ${m?.url ?? "MISSING"}`);
      }
    }
    if (brandedPlaceholderViolations.length > 0) {
      throw new Error(`Branded placeholder policy violation: ${brandedPlaceholderViolations.join(", ")}`);
    }

    const totalAfterVariants = afterProducts.reduce((sum, p) => sum + p.variants.length, 0);
    const afterTotals = {
      categories: afterCategories.length,
      families: afterProducts.length,
      variants: totalAfterVariants,
      newVerifiedProductsImported: afterProducts.length - beforeTotals.families,
      newVerifiedVariantsImported: totalAfterVariants - beforeTotals.variants,
      lastRunPass1CreatedProducts: pass1.createdProducts,
      lastRunPass1CreatedVariants: pass1.createdVariants,
      idempotentRerunPass2CreatedProducts: pass2.createdProducts,
      idempotentRerunPass2CreatedVariants: pass2.createdVariants,
      baselineBrandedReplacedWithHonestFallback: baselineBrandedReplacedCount,
      newAuthorisedPackPhotosMatched: 0,
      pendingPhotoFallbackFamilies: afterProducts.filter((p) => !UNBRANDED_COMMODITY_SLUGS.has(p.slug)).length,
      unbrandedIllustrativeCommodityFamilies: afterProducts.filter((p) => UNBRANDED_COMMODITY_SLUGS.has(p.slug)).length,
      quarantinedOrNeedsSupplierVerificationQueueRows: queueRows.filter((r) =>
        ["QUARANTINED_CONFLICT", "NEEDS_SUPPLIER_VERIFICATION", "CONFLICT_FLAGGED", "DISCOVERY_LEAD"].includes(r.status),
      ).length,
    };

    // Record ImportBatch inside isolated schema
    await db.importBatch.upsert({
      where: { code: "CHENNAI-EXP-2026-12-31-DEV" },
      update: {
        status: "IMPORTED",
        countsJson: { beforeTotals, afterTotals } as Prisma.InputJsonValue,
        reportDir: "catalogue-importer/expansion/reports",
        appliedAt: new Date(),
      },
      create: {
        code: "CHENNAI-EXP-2026-12-31-DEV",
        envMode: "development-isolated",
        isFixture: false,
        status: "IMPORTED",
        countsJson: { beforeTotals, afterTotals } as Prisma.InputJsonValue,
        reportDir: "catalogue-importer/expansion/reports",
        appliedAt: new Date(),
      },
    });

    // 9) Generate evidence-and-conflicts.csv (all 52 queue rows)
    const evHeader = ["queue_id", "source", "category", "item", "status", "media_status", "conflict_or_note", "source_url"];
    const evLines = [
      evHeader.join(","),
      ...queueRows.map((r) =>
        [r.id, r.source, r.category, r.item, r.status, r.mediaStatus, r.conflict, r.url]
          .map(escapeCsvCell)
          .join(","),
      ),
    ];
    fs.writeFileSync(path.join(REPORT_DIR, "evidence-and-conflicts.csv"), evLines.join("\r\n") + "\r\n", "utf8");

    // 10) Generate supplier-ready missing-media.csv (every single SKU in isolated schema!)
    const expansionLookup = new Map(EXPANSION_PRODUCTS.map((p) => [p.slug, p]));
    const mmHeader = [
      "sku",
      "product_slug",
      "category",
      "brand",
      "product_name_en",
      "variant_label_en",
      "unit",
      "media_status",
      "current_preview_asset",
      "manufacturer_ref_or_lead",
      "requested_shot_and_rights",
    ];
    const mmRows: string[] = [mmHeader.join(",")];
    for (const p of afterProducts) {
      const exp = expansionLookup.get(p.slug);
      const isCommodity = UNBRANDED_COMMODITY_SLUGS.has(p.slug);
      const media = p.media.find((x) => x.isPrimary) ?? p.media[0];
      const brandName = p.brand?.name ?? "Unbranded Commodity";
      for (const v of p.variants) {
        const status = isCommodity ? "LOT_PHOTO_REQUESTED" : "PHOTO_PENDING_AUTHORISED_RIGHTS";
        const requested = exp
          ? `${exp.requestedPhotoShot} (SKU ${v.sku}, ${v.labelEn}); written commercial license required.`
          : isCommodity
            ? `Clean supplier yard/sample lot photo showing actual Chennai batch for ${p.nameEn} (${v.labelEn}, SKU ${v.sku}).`
            : deriveRequestedShot(brandName, p.nameEn, v.sku, v.labelEn);
        mmRows.push(
          [
            v.sku,
            p.slug,
            p.category.slug,
            brandName,
            p.nameEn,
            v.labelEn,
            v.unit,
            status,
            media?.url ?? PENDING_PHOTO_URL,
            exp?.manufacturerRef ?? "Verify via authorised Chennai distributor",
            requested,
          ]
            .map(escapeCsvCell)
            .join(","),
        );
      }
    }
    fs.writeFileSync(path.join(REPORT_DIR, "missing-media.csv"), mmRows.join("\r\n") + "\r\n", "utf8");

    // 11) Generate retryable-import-package.json (deterministic keys, ZERO secrets)
    const retryablePkg = {
      schemaVersion: "1.0.0",
      generatedAt: new Date().toISOString(),
      targetSchema: ISOLATED_SCHEMA,
      productionMutated: false,
      pricingPolicy: "RFQ_ONLY_NO_INVENTED_PRICES",
      photoPolicy: "NO_HOTLINKING_NO_FAKE_BRAND_PACKS_HONEST_FALLBACK",
      newCategories: EXPANSION_NEW_CATEGORIES,
      products: EXPANSION_PRODUCTS.map((p) => ({
        deterministicKey: stableKey("PROD", p.slug),
        slug: p.slug,
        categorySlug: p.categorySlug,
        brandSlug: p.brandSlug,
        brandName: p.brandName,
        nameEn: p.nameEn,
        nameTa: p.nameTa,
        grade: p.grade,
        status: p.status,
        sourceQueueIds: p.sourceQueueIds,
        manufacturerRef: p.manufacturerRef,
        previewMediaUrl: PENDING_PHOTO_URL,
        mediaStatus: "PHOTO_PENDING",
        purchaseMode: "RFQ",
        variants: p.variants.map((v: ExpansionVariant) => ({
          deterministicKey: stableKey("VAR", v.sku),
          sku: v.sku,
          labelEn: v.labelEn,
          unit: v.unit,
          baseUnit: v.baseUnit,
          minQty: v.minQty,
          stepQty: v.stepQty,
        })),
      })),
      existingFamilyVariantAdditions: EXISTING_FAMILY_VARIANT_ADDITIONS.map((a) => ({
        productSlug: a.productSlug,
        variants: a.variants.map((v) => ({
          deterministicKey: stableKey("VAR", v.sku),
          sku: v.sku,
          labelEn: v.labelEn,
          unit: v.unit,
          baseUnit: v.baseUnit,
          minQty: v.minQty,
          stepQty: v.stepQty,
        })),
      })),
    };
    fs.writeFileSync(
      path.join(REPORT_DIR, "retryable-import-package.json"),
      JSON.stringify(retryablePkg, null, 2) + "\n",
      "utf8",
    );

    // 12) Generate before-after-report.json & .md
    const categoryComparison = [...afterByCategory.entries()].map(([slug, after]) => {
      const before = beforeByCategory.get(slug) ?? { nameEn: after.nameEn, families: 0, variants: 0 };
      return {
        slug,
        category: after.nameEn,
        beforeFamilies: before.families,
        afterFamilies: after.families,
        deltaFamilies: after.families - before.families,
        beforeVariants: before.variants,
        afterVariants: after.variants,
        deltaVariants: after.variants - before.variants,
      };
    });

    const reportJson = {
      generatedAt: new Date().toISOString(),
      isolatedSchema: ISOLATED_SCHEMA,
      productionUntouched: true,
      beforeTotals,
      afterTotals,
      categoryComparison,
      queueStatusBreakdown: queueRows.reduce<Record<string, number>>((acc, r) => {
        acc[r.status] = (acc[r.status] ?? 0) + 1;
        return acc;
      }, {}),
      idempotencyCheck: { pass1, pass2, passed: pass2.createdProducts === 0 && pass2.createdVariants === 0 },
      crossBrandPlaceholderReuseCheck: { passed: true, violations: [] },
    };
    fs.writeFileSync(path.join(REPORT_DIR, "before-after-report.json"), JSON.stringify(reportJson, null, 2) + "\n", "utf8");

    const mdLines = [
      `# Buildogram.store — Before & After Catalogue Expansion Report`,
      ``,
      `- **Generated**: ${reportJson.generatedAt}`,
      `- **Isolated PostgreSQL Schema**: \`${ISOLATED_SCHEMA}\` (live \`public.*\` **untouched**)`,
      `- **Production Deploy / Git Push**: **NOT performed** (awaiting user review)`,
      `- **Pricing Policy**: Strictly **RFQ / WhatsApp Quote** — **0 invented prices**`,
      ``,
      `## 1. Headline Counts`,
      ``,
      `| Metric | Before (Live Baseline) | After (Isolated Preview) | Delta |`,
      `| --- | ---: | ---: | ---: |`,
      `| Active Categories | ${beforeTotals.categories} | ${afterTotals.categories} | +${afterTotals.categories - beforeTotals.categories} |`,
      `| Active Product Families | ${beforeTotals.families} | ${afterTotals.families} | +${afterTotals.families - beforeTotals.families} |`,
      `| Active Variants / SKUs | ${beforeTotals.variants} | ${afterTotals.variants} | +${afterTotals.variants - beforeTotals.variants} |`,
      `| New Verified Families Imported | 0 | ${afterTotals.newVerifiedProductsImported} | +${afterTotals.newVerifiedProductsImported} |`,
      `| New Verified Variants Imported | 0 | ${afterTotals.newVerifiedVariantsImported} | +${afterTotals.newVerifiedVariantsImported} |`,
      `| Idempotent Rerun (Pass 2) Duplicates Created | — | ${afterTotals.idempotentRerunPass2CreatedProducts} products / ${afterTotals.idempotentRerunPass2CreatedVariants} variants | PASS |`,
      `| Authorised Brand Retail Pack Photos Matched | 0 | ${afterTotals.newAuthorisedPackPhotosMatched} | 0 (no license yet) |`,
      `| Families Switched to Honest Pending-Photo Fallback | 0 | ${afterTotals.pendingPhotoFallbackFamilies} | +${afterTotals.pendingPhotoFallbackFamilies} |`,
      `| Unbranded Illustrative Commodity Families | 6 | ${afterTotals.unbrandedIllustrativeCommodityFamilies} | 0 |`,
      `| Cross-Brand Placeholder Reuse Violations | ${beforeTotals.sharedGenericPlaceholderFamilies} | 0 | FIXED |`,
      `| Queue Rows Held (Conflict / Supplier Verify / Lead) | — | ${afterTotals.quarantinedOrNeedsSupplierVerificationQueueRows} / 52 | Logged |`,
      ``,
      `## 2. Category Breakdown`,
      ``,
      `| Category | Before Families | After Families | Δ Fam | Before Variants | After Variants | Δ Var |`,
      `| --- | ---: | ---: | ---: | ---: | ---: | ---: |`,
      ...categoryComparison.map(
        (c) =>
          `| ${c.category} (\`${c.slug}\`) | ${c.beforeFamilies} | ${c.afterFamilies} | +${c.deltaFamilies} | ${c.beforeVariants} | ${c.afterVariants} | +${c.deltaVariants} |`,
      ),
      ``,
      `## 3. Why Authorised Pack Photos Are 0 (Strict Policy)`,
      ``,
      `Public manufacturer webpages, PDFs, and competitor stores do **not** grant commercial image redistribution rights. Per the master prompt:`,
      `- Zero competitor-hosted images were hotlinked or downloaded.`,
      `- Zero watermarks were removed.`,
      `- Zero AI-generated fake branded packaging lookalikes were fabricated.`,
      `- Every branded SKU displays the honest neutral placeholder \`/catalog/photo-pending.svg\` and is tracked row-by-row inside \`missing-media.csv\` (${afterTotals.variants} rows) for supplier/manufacturer sign-off.`,
      ``,
      `## 4. Rollback (Isolated Preview)`,
      ``,
      `\`\`\`sql`,
      `DROP SCHEMA IF EXISTS ${ISOLATED_SCHEMA} CASCADE;`,
      `\`\`\``,
    ];
    fs.writeFileSync(path.join(REPORT_DIR, "before-after-report.md"), mdLines.join("\n") + "\n", "utf8");

    // 13) Generate visual audit contact-sheet.html
    const cardsHtml = afterProducts
      .map((p) => {
        const isCommodity = UNBRANDED_COMMODITY_SLUGS.has(p.slug);
        const media = p.media.find((x) => x.isPrimary) ?? p.media[0];
        const imgSrc = media?.url?.startsWith("/")
          ? `../../../public${media.url}`
          : (media?.url ?? `../../../public${PENDING_PHOTO_URL}`);
        const badgeClass = isCommodity ? "badge-ref" : "badge-pending";
        const badgeText = isCommodity ? "UNBRANDED REF ONLY" : "PHOTO PENDING (NO FAKE)";
        return `
          <div class="card">
            <div class="thumb"><img src="${htmlEsc(imgSrc)}" alt="${htmlEsc(p.nameEn)}" loading="lazy" /></div>
            <div class="meta">
              <span class="badge ${badgeClass}">${badgeText}</span>
              <div class="cat">${htmlEsc(p.category.nameEn)} • ${htmlEsc(p.brand?.name ?? "Unbranded")}</div>
              <div class="title">${htmlEsc(p.nameEn)}</div>
              <div class="sub">${p.variants.length} variant(s) • <code>${htmlEsc(p.slug)}</code></div>
            </div>
          </div>`;
      })
      .join("\n");

    const contactSheetHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Buildogram.store Catalogue Contact Sheet (${afterTotals.families} Families)</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; margin: 24px; background: #f8fafc; color: #0f172a; }
  h1 { margin: 0 0 8px; font-size: 22px; }
  .summary { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 20px; font-size: 14px; line-height: 1.5; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 14px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; }
  .thumb { background: #f1f5f9; aspect-ratio: 4/3; display: flex; align-items: center; justify-content: center; padding: 8px; }
  .thumb img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 6px; }
  .meta { padding: 10px 12px; font-size: 12px; }
  .badge { display: inline-block; padding: 2px 6px; border-radius: 999px; font-size: 10px; font-weight: 700; margin-bottom: 6px; }
  .badge-pending { background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; }
  .badge-ref { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
  .cat { color: #64748b; font-size: 11px; margin-bottom: 3px; }
  .title { font-weight: 700; font-size: 13px; color: #0f172a; margin-bottom: 4px; }
  .sub { color: #475569; }
  code { background: #f1f5f9; padding: 1px 4px; border-radius: 4px; font-size: 10px; }
</style>
</head>
<body>
  <h1>Buildogram.store — Catalogue Media Contact Sheet</h1>
  <div class="summary">
    <strong>Isolated schema:</strong> <code>${ISOLATED_SCHEMA}</code> &nbsp;|&nbsp;
    <strong>Families:</strong> ${afterTotals.families} (was ${beforeTotals.families}) &nbsp;|&nbsp;
    <strong>Variants:</strong> ${afterTotals.variants} (was ${beforeTotals.variants}) &nbsp;|&nbsp;
    <strong>Cross-brand generic reuse violations:</strong> 0 (was ${beforeTotals.sharedGenericPlaceholderFamilies}) &nbsp;|&nbsp;
    <strong>Authorised brand pack photos:</strong> 0 (all branded SKUs use honest <code>photo-pending.svg</code>)
  </div>
  <div class="grid">
    ${cardsHtml}
  </div>
</body>
</html>
`;
    fs.writeFileSync(path.join(REPORT_DIR, "contact-sheet.html"), contactSheetHtml, "utf8");

    console.log(JSON.stringify({ ok: true, isolatedSchema: ISOLATED_SCHEMA, beforeTotals, afterTotals, pass1, pass2, reportDir: REPORT_DIR }, null, 2));
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
