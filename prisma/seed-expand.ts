import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient, PurchaseMode, TaxBasis, StockStatus } from "@prisma/client";
import { normaliseSearchTerm } from "../src/modules/catalog/domain/search";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq > 0 && !process.env[line.slice(0, eq).trim()]) {
      process.env[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
    }
  }
}

loadEnvLocal();
if (process.env.APP_ENV === "production" || process.env.ENABLE_DEMO_DATA !== "true") {
  console.error("REFUSED: seed-expand requires non-production env with ENABLE_DEMO_DATA=true.");
  process.exit(1);
}

const prisma = new PrismaClient();

/**
 * Adds comprehensive IS-standard Chennai construction material specs (original copy, RFQ quote-only, NO competitor prices/assets!).
 */
async function main() {
  const seller = await prisma.seller.findFirstOrThrow({ where: { code: "DEMO-SELLER-CHN" } });
  const zones = await prisma.zone.findMany({ where: { active: true } });
  const cats = new Map((await prisma.category.findMany()).map((c) => [c.slug, c.id]));
  const validUntil = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  const extraVariants = [
    // More TMT diameters (Fe500D)
    { productSlug: "sample-tmt-fe500d-steel", sku: "DEMO-S10", labelEn: "Fe500D • 10 mm", labelTa: "Fe500D • 10 மிமீ", unit: "kg", minQty: "300", stepQty: "1", nominalMassKgPerM: "0.617", specs: { Standard: "IS 1786", Grade: "Fe500D", Diameter: "10 mm", "Nominal kg/m": "0.617" } },
    { productSlug: "sample-tmt-fe500d-steel", sku: "DEMO-S20", labelEn: "Fe500D • 20 mm", labelTa: "Fe500D • 20 மிமீ", unit: "kg", minQty: "500", stepQty: "1", nominalMassKgPerM: "2.469", specs: { Standard: "IS 1786", Grade: "Fe500D", Diameter: "20 mm", "Nominal kg/m": "2.469" } },
    { productSlug: "sample-tmt-fe500d-steel", sku: "DEMO-S25", labelEn: "Fe500D • 25 mm", labelTa: "Fe500D • 25 மிமீ", unit: "kg", minQty: "1000", stepQty: "1", nominalMassKgPerM: "3.858", specs: { Standard: "IS 1786", Grade: "Fe500D", Diameter: "25 mm", "Nominal kg/m": "3.858" } },
    // 12 mm Jalli aggregate
    { productSlug: "sample-jalli-aggregates", sku: "DEMO-A12", labelEn: "12 mm Jalli (CFT)", labelTa: "12 மிமீ ஜல்லி (CFT)", unit: "CFT", minQty: "100", stepQty: "50", specs: { Size: "12 mm", Usage: "PCC screeding & thin RCC sections" } },
    // AAC Block thicker sizes
    { productSlug: "sample-aac-block", sku: "DEMO-B150", labelEn: "600 × 200 × 150 mm", labelTa: "600 × 200 × 150 மிமீ", unit: "piece", minQty: "50", stepQty: "10", specs: { Dimensions: "600 × 200 × 150 mm", Wall: "6 inch wall" } },
    { productSlug: "sample-aac-block", sku: "DEMO-B200", labelEn: "600 × 200 × 200 mm", labelTa: "600 × 200 × 200 மிமீ", unit: "piece", minQty: "50", stepQty: "10", specs: { Dimensions: "600 × 200 × 200 mm", Wall: "8/9 inch external wall" } },
    // RMC M25 & M30
    { productSlug: "sample-rmc-m20", sku: "DEMO-R25", labelEn: "M25 Grade (m³)", labelTa: "M25 தரம் (m³)", unit: "m3", minQty: "3", stepQty: "0.5", specs: { Grade: "M25", Standard: "IS 456", Step: "0.5 m³" } },
    { productSlug: "sample-rmc-m20", sku: "DEMO-R30", labelEn: "M30 Grade (m³)", labelTa: "M30 தரம் (m³)", unit: "m3", minQty: "3", stepQty: "0.5", specs: { Grade: "M30", Standard: "IS 456", Step: "0.5 m³" } },
    // OPC 43 cement variant
    { productSlug: "sample-ppc-cement-50kg", sku: "DEMO-C43", labelEn: "OPC 43 • 50 kg Bag", labelTa: "OPC 43 • 50 கிலோ மூட்டை", unit: "bag", minQty: "20", stepQty: "5", specs: { Standard: "IS 269", Grade: "OPC 43", Weight: "50 kg / bag" } },
  ];

  for (const ev of extraVariants) {
    const product = await prisma.product.findUnique({ where: { slug: ev.productSlug } });
    if (!product) continue;

    const variant = await prisma.variant.upsert({
      where: { sku: ev.sku },
      update: { labelEn: ev.labelEn, labelTa: ev.labelTa, minQty: ev.minQty, stepQty: ev.stepQty, specsJson: ev.specs, active: true },
      create: {
        sku: ev.sku,
        productId: product.id,
        labelEn: ev.labelEn,
        labelTa: ev.labelTa,
        unit: ev.unit,
        baseUnit: ev.unit,
        precisionScale: ev.unit === "m3" ? 1 : 0,
        minQty: ev.minQty,
        stepQty: ev.stepQty,
        nominalMassKgPerM: ev.nominalMassKgPerM ?? null,
        defaultLengthM: ev.nominalMassKgPerM ? "12" : null,
        defaultMode: PurchaseMode.RFQ,
        specsJson: ev.specs,
        sortOrder: 10,
        isDemo: true,
        active: true,
      },
    });

    for (const z of zones) {
      await prisma.offerRevision.upsert({
        where: { variantId_zoneId_version: { variantId: variant.id, zoneId: z.id, version: 1 } },
        update: { validUntil },
        create: {
          variantId: variant.id,
          zoneId: z.id,
          sellerId: seller.id,
          version: 1,
          mode: PurchaseMode.RFQ,
          unitPricePaise: null,
          taxBasis: TaxBasis.UNKNOWN,
          taxPercent: null,
          freightPaise: null,
          minQty: ev.minQty,
          stepQty: ev.stepQty,
          validUntil,
          active: true,
          isDemo: true,
        },
      });
      await prisma.stockItem.upsert({
        where: { variantId_zoneId: { variantId: variant.id, zoneId: z.id } },
        update: {},
        create: { variantId: variant.id, zoneId: z.id, availableQty: "0", reservedQty: "0", status: StockStatus.ON_REQUEST },
      });
    }
  }

  // New IS-spec product families: Fe550D steel & Fly-Ash Brick
  const extraProducts = [
    {
      slug: "sample-tmt-fe550d-steel",
      categorySlug: "tmt-steel",
      nameEn: "Sample TMT Steel Bar Fe550D",
      nameTa: "மாதிரி TMT இரும்புக் கம்பி Fe550D",
      summaryEn: "Higher-strength Fe550D reinforcement bars per IS 1786 (distinct from Fe500D). Quoted by measured weight.",
      summaryTa: "IS 1786 Fe550D அதிக வலிமை கொண்ட இரும்புக் கம்பி (Fe500D-லிருந்து தனிப்பட்டது).",
      grade: "Fe550D",
      imageUrl: "/catalog/steel.svg",
      aliases: ["fe550d", "12mm fe550d", "16mm fe550d", "கம்பி fe550d"],
      sku: "DEMO-S550-12",
      labelEn: "Fe550D • 12 mm",
      labelTa: "Fe550D • 12 மிமீ",
      unit: "kg",
      minQty: "500",
      stepQty: "1",
      specs: { Standard: "IS 1786", Grade: "Fe550D", Diameter: "12 mm", "Nominal kg/m": "0.888" },
    },
    {
      slug: "sample-fly-ash-brick",
      categorySlug: "bricks",
      nameEn: "Sample Fly-Ash Brick",
      nameTa: "மாதிரி பிளைஆஷ் செங்கல்",
      summaryEn: "Machine-pressed uniform fly-ash masonry bricks per IS 12894. Quoted per site load.",
      summaryTa: "IS 12894 இயந்திர அழுத்த பிளைஆஷ் செங்கல். லோடு அடிப்படையில் மேற்கோள்.",
      grade: "IS 12894",
      imageUrl: "/catalog/bricks.svg",
      aliases: ["fly ash brick", "flyash", "பிளைஆஷ் செங்கல்", "cement brick"],
      sku: "DEMO-FA01",
      labelEn: "Standard Fly-Ash (per piece)",
      labelTa: "நிலையான பிளைஆஷ் (ஒரு கல்)",
      unit: "piece",
      minQty: "500",
      stepQty: "100",
      specs: { Standard: "IS 12894", Type: "Fly-Ash Brick", Minimum: "500 pieces" },
    },
  ];

  for (const ep of extraProducts) {
    const categoryId = cats.get(ep.categorySlug);
    if (!categoryId) continue;
    const prod = await prisma.product.upsert({
      where: { slug: ep.slug },
      update: { nameEn: ep.nameEn, nameTa: ep.nameTa, grade: ep.grade, isDemo: true, active: true },
      create: {
        slug: ep.slug,
        categoryId,
        nameEn: ep.nameEn,
        nameTa: ep.nameTa,
        summaryEn: ep.summaryEn,
        summaryTa: ep.summaryTa,
        grade: ep.grade,
        sortOrder: 20,
        isDemo: true,
        active: true,
      },
    });
    await prisma.mediaAsset.upsert({
      where: { publicId: `demo-img-${ep.slug}` },
      update: { url: ep.imageUrl, isPrimary: true },
      create: {
        productId: prod.id,
        publicId: `demo-img-${ep.slug}`,
        url: ep.imageUrl,
        altEn: `${ep.nameEn} (illustrative demo icon)`,
        altTa: `${ep.nameTa} (மாதிரி படம்)`,
        isPrimary: true,
        isDemo: true,
      },
    });
    await prisma.productAlias.deleteMany({ where: { productId: prod.id } });
    await prisma.productAlias.createMany({
      data: ep.aliases.map((t) => ({ productId: prod.id, term: t, normalisedTerm: normaliseSearchTerm(t), locale: /[\u0B80-\u0BFF]/.test(t) ? "ta" : "en" })),
    });
    const variant = await prisma.variant.upsert({
      where: { sku: ep.sku },
      update: { active: true },
      create: {
        sku: ep.sku,
        productId: prod.id,
        labelEn: ep.labelEn,
        labelTa: ep.labelTa,
        unit: ep.unit,
        baseUnit: ep.unit,
        minQty: ep.minQty,
        stepQty: ep.stepQty,
        defaultMode: PurchaseMode.RFQ,
        specsJson: ep.specs,
        isDemo: true,
        active: true,
      },
    });
    for (const z of zones) {
      await prisma.offerRevision.upsert({
        where: { variantId_zoneId_version: { variantId: variant.id, zoneId: z.id, version: 1 } },
        update: { validUntil },
        create: {
          variantId: variant.id,
          zoneId: z.id,
          sellerId: seller.id,
          version: 1,
          mode: PurchaseMode.RFQ,
          unitPricePaise: null,
          taxBasis: TaxBasis.UNKNOWN,
          taxPercent: null,
          freightPaise: null,
          minQty: ep.minQty,
          stepQty: ep.stepQty,
          validUntil,
          active: true,
          isDemo: true,
        },
      });
      await prisma.stockItem.upsert({
        where: { variantId_zoneId: { variantId: variant.id, zoneId: z.id } },
        update: {},
        create: { variantId: variant.id, zoneId: z.id, availableQty: "0", reservedQty: "0", status: StockStatus.ON_REQUEST },
      });
    }
  }

  const totalVariants = await prisma.variant.count();
  const totalProducts = await prisma.product.count();
  console.log(`Catalog expanded safely: ${totalProducts} products, ${totalVariants} variants (original IS-spec demo data, zero competitor assets).`);
}

main()
  .catch((e) => {
    console.error("seed-expand failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
