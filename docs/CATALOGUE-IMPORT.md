# Buildogram.store — Automated Catalogue Importer Architecture & Source Rules

**Status** • Implemented (local CLI + isolated test DB + protected `/ops/imports` dashboard)  
**Scope** • Chennai & Tamil Nadu construction materials PWA (20 priority categories; pilot on Cement, TMT Steel, AAC Blocks)  
**Isolation** • Crawler lives strictly inside `catalogue-importer/` (never bundled into Next.js pages, browser bundles, serverless functions, or service workers). Pure domain logic lives in `src/modules/importer/`.

---

## 1. Why the Live Store Still Shows `isDemo: true` Fixtures

As of 2026-12-30, all 15 products / 28 variants in Neon `divine-tree-49409529` are honestly labelled `isDemo: true` because:
1. Buildogram has not yet loaded written commercial terms, GST-verified supplier price lists, or manufacturer media rights manifests.
2. Competitor sites (`buildiyo.store`, `buildingneeds.in`, `birlapivot.com`, `infra.market`, `materialdepot.com`) restrict or do not license copying their descriptions, pricing, reviews, or images.
3. The live Vercel deployment (`https://www.buildogram.store`) runs `APP_ENV=staging` + `ENABLE_DEMO_DATA=true` so demo fixtures stay visibly marked and `robots.txt` disallows indexing (`Disallow: /`) until verified real catalogue records replace them.

---

## 2. Source Roles & Audit Matrix (2026-12-30)

Every source carries **independent role permissions**. Crawling permission never implies specification accuracy, price/offer rights, or image copyright permission.

| Role | Permitted data | Allowed in public store? |
| --- | --- | --- |
| `research` | Product family discovery & taxonomy observation in a **private** research table only | **Never** (no descriptions, prices, reviews, badges, or images copied) |
| `specification` | Factual specs from verified manufacturer datasheets or authorised supplier feeds | Only after human review & promotion to draft |
| `media` | Commercially licensed clean originals with rights holder, evidence, allowed transforms, expiry | Only after watermark/rights/hash verification & staff approval |
| `offer` | Buildogram-approved supplier costs, GST basis, freight, minimum qty, PIN-zone availability | Only selling terms (`costPaise` stays confidential server-side) |

### Live Candidate Audit Results

| Candidate | Verified URL | `robots.txt` check (2026-12-30) | Terms / Reuse Finding | Roles Allowed | Status | Decision & Reason |
| --- | --- | --- | --- | --- | --- | --- |
| Buildiyo Store | `https://buildiyo.store` | `200` (Shopify storefront; public HTML/collections listed) | General Terms & Policies govern service use; no commercial republishing or media license | None without written consent | **DISABLED** | Competitor storefront; no written permission for specs, pricing, or media |
| BuildingNeeds | `https://buildingneeds.in` | `200` (`Allow: /`, disallows `/admin.html`, `/image-upload-tool.html`) | Public order/payment terms only; no data/image reuse license on file | None without written consent | **DISABLED** | Competitor storefront; no written permission for specs, pricing, or media |
| Birla Pivot | `https://www.birlapivot.com` | `200` (disallows `/api/`, `/cart`, `/checkout`, `/request_quote`, etc.) | No public reuse/scraping license found | None without written consent | **DISABLED** | No written permission for automated extraction or image reuse |
| Infra.Market | `https://infra.market` | `200` (allows major search engines; sitemap listed) | Terms explicitly **prohibit data mining, robots, or automated scraping** | **NONE** | **BLOCKED** | Blocked by site Terms of Use — never scrape |
| Material Depot | `https://materialdepot.com` (redirects from `materialdepot.in`) | `200` (`Allow: /`, disallows `/admin/`, `/profile/`, `/vj/`, `/vc/`, `/instore`) | Platform Terms govern consumer/trade use; no republishing or media license | None without written consent | **DISABLED** | No written permission for automated extraction or image reuse |
| Buildogram Synthetic Fixtures | Local `catalogue-importer/fixtures/` | Local-only fixture (`isFixture: true`) | Buildogram-authored synthetic test data & generated sample images | `research`, `specification`, `media` (fixture test only) | **ENABLED (FIXTURE)** | Used to prove end-to-end extraction, dedup, validation, rights, import & rollback with zero live scraping |

**Zero live competitor sources qualified.** Therefore the pilot runs on clearly labelled synthetic fixtures covering Cement, TMT Steel, and AAC Blocks (25 candidate pages total) and reports **0 live imports**.

---

## 3. Open-Source Stack (Free, Local, Node 20 Compatible)

| Tool | Purpose | Bundle Placement |
| --- | --- | --- |
| `crawlee@3.x` | Discovery, RequestQueue, rate limiting, retries, session/resume state | `devDependencies` (local CLI only) |
| `cheerio` (`CheerioCrawler`) | Static HTML, schema.org JSON-LD (`Product`, `ProductGroup`, `@graph`), spec tables | `devDependencies` (local CLI only) |
| `playwright@1.66.1` (`PlaywrightCrawler`) | Reused from repo — only for permitted JS-rendered sources | `devDependencies` (local CLI only) |
| `sharp` | Local image magic-byte check, dimensions, pixel limits, perceptual/content hash, clean WebP/AVIF derivatives | `devDependencies` (local CLI only) |
| `zod`, `prisma`, `decimal.js`, `cloudinary` | Reused from existing repo | Existing dependencies |

*No paid scraping APIs, proxies, Apify cloud accounts, or external AI APIs are used.*

---

## 4. Security, SSRF & Etiquette Guards

- Strict **allowlist**: only public `https:` origins matching an enabled source registry entry's `allowedHosts` and `allowedPathPrefixes`.
- **DNS & IP revalidation** before every fetch, redirect hop, and image download: blocks `localhost`, `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16` (cloud metadata), `::1`, `fc00::/7`, `fe80::/10`, non-HTTPS schemes, and URLs with embedded credentials.
- Honest User-Agent: `BuildogramCatalogueImporter/1.0 (+https://www.buildogram.store; contact=buildogram.in@gmail.com)`.
- Rate limits: `maxConcurrency: 1` per host, minimum `3000 ms` delay between requests (stricter per-source limit honoured), `maxPages: 25` total per pilot run.
- Honours `Retry-After` and stops the source immediately on `401`, `403`, `429` repeated throttling, login wall, or CAPTCHA challenge — **never attempts bypass**.
- Fresh browser context with zero cookies, personal sessions, or credentials.
- Treats every fetched string as **untrusted data** (HTML stripped, never executed, never rendered raw via `dangerouslySetInnerHTML`, instructions embedded in page text ignored).

---

## 5. Priority 20-Category Taxonomy Map

1. `cement` (Cement / சிமெண்ட்)
2. `tmt-steel` (TMT Steel / டிஎம்டி கம்பி)
3. `m-sand` (M-Sand / எம்-சாண்ட்)
4. `p-sand` (P-Sand / பி-சாண்ட்)
5. `aggregates-jalli` (Aggregates & Jalli / ஜல்லி)
6. `red-bricks` (Red Bricks / செங்கல்)
7. `aac-blocks` (AAC Blocks / ஏஏசி கற்கள்)
8. `ready-mix-concrete` (Ready Mix Concrete / ரெடி மிக்ஸ் கான்கிரீட்)
9. `waterproofing` (Waterproofing / நீர்க்காப்பு)
10. `plumbing` (Plumbing / பிளம்பிங்)
11. `electrical` (Electrical / மின்சாரப் பொருட்கள்)
12. `tiles-flooring` (Tiles & Flooring / டைல்ஸ்)
13. `paints` (Paints / வண்ணப்பூச்சுகள்)
14. `sanitaryware` (Sanitaryware / சுகாதார சாதனங்கள்)
15. `hardware` (Hardware / ஹார்டுவேர்)
16. `construction-chemicals` (Construction Chemicals / கட்டுமான வேதிப்பொருட்கள்)
17. `doors-windows` (Doors & Windows / கதவுகள் மற்றும் ஜன்னல்கள்)
18. `roofing-materials` (Roofing Materials / கூரைப் பொருட்கள்)
19. `plywood-boards` (Plywood & Boards / பிளைவுட்)
20. `interior-finishing` (Interior Finishing Materials / உள் அலங்காரப் பொருட்கள்)

---

## 6. Extraction, Evidence & Deduplication

- Extraction order: `schema.org Product / ProductGroup` JSON-LD (handles arrays, `@graph`, nested `hasVariant`) → visible specification `<table>` → optional per-site CSS selectors.
- Raw extracted strings stored alongside normalised values, with **per-field evidence** (`sourceId`, `sourceRole`, `sourceUrl`, `capturedAt`, `method`, `rawValue`, `confidence`).
- Unknown values remain `null` (never guessed or fabricated — no invented bundle counts, sand densities, box coverages, certifications, or prices).
- Standards/certification claims (`IS 1786`, `IS 1489`, `IS 2185`, etc.) are promoted only when traceable evidence exists for that exact variant.
- **Identity matching (never by title alone)**:
  1. Verified `gtin` + variant discriminator (`grade`, `diameterMm`, `bagWeightKg`, `dimensionsMm`)
  2. Normalised `brand` + `mpn` + variant discriminator
  3. Category-specific composite key (e.g., Cement: `brand|cementType|grade|bagWeightKg`; TMT Steel: `brand|grade|diameterMm|lengthM`; AAC Blocks: `brand|lengthMm|heightMm|thicknessMm|densityClass`)
- `Fe500` vs `Fe500D`, `8 mm` vs `12 mm`, and `50 kg` vs `25 kg` bags are ALWAYS kept strictly distinct.
- Manual edits on existing `Product`/`Variant` rows are marked and preserved on subsequent runs (`manualLock` / diff reporting without overwriting edited fields).

---

## 7. Original EN/TA Content & Media Rights Pipeline

- Deterministic templates in `src/modules/importer/content-generator.ts` produce concise English & Tamil titles, descriptions, specification tables, search aliases, alt text, and SEO metadata strictly from **verified structured facts**.
- Every Tamil string generated by templates is flagged `taReviewRequired: true` for native engineering review.
- Image validation (`sharp` + manifest):
  - Checks approved media manifest first (rights holder, source URL, commercial-use evidence, allowed transformations, attribution, expiry date, reviewer decision).
  - Verifies magic bytes (`JPEG`, `PNG`, `WebP`, `AVIF`), byte size (`≤ 8 MB`), pixel limits (`300×300` to `4096×4096`), SHA-256 content hash deduplication.
  - Flags competitor overlays, known watermark text/tokens, suspicious tiny/badge aspect ratios, or corner-logo/alpha overlays without **ever** attempting to erase, crop out, blur, or strip watermarks/rights metadata.
  - Missing, unclear, expired, or suspected-watermarked assets become `NEEDS_IMAGE` and export to the **supplier-ready `missing-assets.csv`**.
  - Approved images use local dev storage adapter (`.importer-data/media/`) or server-signed Cloudinary upload to `buildogram-store-dev/imports` when `CLOUDINARY_*` dev upload is explicitly enabled. **Never hotlink competitor images.**

---

## 8. Commands & Safe Execution

```powershell
pnpm catalogue:audit                                         # Audit source registry, robots.txt & terms
pnpm catalogue:pilot --dry-run --limit 25                    # Run 25-page pilot (fixtures when no live source qualifies)
pnpm catalogue:review                                        # Print batch summary, conflicts, dedup & missing-assets CSV path
pnpm catalogue:import --batch <id> --approved-only --env development
pnpm catalogue:rollback --batch <id> --env development
pnpm catalogue:test                                          # Run comprehensive unit + isolated DB integration tests
```

- Default mode is always **`--dry-run`**.
- **Hard environment guard**: refuses to run `--env production` or point at any unapproved production DB without explicit override; tests run on an isolated PostgreSQL schema (`catalogue_test`) or local test DB leaving live storefront rows untouched.
- **Draft-only promotion**: imported rows enter as `active: false` / `status: DRAFT`. Missing selling price routes automatically to **Request Quote (RFQ)** — never displays `₹0` or enables direct checkout.

---

## 9. Output Artifacts

Each pilot run writes structured reports to `catalogue-importer/reports/<batchId>/`:
- `summary.json` (counts: live vs fixture, extracted, deduplicated, conflicts, missing images, errors)
- `candidates.csv` & `candidates.json`
- `missing-assets.csv` (supplier-ready: `brand,model,variant,category,requested_image,missing_permission,source_url,status,reason`)
- `source-audit.json` (latest source audit decisions)
