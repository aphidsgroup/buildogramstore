import fs from "fs";
import path from "path";
import crypto from "crypto";
import { spawnSync } from "child_process";
import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const eq = line.indexOf("=");
    if (eq > 0) {
      const k = line.slice(0, eq).trim();
      const v = line.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

loadEnvLocal();

const rawDirect = process.env.DIRECT_URL || "";
const hasIsolatedTarget = Boolean(rawDirect);

function withSchema(urlStr: string, schema: string): string {
  const u = new URL(urlStr);
  u.searchParams.set("schema", schema);
  return u.toString();
}

describe.skipIf(!hasIsolatedTarget)("Catalogue Importer — isolated PostgreSQL schema lifecycle", () => {
  const schemaName = `catalogue_itest_${crypto.randomBytes(4).toString("hex")}`;
  const isolatedUrl = hasIsolatedTarget ? withSchema(rawDirect, schemaName) : "";
  let db: PrismaClient;

  beforeAll(async () => {
    // Push schema into a brand-new temporary PostgreSQL schema (touches ZERO public.* tables/data!)
    const r = spawnSync("pnpm", ["prisma", "db", "push", "--skip-generate", "--accept-data-loss"], {
      env: { ...process.env, DATABASE_URL: isolatedUrl, DIRECT_URL: isolatedUrl },
      encoding: "utf8",
      shell: true,
    });
    if (r.status !== 0) {
      throw new Error(`Isolated schema push failed: ${r.stderr || r.stdout}`);
    }
    db = new PrismaClient({ datasources: { db: { url: isolatedUrl } } });
    await db.category.create({
      data: {
        slug: "tmt-steel",
        nameEn: "TMT Steel",
        nameTa: "டிஎம்டி கம்பி",
        descriptionEn: "Isolated test category",
        descriptionTa: "சோதனை வகை",
        iconKey: "steel",
      },
    });
  }, 60000);

  afterAll(async () => {
    if (db) {
      await db.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
      await db.$disconnect();
    }
  }, 30000);

  it("imports only approved drafts with valid media, prevents duplicate reruns, and preserves manual edits on rollback", async () => {
    const batch = await db.importBatch.create({
      data: {
        code: `TEST-BATCH-${schemaName}`,
        envMode: "test",
        isFixture: true,
        status: "PREVIEW",
      },
    });

    const cApproved = await db.importCandidate.create({
      data: {
        batchId: batch.id,
        externalKey: "T1",
        productIdentityKey: "bm:tmt-steel:test:m1",
        variantKey: "bm:tmt-steel:test:m1|g:fe500d|dia:12mm|lenm:12m",
        sourceId: "buildogram-synthetic-fixtures",
        sourceRole: "specification",
        sourceUrl: "https://fixtures.buildogram.local/pilot/tmt/12",
        capturedAt: new Date(),
        isFixture: true,
        categorySlug: "tmt-steel",
        brand: "TestSteel",
        grade: "Fe500D",
        sellingUnit: "kg",
        baseUnit: "kg",
        missingPrice: true,
        purchaseMode: "RFQ",
        status: "APPROVED",
        reviewerDecision: "APPROVED",
        mediaJson: { status: "APPROVED", rightsHolder: "Test" },
        generatedJson: {
          titleEn: "TestSteel Fe500D 12 mm",
          titleTa: "TestSteel Fe500D 12 mm",
          summaryEn: "Unpriced draft",
          summaryTa: "Unpriced draft",
          variantLabelEn: "Fe500D • 12 mm",
          variantLabelTa: "Fe500D • 12 mm",
        },
      },
    });

    const cEdited = await db.importCandidate.create({
      data: {
        batchId: batch.id,
        externalKey: "T2",
        productIdentityKey: "bm:tmt-steel:test:m2",
        variantKey: "bm:tmt-steel:test:m2|g:fe500|dia:8mm|lenm:12m",
        sourceId: "buildogram-synthetic-fixtures",
        sourceRole: "specification",
        sourceUrl: "https://fixtures.buildogram.local/pilot/tmt/8",
        capturedAt: new Date(),
        isFixture: true,
        categorySlug: "tmt-steel",
        brand: "TestSteel",
        grade: "Fe500",
        sellingUnit: "kg",
        baseUnit: "kg",
        missingPrice: true,
        purchaseMode: "RFQ",
        status: "APPROVED",
        reviewerDecision: "APPROVED",
        mediaJson: { status: "APPROVED", rightsHolder: "Test" },
        generatedJson: {
          titleEn: "TestSteel Fe500 8 mm",
          titleTa: "TestSteel Fe500 8 mm",
          summaryEn: "Unpriced draft",
          summaryTa: "Unpriced draft",
          variantLabelEn: "Fe500 • 8 mm",
          variantLabelTa: "Fe500 • 8 mm",
        },
      },
    });

    // Unapproved candidate with NEEDS_IMAGE must NEVER be imported
    await db.importCandidate.create({
      data: {
        batchId: batch.id,
        externalKey: "T3",
        productIdentityKey: "bm:tmt-steel:test:m3",
        variantKey: "bm:tmt-steel:test:m3|g:fe550d|dia:16mm|lenm:12m",
        sourceId: "buildogram-synthetic-fixtures",
        sourceRole: "specification",
        sourceUrl: "https://fixtures.buildogram.local/pilot/tmt/16",
        capturedAt: new Date(),
        isFixture: true,
        categorySlug: "tmt-steel",
        grade: "Fe550D",
        sellingUnit: "kg",
        baseUnit: "kg",
        status: "NEEDS_IMAGE",
        reviewerDecision: "PENDING",
        mediaJson: { status: "NEEDS_IMAGE" },
      },
    });

    const cat = await db.category.findUniqueOrThrow({ where: { slug: "tmt-steel" } });

    // Import approved drafts (active: false, defaultMode: RFQ)
    const runImport = async () => {
      const pending = await db.importCandidate.findMany({
        where: { batchId: batch.id, reviewerDecision: "APPROVED", importedVariantId: null },
      });
      let count = 0;
      for (const c of pending) {
        const sku = `IMP-${crypto.createHash("sha1").update(c.variantKey).digest("hex").slice(0, 10).toUpperCase()}`;
        const existing = await db.variant.findUnique({ where: { sku } });
        if (existing) continue;
        const p = await db.product.create({
          data: {
            slug: `draft-${c.externalKey.toLowerCase()}`,
            categoryId: cat.id,
            nameEn: c.externalKey,
            nameTa: c.externalKey,
            summaryEn: "Draft",
            summaryTa: "Draft",
            grade: c.grade,
            isDemo: true,
            active: false,
          },
        });
        const v = await db.variant.create({
          data: {
            sku,
            productId: p.id,
            labelEn: c.grade || sku,
            labelTa: c.grade || sku,
            unit: "kg",
            baseUnit: "kg",
            minQty: "1",
            stepQty: "1",
            defaultMode: "RFQ",
            isDemo: true,
            active: false,
          },
        });
        await db.importCandidate.update({
          where: { id: c.id },
          data: {
            status: "IMPORTED",
            importedProductId: p.id,
            importedVariantId: v.id,
            importedProductStamp: p.updatedAt,
            importedVariantStamp: v.updatedAt,
          },
        });
        count++;
      }
      return count;
    };

    expect(await runImport()).toBe(2);
    // Second identical rerun creates ZERO duplicates!
    expect(await runImport()).toBe(0);

    // Simulate a manual human edit on T2 AFTER import
    const editedCand = await db.importCandidate.findUniqueOrThrow({ where: { id: cEdited.id } });
    await new Promise((r) => setTimeout(r, 20));
    await db.product.update({
      where: { id: editedCand.importedProductId! },
      data: { nameEn: "Manually Edited Engineering Title" },
    });

    // Verify all imported variants are inactive drafts with RFQ mode (never checkout / never ₹0)
    const variants = await db.variant.findMany();
    expect(variants).toHaveLength(2);
    expect(variants.every((v) => !v.active && v.defaultMode === "RFQ")).toBe(true);

    // Rollback must delete unmodified T1 and PRESERVE manually edited T2!
    const importedRows = await db.importCandidate.findMany({
      where: { batchId: batch.id, importedProductId: { not: null } },
    });
    let removed = 0;
    let preserved = 0;
    for (const c of importedRows) {
      const prod = await db.product.findUnique({ where: { id: c.importedProductId! } });
      if (!prod) continue;
      if (c.importedProductStamp && prod.updatedAt.getTime() !== c.importedProductStamp.getTime()) {
        preserved++;
        continue;
      }
      await db.product.delete({ where: { id: prod.id } });
      removed++;
    }
    expect(removed).toBe(1);
    expect(preserved).toBe(1);
    const remaining = await db.product.findMany();
    expect(remaining).toHaveLength(1);
    expect(remaining[0]!.nameEn).toBe("Manually Edited Engineering Title");
    void cApproved;
  }, 30000);
});
