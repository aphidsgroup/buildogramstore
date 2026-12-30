import fs from "fs";
import path from "path";
import { PrismaClient, type Prisma } from "@prisma/client";
import {
  EXPANSION_NEW_CATEGORIES,
  EXPANSION_PRODUCTS,
  EXISTING_FAMILY_VARIANT_ADDITIONS,
} from "./verified-catalog-expansion";
import { normaliseSearchTerm } from "../../src/modules/catalog/domain/search";

const PENDING_PHOTO_URL = "/catalog/photo-pending.svg";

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

async function main() {
  loadEnvLocal();
  const dbUrl = process.env.DIRECT_URL || process.env.DATABASE_URL || "";
  if (!dbUrl) {
    throw new Error("DIRECT_URL or DATABASE_URL is required.");
  }

  const db = new PrismaClient({ datasources: { db: { url: dbUrl } } });
  try {
    // 1) Snapshot before counts in public.*
    const beforeCats = await db.category.count({ where: { active: true } });
    const beforeProducts = await db.product.count({ where: { isDemo: false, active: true } });
    const beforeVariants = await db.variant.count({ where: { isDemo: false, active: true } });
    console.log(JSON.stringify({ phase: "BEFORE_PUBLIC", categories: beforeCats, families: beforeProducts, variants: beforeVariants }));

    // 2) Ensure 2 new expansion categories exist
    const allCats = await db.category.findMany({ where: { active: true } });
    const catMap = new Map(allCats.map((c) => [c.slug, c.id]));
    for (const c of EXPANSION_NEW_CATEGORIES) {
      const rec = await db.category.upsert({
        where: { slug: c.slug },
        update: { ...c, active: true },
        create: { ...c, active: true },
      });
      catMap.set(c.slug, rec.id);
    }

    // 3) Replace generic/cross-brand placeholders on existing branded baseline products with honest /catalog/photo-pending.svg
    const existingActiveProducts = await db.product.findMany({
      where: { isDemo: false, active: true },
      include: { media: true },
    });
    let replacedBaselineImages = 0;
    for (const p of existingActiveProducts) {
      if (UNBRANDED_COMMODITY_SLUGS.has(p.slug)) continue;
      const primary = p.media.find((m) => m.isPrimary) ?? p.media[0];
      if (primary && primary.url === PENDING_PHOTO_URL) continue;
      if (primary) {
        await db.mediaAsset.update({
          where: { id: primary.id },
          data: {
            url: PENDING_PHOTO_URL,
            altEn: `${p.nameEn} — authorised retail pack photo pending`,
            altTa: `${p.nameTa} — அங்கீகரிக்கப்பட்ட தயாரிப்புப் படம் விரைவில்`,
          },
        });
      } else {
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
            productId: p.id,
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
      }
      replacedBaselineImages++;
    }

    // Ensure baseline "ramco" brand name stays "Ramco" (never overwritten by Hard Worker)
    await db.brand.updateMany({ where: { slug: "ramco" }, data: { name: "Ramco" } });

    // 4) Idempotent promotion pass (run twice to verify 0 duplicates on pass 2)
    const runPass = async (passNo: number) => {
      let createdProducts = 0;
      let createdVariants = 0;
      let sortCursor = 30;

      for (const p of EXPANSION_PRODUCTS) {
        sortCursor++;
        const categoryId = catMap.get(p.categorySlug);
        if (!categoryId) throw new Error(`Missing category: ${p.categorySlug}`);

        const brand = await db.brand.upsert({
          where: { slug: p.brandSlug },
          update: { name: p.brandName, isDemo: false, active: true },
          create: { slug: p.brandSlug, name: p.brandName, isDemo: false, active: true },
        });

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
          if (existingProd.brandId !== brand.id || !existingProd.active) {
            await db.product.update({
              where: { id: existingProd.id },
              data: { brandId: brand.id, active: true, isDemo: false },
            });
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

        if (passNo === 1) {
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

      for (const addition of EXISTING_FAMILY_VARIANT_ADDITIONS) {
        const prod = await db.product.findUnique({ where: { slug: addition.productSlug } });
        if (!prod) continue;
        const maxSort = await db.variant.aggregate({
          where: { productId: prod.id },
          _max: { sortOrder: true },
        });
        let nextSort = (maxSort._max.sortOrder ?? 0) + 1;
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

    const pass1 = await runPass(1);
    const pass2 = await runPass(2);
    if (pass2.createdProducts !== 0 || pass2.createdVariants !== 0) {
      throw new Error(`Idempotency failed on pass 2: ${JSON.stringify(pass2)}`);
    }

    // 5) Final public.* snapshot + record ImportBatch
    const afterCats = await db.category.count({ where: { active: true } });
    const afterProducts = await db.product.count({ where: { isDemo: false, active: true } });
    const afterVariants = await db.variant.count({ where: { isDemo: false, active: true } });

    await db.importBatch.upsert({
      where: { code: "CHENNAI-EXP-2026-12-31-STAGING" },
      update: {
        status: "IMPORTED",
        countsJson: {
          before: { categories: beforeCats, families: beforeProducts, variants: beforeVariants },
          after: { categories: afterCats, families: afterProducts, variants: afterVariants },
          replacedBaselineImages,
          pass1,
          pass2,
        } as Prisma.InputJsonValue,
        reportDir: "catalogue-importer/expansion/reports",
        appliedAt: new Date(),
      },
      create: {
        code: "CHENNAI-EXP-2026-12-31-STAGING",
        envMode: "staging",
        isFixture: false,
        status: "IMPORTED",
        countsJson: {
          before: { categories: beforeCats, families: beforeProducts, variants: beforeVariants },
          after: { categories: afterCats, families: afterProducts, variants: afterVariants },
          replacedBaselineImages,
          pass1,
          pass2,
        } as Prisma.InputJsonValue,
        reportDir: "catalogue-importer/expansion/reports",
        appliedAt: new Date(),
      },
    });

    console.log(
      JSON.stringify(
        {
          ok: true,
          target: "public",
          before: { categories: beforeCats, families: beforeProducts, variants: beforeVariants },
          after: { categories: afterCats, families: afterProducts, variants: afterVariants },
          replacedBaselineImages,
          pass1,
          pass2,
        },
        null,
        2,
      ),
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
