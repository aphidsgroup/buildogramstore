# Current handoff

**Date** • 2026-12-31  
**Phase** • Chennai Catalogue Expansion Promoted to Live Staging (`https://www.buildogram.store`)  
**State** • Promoted into staging Neon `public.*` (`14` categories, `53` real families, `132` variants, `0` invented prices, `16` cross-brand generic placeholders replaced with honest `/catalog/photo-pending.svg`). Code pushed to `main` to deploy on Vercel (`APP_ENV=staging`, `ENABLE_DEMO_DATA=false`). Isolated preview schema `catalogue_exp_dev` retained for reference (drop anytime via `DROP SCHEMA IF EXISTS catalogue_exp_dev CASCADE;`).

## Chennai Catalogue Expansion — Isolated Preview (2026-12-31)

- **Before → After (Isolated `catalogue_exp_dev` vs. Read-Only Live Baseline)**:
  - Categories: **`12 → 14`** (`+plywood-boards`, `+power-tools`)
  - Active Product Families: **`22 → 53`** (`+31` new verified families)
  - Active Variants / SKUs: **`58 → 132`** (`+74` new verified variants, including ARS `20/25/32 mm`, Dr. Fixit `200 ml/10 L/50 L`, Renacon `125 mm` block)
  - Idempotent rerun (Pass 2 & full second script run): **`0` duplicate products / `0` duplicate variants**
  - Cross-brand generic placeholder reuse violations: **`16 → 0`** (all `47` branded families use honest `/catalog/photo-pending.svg`; `6` unbranded commodity families keep clearly labeled illustrative studio references)
  - Authorised brand retail pack photos matched: **`0`** (strictly zero hotlinking, watermark removal, or fake branded lookalikes; supplier-ready 132-row `missing-media.csv` delivered)
  - Queue rows held / quarantined / pending supplier confirmation: **`13 / 52`** (e.g., LCC solid blocks dimension conflict quarantined, SLN bricks, hollow blocks, Coromandel OPC grade, Maha HD+, HW220/HW305, VSI sand sieve certs)
- **Bug Fixes Applied**:
  - Separated `ramco-hard-worker` brand slug from `ramco` so Ramco Supergrade & Supercrete keep brand `Ramco`.
  - Fixed `normaliseSearchTerm` (`1.5 mm²` → `1.5sqmm`, Tamil `கம்பி`/`செங்கல்`/`சிமெண்ட்`/`ஜல்லி`) in [search.ts](file:///D:/Buildogram%20Store%20Web/src/modules/catalog/domain/search.ts).
  - Enforced strict grade & dimension filtering in [catalog-service.ts](file:///D:/Buildogram%20Store%20Web/src/modules/catalog/application/catalog-service.ts) so searching `12mm Fe500D` returns `0` results (never substitutes `Fe550D`), while `12mm Fe550D` returns all `9` mills (`ARS` and `ARS CRS` kept distinct).
  - Enforced integer-only sealed packs (`bag`, `can`, `pail`, `drum`, `carton`, `box`, `coil`, `piece`, `nos`, `sheet`, `kit`, `set`, `bottle`, `pack`) with net pack total (`2 × 200 ml = 400 ml`) in [money.ts](file:///D:/Buildogram%20Store%20Web/src/modules/pricing/domain/money.ts), [product-card.tsx](file:///D:/Buildogram%20Store%20Web/src/components/product-card.tsx), and [product-detail-client.tsx](file:///D:/Buildogram%20Store%20Web/src/components/product-detail-client.tsx); removed duplicated `activeImageUrl`/`pdpNetPack` declarations inside `.map()`; switched product cards to `object-contain` so tall bags are never cropped.
  - Updated search placeholder, SEO/manifest descriptions, RFQ default spec, empty-state hint, and quick search chips (`Fe500D` → `Fe550D`; added `கம்பி`, `Dr. Fixit`, `1.5 mm²`) across [messages.ts](file:///D:/Buildogram%20Store%20Web/src/i18n/messages.ts), [search-bar.tsx](file:///D:/Buildogram%20Store%20Web/src/components/search-bar.tsx), [search/page.tsx](file:///D:/Buildogram%20Store%20Web/src/app/search/page.tsx), [quotes/new/page.tsx](file:///D:/Buildogram%20Store%20Web/src/app/quotes/new/page.tsx), [layout.tsx](file:///D:/Buildogram%20Store%20Web/src/app/layout.tsx), [manifest.ts](file:///D:/Buildogram%20Store%20Web/src/app/manifest.ts), [cms.ts](file:///D:/Buildogram%20Store%20Web/src/lib/cms.ts), [page.tsx](file:///D:/Buildogram%20Store%20Web/src/app/page.tsx), and [ops-products-client.tsx](file:///D:/Buildogram%20Store%20Web/src/components/ops-products-client.tsx).
- **Verification Evidence (2026-12-31)**:
  - `pnpm lint` ✅ (`0` errors, `0` warnings)
  - `pnpm typecheck` ✅ (`0` errors)
  - `pnpm vitest run tests/unit/` ✅ (`4/4` files, `25/25` tests passed)
  - `pnpm build` ✅ (Next.js 16.5.3 compiled cleanly in 4.9s)
  - Playwright against isolated `http://localhost:3100` (`catalogue_exp_dev`) ✅: PINs `600089`/`600040` supported, `600999` unsupported; `12mm Fe500D` (`0`, `fe550Leaked: false`), `12mm Fe550D` (`9`), `கம்பி` (`9`), `1.5 mm²` (`3`); Dr. Fixit `200 ml` rejects `1.5` & displays `2 × 200 ml = 400 ml` + captured WhatsApp draft; 7/7 expansion PDPs `HTTP 200` with `/catalog/photo-pending.svg` & `9–13` spec rows; `axe` `0` violations across desktop EN home, PDP, and mobile TA home.
  - Reports: [before-after-report.md](file:///D:/Buildogram%20Store%20Web/catalogue-importer/expansion/reports/before-after-report.md), [before-after-report.json](file:///D:/Buildogram%20Store%20Web/catalogue-importer/expansion/reports/before-after-report.json), [evidence-and-conflicts.csv](file:///D:/Buildogram%20Store%20Web/catalogue-importer/expansion/reports/evidence-and-conflicts.csv), [missing-media.csv](file:///D:/Buildogram%20Store%20Web/catalogue-importer/expansion/reports/missing-media.csv), [retryable-import-package.json](file:///D:/Buildogram%20Store%20Web/catalogue-importer/expansion/reports/retryable-import-package.json), [contact-sheet.html](file:///D:/Buildogram%20Store%20Web/catalogue-importer/expansion/reports/contact-sheet.html), [CATALOGUE-GAP-AUDIT.md](file:///D:/Buildogram%20Store%20Web/docs/CATALOGUE-GAP-AUDIT.md).
  - Screenshots: [exp-home-en-1440.png](file:///D:/Buildogram%20Store%20Web/docs/qa/exp-home-en-1440.png), [exp-home-ta-390.png](file:///D:/Buildogram%20Store%20Web/docs/qa/exp-home-ta-390.png), [exp-search-fe550d-1440.png](file:///D:/Buildogram%20Store%20Web/docs/qa/exp-search-fe550d-1440.png), [exp-pdp-drfixit-1440.png](file:///D:/Buildogram%20Store%20Web/docs/qa/exp-pdp-drfixit-1440.png), [exp-contact-sheet-1440.png](file:///D:/Buildogram%20Store%20Web/docs/qa/exp-contact-sheet-1440.png).
- **Exact Next Step**: Upload supplier-authorised retail pack photos from [missing-media.csv](file:///D:/Buildogram%20Store%20Web/catalogue-importer/expansion/reports/missing-media.csv) (replacing `/catalog/photo-pending.svg` per SKU as rights are secured), confirm the 13 held/quarantined queue items with dealers/suppliers, and complete business/legal launch inputs (seller GSTIN, HSN/GST rates, live freight tariffs, policies) before flipping `APP_ENV=production`.

---

## Previous Live Staging State (2026-12-30)

**Date** • 2026-12-30  
**Phase** • Live Staging on `https://www.buildogram.store` + Automated Catalogue Importer Implemented Locally  
**State** • Storefront + PWA + Better Auth + Neon PostgreSQL 18.7 + Cloudinary + standalone `/ops` Admin Dashboard live at `https://www.buildogram.store` (`APP_ENV=staging`, `ENABLE_DEMO_DATA=true`, `robots.txt` `Disallow: /`). Local **open-source automated Catalogue Importer** implemented (`crawlee@3.18.4`, `cheerio@1.2.0`, `playwright@1.66.1`, `sharp@0.35.6`) — **NOT deployed to production and zero production data modified**.

## Real Chennai Market Catalogue Live (2026-12-30)

- **Replaced old `Sample` / `DEMO-` placeholders** with **22 real Chennai market brand products & 58 exact variants** (`isDemo: false`, `active: true`, `defaultMode: "RFQ"`, zero invented/scraped prices!) seeded via [seed-real-chennai-catalog.ts](file:///D:/Buildogram%20Store%20Web/prisma/seed-real-chennai-catalog.ts). Old 15 `isDemo: true` products soft-deactivated (`active: false`).
- **Brands & verified official specs**: UltraTech (PPC, Xtralite AAC), Ramco (Supergrade PPC), Dalmia (DSP), Chettinad (Super Grade PPC), Tata Tiscon (550SD), JSW Neosteel (Fe550D), ARS Steel (Fe550D), Agni Steels (Fe550D), Renacon (AAC), BirlaNu Aerocon (HIL AAC), Dr. Fixit (Pidiproof LW+ 101), Astral (CPVC Pro), Finolex (FR PVC), Kajaria (Vitrified B1a), Asian Paints (Apex Exterior), plus Chennai quarry/crusher/kiln/RMC materials.
- **Asset policy**: Clean unbranded studio photos hosted on Buildogram's own Cloudinary (`res.cloudinary.com/dloekcfdq/buildogram-store/catalog/*`) — zero scraped competitor images, copy, or pricing.
- **Live verification**: `https://www.buildogram.store/` shows `All (22) | Direct (0) | Quote / Bulk (22)`, `hasSamplePlaceholder: false`, `/p/ultratech-ppc-cement-50kg` `200`, `/p/tata-tiscon-550sd-tmt-bars` `200`, `/p/renacon-aac-blocks` `200`, `/llms.txt` & `/sitemap.xml` dynamically updated. Screenshot: [live-real-catalog-1440.png](file:///D:/Buildogram%20Store%20Web/docs/qa/live-real-catalog-1440.png).
- **Note for integration tests**: `tests/integration/commerce-db.test.ts` targets archived `DEMO-C01` stock; avoid running destructive checkout races against the live store DB.

## Automated Catalogue Importer (2026-12-30)

- **Architecture & Source Rules**: [CATALOGUE-IMPORT.md](file:///D:/Buildogram%20Store%20Web/docs/CATALOGUE-IMPORT.md)
- **Crawler CLI (isolated from Next.js/browser bundles)**: `catalogue-importer/cli.ts`, `catalogue-importer/lib/{crawler,extractor,fixtures,image-processor,cloudinary-adapter}.ts`, `catalogue-importer/config/{sources.json,sources.sample.csv}`
- **Pure domain modules**: `src/modules/importer/domain/{types,safety,dedup,content-generator,media-rights}.ts`
- **Additive Prisma schema**: `ImportSource`, `ImportBatch`, `ImportResearchRecord`, `ImportCandidate`, `ImportApprovalEvent` (zero changes to existing `Product`/`Variant`/`Order` tables)
- **Protected Admin UI & APIs**: `/ops/imports`, `/ops/imports/preview/[id]`, `/api/v1/ops/imports/batches`, `/api/v1/ops/imports/batches/[id]`
- **Source Audit Decisions**:
  - `infra-market`: **BLOCKED** (Terms prohibit data mining, robots, or automated scraping)
  - `buildiyo-store`, `buildingneeds`, `birla-pivot`, `material-depot`: **DISABLED** (no written commercial reuse or media license on file)
  - `buildogram-synthetic-fixtures`: **ENABLED_FIXTURE** (local synthetic pilot only)
- **25-Product Pilot (`PILOT-20261230113049-f7ee`)**: Synced into Neon `ImportSource` (`6` rows) + `ImportBatch`/`ImportCandidate` (`25` synthetic fixture rows, `PREVIEW` only, zero auto-published products). `0` live pages crawled, `23` unique variants (`cement: 7`, `tmt-steel: 8`, `aac-blocks: 8`), `2` duplicates, `1` conflict, `4` approved synthetic images, `19` missing/flagged assets exported to `missing-assets.csv`, `23` unpriced RFQ-only rows (`₹0` never shown), `23` Tamil entries flagged `taReviewRequired: true`.
- **Full QA Gate (2026-12-30)**: `pnpm lint` ✅ (0 errors, 0 warnings), `pnpm typecheck` ✅ (0 errors), `pnpm test` ✅ (**5/5 files, 22/22 passed**, including isolated temporary PostgreSQL schema lifecycle test), `pnpm build` ✅ (59 routes compiled cleanly, `0` crawler/fixture leaks in `.next/static`), secret scan ✅ (`SECRET_HITS: 0`), Playwright EN/TA desktop & mobile (`chromium-1248`) ✅ (`home-en-1440`, `home-en-390`, `home-ta-390`, `home-ta-1440`: `overflow: false`, `robots: "noindex, nofollow"`, `axeViolations: 0`, `consoleErrors: []`). Fresh screenshots inspected: [final-home-en-1440.png](file:///D:/Buildogram%20Store%20Web/docs/qa/final-home-en-1440.png), [final-home-ta-390.png](file:///D:/Buildogram%20Store%20Web/docs/qa/final-home-ta-390.png).

## Verified evidence (2026-12-30)

- **Live Vercel Production Deployment (`aphidsgroup-3300s-projects/buildogramstore`)**: `https://www.buildogram.store` (apex `308` redirect), 26 env vars configured (14 Production + 12 Preview, secrets sensitive). `/api/v1/health` `200` (`status: "ok"`, `cloudinaryConfigured: true`), `/` `200` (`hasCloudinary=True`, `hasFAQ=True`), `/sitemap.xml` & `/llms.txt` `200` (canonical `https://www.buildogram.store`), `/robots.txt` `200` (`Disallow: /`), `/api/auth/get-session` `200` (`null`), `/api/v1/ops/products` `401`.

- **Flagship Visual & Content Upgrade (2026-12-30)**: Audited vs Chennai competitors and design skills (Hallmark, Anthropic Frontend Design, Astryx, Shadcn/Material 3; documented in [DESIGN-UPGRADE.md](file:///D:/Buildogram%20Store%20Web/docs/DESIGN-UPGRADE.md)). Shipped architectural blueprint banner (live PIN + IS-grade/unit/freight trust markers), photorealistic Cloudinary category tiles (fixed English `break-all` wrapping), **Direct vs Quote/Bulk tabs + Construction Stage Finder**, editorial Product Cards (`eager` first 6), **3-step Procurement Flow**, interactive **Chennai PIN chips strip**, and rich **Deep-Slate Footer**. Verified 0 axe violations across `/`, `/categories`, `/p/sample-tmt-fe500d-steel`, `/cart` and 7/7 viewports (`320–1440 px`) zero horizontal overflow. Fixed Tamil mobile banner button wrap (`flex-wrap`).
- **Full Signed-In E2E (`scripts/qa-e2e-auth.mjs`)**: ✅ `signedUp`, `siteCreated`, `orderPlaced`, `buyerDeniedOps`, `zeroStorefrontHeader`, `zeroStorefrontMobileNav`, `consoleErrors: []`. Fixed real bug where `DEMO-C43` sorted ahead of `DEMO-C01` (PPC Cement now shows ₹360/bag Add to cart first!). Fixed `<main>` landmark inside `/ops` ([ops-shell.tsx](file:///D:/Buildogram%20Store%20Web/src/components/ops-shell.tsx)). Captured [admin-overview-1440.png](file:///D:/Buildogram%20Store%20Web/docs/qa/admin-overview-1440.png), [admin-products-1440.png](file:///D:/Buildogram%20Store%20Web/docs/qa/admin-products-1440.png), [admin-seo-1440.png](file:///D:/Buildogram%20Store%20Web/docs/qa/admin-seo-1440.png).
- **Neon MCP Isolation Check (2026-12-30)**: Connected Neon MCP key is scoped to `crimson-sun-69644992` (`buildogram`, PostgreSQL 17, `aphidsgroup@gmail.com`) — **left completely untouched**! Store runs isolated on `ep-crimson-block-bsonka7d` (`divine-tree-49409529`, PostgreSQL 18.7).
- **Local uncompressed transfer measurement** (localhost without brotli/gzip): `/` 820 KiB total / 536 KiB JS; `/categories` 663 KiB / 492 KiB JS; `/p/sample-tmt-fe500d-steel` 694 KiB / 536 KiB JS. Verify compressed HTTPS transfer (`≤180 KiB` JS / `≤650 KiB` total) on production host (e.g. Vercel).
- **Still pending**: Firefox/WebKit binaries timed out headless on Windows (re-test on CI Linux or physical devices), Android Chrome & iOS Safari PWA install tests, Lighthouse CI against production HTTPS deployment, and business/legal launch inputs.
- **Build & Typecheck**: `pnpm typecheck` ✅ (0 errors), `pnpm build` ✅ (55 routes compiled cleanly, Next.js 16.5.3 Turbopack).
- **Live CMS / GEO / Auth Checks**: `/llms.txt` 200 OK (dynamic from DB), `/info/about` 200 OK, `FAQPage` JSON-LD rendered on `/`, all 6 new `/api/v1/ops/*` endpoints deny unauth (`HTTP 401/403`).
- **Playwright 7-Viewport & Axe Sweep (`scripts/qa-full.mjs`)**: All 7 viewports (`320–1440 px`) zero horizontal overflow; all 6 route checks true; axe violations `[]` across `/`, `/categories`, `/p/sample-tmt-fe500d-steel`, `/cart`.
- **Unit & Live Neon Race Tests**: `pnpm test` previously passed 10/10 (`B04–B10`, `B18`, `Promise.all` concurrent last-unit checkout, `examples/pricing-cases.json`, Cloudinary signature).

## Remaining launch gates (business / owner side)

1. **Competitor asset policy**: Did **not** scrape or copy competitor images, reviews, or prices (per copyright rules & Section 2 of the master prompt). Replace illustrative SVG icons by uploading authorized/original photos directly to Cloudinary.
2. **Pre-launch business inputs**: Legal seller entity, GSTIN, approved HSN/GST rates, live Chennai freight tariffs, support phone/email, policies (returns/cancellations/shortage variance/privacy), payment gateway approval (if online payment desired), private BOQ virus scanning, staff MFA, and disabling `ENABLE_DEMO_DATA`.
3. **Physical-device & staging checks**: Production HTTPS deployment (e.g., Vercel) with separate Neon prod vs dev branches, `neon login` if declarative CLI sync desired, real Android Chrome & iOS Safari PWA install check, and Lighthouse CI mobile lab run against production host.
