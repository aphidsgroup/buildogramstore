# Buildogram.store — Before & After Catalogue Expansion Report

- **Generated**: 2026-12-30T20:33:37.627Z
- **Isolated PostgreSQL Schema**: `catalogue_exp_dev` (live `public.*` **untouched**)
- **Production Deploy / Git Push**: **NOT performed** (awaiting user review)
- **Pricing Policy**: Strictly **RFQ / WhatsApp Quote** — **0 invented prices**

## 1. Headline Counts

| Metric | Before (Live Baseline) | After (Isolated Preview) | Delta |
| --- | ---: | ---: | ---: |
| Active Categories | 12 | 14 | +2 |
| Active Product Families | 22 | 53 | +31 |
| Active Variants / SKUs | 58 | 132 | +74 |
| New Verified Families Imported | 0 | 31 | +31 |
| New Verified Variants Imported | 0 | 74 | +74 |
| Idempotent Rerun (Pass 2) Duplicates Created | — | 0 products / 0 variants | PASS |
| Authorised Brand Retail Pack Photos Matched | 0 | 0 | 0 (no license yet) |
| Families Switched to Honest Pending-Photo Fallback | 0 | 47 | +47 |
| Unbranded Illustrative Commodity Families | 6 | 6 | 0 |
| Cross-Brand Placeholder Reuse Violations | 16 | 0 | FIXED |
| Queue Rows Held (Conflict / Supplier Verify / Lead) | — | 13 / 52 | Logged |

## 2. Category Breakdown

| Category | Before Families | After Families | Δ Fam | Before Variants | After Variants | Δ Var |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cement (`cement`) | 4 | 12 | +8 | 4 | 13 | +9 |
| TMT Steel (`tmt-steel`) | 4 | 9 | +5 | 16 | 38 | +22 |
| M-Sand & P-Sand (`sand`) | 2 | 2 | +0 | 2 | 2 | +0 |
| Aggregates (Jalli) (`aggregates`) | 1 | 1 | +0 | 4 | 4 | +0 |
| AAC Blocks (`blocks`) | 3 | 5 | +2 | 10 | 16 | +6 |
| Bricks (`bricks`) | 1 | 1 | +0 | 2 | 2 | +0 |
| Ready-Mix (RMC) (`rmc`) | 1 | 1 | +0 | 4 | 4 | +0 |
| Waterproofing (`waterproofing`) | 1 | 5 | +4 | 3 | 14 | +11 |
| Plumbing (`plumbing`) | 1 | 2 | +1 | 3 | 7 | +4 |
| Electrical (`electrical`) | 1 | 3 | +2 | 3 | 5 | +2 |
| Hardware (`hardware`) | 1 | 3 | +2 | 2 | 8 | +6 |
| Finishes & Tiles (`finishes`) | 2 | 6 | +4 | 5 | 14 | +9 |
| Plywood & Boards (`plywood-boards`) | 0 | 1 | +1 | 0 | 3 | +3 |
| Power Tools (`power-tools`) | 0 | 2 | +2 | 0 | 2 | +2 |

## 3. Why Authorised Pack Photos Are 0 (Strict Policy)

Public manufacturer webpages, PDFs, and competitor stores do **not** grant commercial image redistribution rights. Per the master prompt:
- Zero competitor-hosted images were hotlinked or downloaded.
- Zero watermarks were removed.
- Zero AI-generated fake branded packaging lookalikes were fabricated.
- Every branded SKU displays the honest neutral placeholder `/catalog/photo-pending.svg` and is tracked row-by-row inside `missing-media.csv` (132 rows) for supplier/manufacturer sign-off.

## 4. Rollback (Isolated Preview)

```sql
DROP SCHEMA IF EXISTS catalogue_exp_dev CASCADE;
```
