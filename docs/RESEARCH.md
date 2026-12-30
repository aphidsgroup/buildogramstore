# Research brief and evidence log

Starting references only. Recheck availability, flows and official technical instructions on implementation day. Record page, date, observation, resulting decision and confidence. No scraping personal information or copying branded assets.

| Reference | Inspect | Candidate adaptation |
| --- | --- | --- |
| [Buildogram](https://www.buildogram.in/materials) | Existing product categories, language, brand assets and sourcing commitments | Preserve the connection to engineering support and quality records |
| [Buildiyo Store](https://buildiyo.store/) | Chennai categories, bulk enquiry and unit pricing | Fast category paths and unit-aware comparisons |
| [Suppliable](https://suppliable.in/) | Local delivery eligibility, calculator and bulk handoff | Separate stocked orders and scheduled loads |
| [BuildingNeeds](https://buildingneeds.in/today-price-list/) | Freight, tax and minimum conventions | Show per-site delivered totals |
| [Dechta](https://www.dechta.com/construction-materials-chennai) | Price and quantity discovery | Make the grade visible before opening a product |
| [HomeRun](https://play.google.com/store/apps/details?id=com.homerun.app) | Trade product discovery and repeat ordering | Reorder to the selected site with price refresh |
| [Mad Over Buildings](https://madoverbuildings.com/) | Supplier fulfilment and project sourcing | Operations-managed multi-supplier comparison |
| [Birla Pivot](https://www.birlapivot.com/) and [JSW One MSME](https://www.jswonemsme.com/) | Professional ordering and account management | Explicit approvals and shareable order references |
| [Infra.Market](https://infra.market/) and [Material Depot](https://materialdepot.in/) | RMC scheduling and finish selection | Category-specific product fields |

## Technical references

- [Antigravity rules](https://antigravity.google/docs/rules/) and [Next PWA guide](https://nextjs.org/docs/app/guides/progressive-web-apps)
- [Next authentication guidance](https://nextjs.org/docs/app/guides/authentication) and [Better Auth](https://www.better-auth.com/docs)
- [Neon and Prisma](https://neon.com/docs/guides/prisma) and [Prisma ORM](https://www.prisma.io/docs/orm)
- [Cloudinary upload](https://cloudinary.com/documentation/upload_images) and [asset access controls](https://cloudinary.com/documentation/control_access_to_media)
- [Core Web Vitals](https://web.dev/articles/vitals), [PostgreSQL trigram search](https://www.postgresql.org/docs/current/pgtrgm.html), [OWASP upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)

## Required evidence before launch

Record authorised branding, service areas, commercial seller, price owners and expiry policy, tax and charge configuration, returns terms, real assets, delivery cut-offs and supporting provider configurations. Mark unsupported claims unavailable. Never use sample prices as market prices.

## Dated research log (2026-12-29)

| Source | Date | Observation | Buildogram.store decision | Confidence |
| --- | --- | --- | --- | --- |
| `https://www.buildogram.in/` & `/materials` | 2026-12-29 | Engineer-led construction intelligence platform based in Porur/Manapakkam, Chennai (600089). Extracted authentic `logo-main.png` (grid B mark + wordmark), primary orange `#FC6E20`, deep slate `#0F172A`, neutrals `#F8FAFC`/`#E2E8F0`, fonts `Space Grotesk` & `Be Vietnam Pro`. Emphasises landed cost (transport + GST), IS-code material specs, BOQ audit, and locality access planning (Poonamallee, Tambaram, OMR, Velachery, Anna Nagar). | Adopt authentic brand mark and tokens (with accessible darkened orange `#C2410C` for white-text CTAs to pass WCAG 2.2 AA). Link Buildogram's engineering credibility directly into product spec cards and TMT weight tool. Keep `buildogram.in` untouched. | High |
| `https://buildingneeds.in/` | 2026-12-29 | Chennai raw-materials distributor. Cement MOQ typically 100 bags, TMT 1 ton; mixes GST-inclusive (cement) and GST-extra (steel/RMC/blocks). Transport for loose aggregates varies by pincode. 24–48h delivery promise for core stock. | Explicitly display unit, MOQ, increment, GST basis (`exclusive` vs `inclusive`), and per-PIN freight status on every card and PDP. Never hide transport or tax until checkout. | High |
| `https://suppliable.in/` | 2026-12-29 | South Chennai (Sholinganallur/Semmancheri) fast supplier. Zero MOQ on hardware/paints, 500 kg per dia on TMT, loose aggregates by tonne. COD capped for smaller orders (< ₹10k). Rapid slots only for specific corridors. | Support category-specific MOQs and COD threshold rules configured per zone/offer. Do not claim 60-min delivery unless an offer explicitly qualifies for an express slot. | High |
| `https://buildiyo.store/` | 2026-12-29 | Transparent rate tracking, extra freight communicated prior to dispatch for heavy loads, digital tax invoices + manufacturer test certs in profile tracking. | Show price revision validity timestamp, attach test certificates/invoices per order with private access controls, and separate freight line items cleanly. | High |
| `https://www.dechta.com/construction-materials-chennai` | 2026-12-29 | Combined material ordering + tradespeople. Clear material grading and fast visual discovery. | Keep grade/diameter prominent in titles & cards (e.g., `Fe500D · 12 mm`, `PPC · 50 kg`), separate from brand name. | Medium |
| `madoverbuildings.com`, `birlapivot.com`, `jswonemsme.com`, `infra.market`, `materialdepot.com`, `home-run.co` | 2026-12-29 | Industry leaders split UX cleanly: structural bulk emphasises spec tables, tonnage calculators, BOQ/handwritten-list upload, GST invoicing, and multi-item RFQ; finishing materials use high-res swatch grids and dimensions. All prioritise mobile location headers and direct quantity entry. | Build unified modular catalogue with category-specific spec attributes, prominent manual BOQ list + optional gated upload flow, direct numeric quantity input (never stepper-only), and instant reorder with price refresh. | Medium |

### Open pre-launch business inputs (must be confirmed by owner)
- Legal seller entity name, GSTIN, invoice issuer address, and support phone/email for live sales.
- Approved Chennai service PIN codes, zone boundaries, freight tariffs, loading/unloading charges, and slot cut-offs.
- Statutory HSN codes & GST rates validated by finance (all seed/test rates are synthetic!).
- Returns, cancellation, shortage variance, and COD ceiling policies.
- Approved product photography uploaded to Cloudinary (current development build uses original crisp SVG category/product art labelled as illustrative development imagery).

