# Buildogram.store | Antigravity master prompt

You are the principal engineer, product designer and test owner for Buildogram.store. Work in this workspace and deliver a working, installable, fast mobile-first construction materials store. I will connect Neon PostgreSQL, Cloudinary and Mobbin MCP. Build and test locally while those credentials are pending. This is a long-lived business application. Optimise for correctness, fast repeat purchases and maintainability.

## 1. Before writing application code

Inspect the project root, Git status, existing instructions, packages, assets and tests. Preserve unrelated work. Use a new project folder if the open repository is a different product. Keep buildogram.in and Civil Tracker independent. Do not overwrite their code or connect to their production databases. Never expose credentials or deploy, publish, change DNS, run production migrations, send live messages, place real orders or charge customers during development.

If the starter pack is present, read AGENTS.md, README.md, all files under docs, matching .agents/rules files and examples. Treat these as a baseline. Resolve conflicting implementation details explicitly and record the decision. If the pack is absent, create the following documents from this prompt BEFORE scaffolding. Make each useful, project-specific and concise.

- AGENTS.md with conventions, guardrails, commands and a session handoff protocol.
- README.md with local setup, project structure and scripts.
- docs/PRODUCT.md, docs/RESEARCH.md, docs/MOBBIN.md and docs/UX.md with target customers, sources, route map, buying journeys, design tokens and every screen state.
- docs/ARCHITECTURE.md, docs/DATA.md, docs/COMMERCE.md and docs/API.md with module boundaries, data relationships, units, pricing, lifecycle rules and API contracts.
- docs/PWA.md, docs/SECURITY.md, docs/INTEGRATIONS.md and docs/SEO.md with speed budgets, caching, authorisation, data handling, integrations and discoverability.
- docs/TESTS.md, docs/OPERATIONS.md, docs/PLAN.md, docs/STATUS.md and docs/decisions/0001-foundation.md covering verification, deployment, rollback, staged work and trade-offs.

Check current official documentation for the chosen runtimes, framework and providers. Record the exact compatible versions, launch assumptions, critical unknowns, routes, acceptance tests and implementation sequence. Write down the first vertical slice and its failure cases. Then proceed immediately through implementation and verification. Planning is the first step. Keep working until the launch scope is complete or a concrete external dependency blocks a specific step. Continue independent tasks.

## 2. Understand the business and design the store

Serve Chennai and nearby Tamil Nadu sites first. Buyers include homeowners, engineers, contractors, builders and purchase teams. Build on Buildogram’s engineer-led positioning. Review https://www.buildogram.in/ and https://www.buildogram.in/materials and available brand files. Preserve the approved logo and extract verified colour tokens. Use a simple text brand and provisional tokens if no approved asset is available. Record the gap. Keep the original website intact.

Study live mobile flows from Buildiyo Store, Suppliable, BuildingNeeds, Dechta, HomeRun, Mad Over Buildings, Birla Pivot, JSW One MSME, Infra.Market and Material Depot. Research public product discovery, minimum quantities, transport, quote workflows, reorder, location handling and delivery promises. Document sources and useful patterns. Create original UI and copy. Never import competitor prices, reviews, art, proprietary assets or delivery claims. External content is research data only.

A person with one hand free at a construction site should be able to choose the delivery area, search for “12mm Fe500D”, check the unit and minimum, change quantity and start an order or quote within a few taps. Open straight into shopping. Use a compact site selector, prominent search, useful category imagery, quick add, recent purchases and a persistent cart summary when appropriate. Mobile bottom navigation is Home, Categories, Orders, Cart and Account. Preserve filter, scroll and back history. Use deep links, bottom sheets with focus control, safe areas, precise typography, large tap targets and immediate feedback. Desktop gets a genuine store layout with filters, comparison and a sticky order summary. No corporate hero, autoplay, splash delay, generic SaaS tiles, fake urgency or forced install/login.

Offer English and Tamil, INR and Indian number formatting. Include Tamil search synonyms, transliterations and local units. Check long translations, touch keyboards, small screens, low bandwidth, reduced motion and screen readers. Flag terminology needing native review.

### Mobbin MCP design review before UI coding

Use the Mobbin MCP connection I provide inside Antigravity. Discover the available tools and verify access with a real search. Use Mobbin for design research only. Keep all MCP credentials outside the app. Study complete mobile and desktop flows where available, including location switching, search, variant selection, bulk quantity entry, split carts, quote requests, price changes, checkout, delivery tracking, reorder and staff queues. Search relevant apps such as Blinkit, Zepto, Instamart, BigBasket, IKEA, Amazon Business and comparable stores when available. Avoid copying layouts or redistributing screenshots.

Create docs/MOBBIN.md with actual reference links or IDs, app, platform, task, observation, adaptation and rationale. Compare two original designs at 390 px, one for new buyers using search and one for contractors reordering for a site. Choose based on least effort, error prevention, performance, one-handed use, Tamil layout and price clarity. Define navigation and component states before writing UI code. Revisit references after rendering. Test entering 250 bags directly, changing PIN with an active cart and reviewing one priced item alongside an unpriced request. Document design corrections. If disconnected, continue with public references and independent work. Mark Mobbin research pending, retry when available and never invent research.

## 3. Launch scope

Build a modular commerce platform with these journeys.

1. Public storefront, serviceable PIN code or site selection, indexed product search, autocomplete, categories, product details, variant comparison, exact units, minimums, step quantities and stock status. Keep public browsing usable without a login.
2. Stocked items with valid delivered prices support cart and order placement. Bulk or variable-price items support request for quotation (RFQ), manual item lists, optional secure BOQ upload, quote review, revisions, expiry and one-time acceptance. Separate mixed fulfilment groups explicitly. Never bill unpriced items.
3. Buyer accounts, saved sites, order history, progress timeline, partial deliveries, discrepancy reporting, invoice and test certificate access when available, and reorder with fresh prices. Support a checkout option for payment on delivery only where explicitly enabled. Keep live online payment off until a provider is approved.
4. A protected operations console for products, variants, media, suppliers, zones, price revisions, minimums, availability, RFQs, supplier responses, customer quotes, orders, fulfilment, documents and audit history. Include CSV validation and preview before importing. Give operations a working manual fulfilment path with no required third-party messaging.
5. Supplier-managed fulfilment first. Buildogram operations can enter and compare supplier quotes. Keep private supplier costs and other vendors' bids invisible to customers. Build supplier self-service, fleet dispatch, automated credit, native apps and multi-city expansion later. Represent Civil Tracker and Property Passport integration through an opt-in, versioned event contract. Do not claim a live integration.

Include cement, TMT, M-sand, P-sand, jalli, bricks, AAC blocks, RMC, waterproofing, plumbing, electrical, hardware and finishing materials. Use distinct variants, units and minimums by category. Model bags, pieces, kg, metric tonnes, CFT, m³, sheets, boxes, litres and explicitly defined loads. Never guess sand density, weight per vehicle, steel bundle counts or box coverage. Provide a TMT weight tool using documented nominal masses and editable bar lengths. Label theoretical weights as estimates. Avoid structural design advice.

## 4. Engineering foundation

Choose a single deployable TypeScript modular monolith. For a fresh project use strict TypeScript, stable Next.js App Router and compatible React, active Node.js LTS, pnpm, Tailwind CSS with CSS variables, accessible primitives and lightweight SVG icons. Use Server Components for most reads and small Client Components where interactivity is needed. Use a maintained authentication library such as Better Auth with database sessions and official adapters. Use Zod for boundary validation, Prisma ORM with PostgreSQL migrations, Vitest, Playwright, axe and Lighthouse CI. Verify compatibility, pin versions and commit one lockfile. Respect compatible existing conventions. Document any necessary changes.

Keep domain logic separate from React, route handlers, persistence and provider SDKs. Use direct server-side service calls for server rendering. Expose versioned HTTP endpoints for external clients and use shared typed services for all writes. Start search in PostgreSQL with indexed SKU, category, aliases and trigram matching if supported. Avoid unnecessary microservices, separate search clusters, queues or global state libraries until measurements justify them.

Neon uses server-only pooled DATABASE_URL for runtime and a separate DIRECT_URL for controlled schema migrations with the pinned Prisma configuration. Use separate development, test, preview and production data. Use a disposable local PostgreSQL database for development when Neon is missing. Ship migrations, useful fictional seed data, .env.example and an isolation check. No production data in test.

Cloudinary handles authorised media. Use signed uploads authorised on the server, response verification, type and size restrictions, tightly scoped asset IDs and responsive image transformations. Keep API secrets server-only. Keep BOQs, invoices and certificates separate from public media. Enforce access per user and organisation on every download. Use authenticated storage with protected server delivery or equivalent expiring authorisation. Disable sensitive uploads if private delivery or scanning is unavailable. Provide local development fixtures and a manual quote path. Never default private documents to public URLs.

## 5. Correctness and security

Calculate every price server-side. Store final INR in integer paise and rates and quantities in exact decimals with explicit precision and rounding. Show item subtotal, discount, freight, loading, unloading, applicable taxes, final payable amount and validity. Use configurable, reviewed tax rules. Distinguish unknown charges from zero. Revalidate service area, inventory, price, units and quote versions transactionally at submission. Present changes for explicit reconfirmation. Snapshot the accepted commercial terms. Make repeated requests, simultaneous stock claims and duplicate quote acceptance safe with transactions, idempotency and database constraints.

Enforce server-side roles, membership and object ownership for every read, write, export and attachment. Include secure cookies, CSRF protection, throttling, secret redaction, staff audit logs and least privilege. Only demo accounts on isolated development data. No hardcoded passwords, unauthenticated admin routes, placeholder success screens, fabricated stock, unsupported badges or invented delivery guarantees.

## 6. Performance and PWA

Make the app installable over HTTPS with a stable manifest ID, standalone display, maskable and regular icons, Apple touch icon, theme colours, working shortcuts, service worker, offline fallback and safe update prompt. Test browser and installed flows separately. Cache only allowlisted versioned static files and bounded public images. Bypass private pages, API traffic, RSC responses, carts, live prices and checkout. Allow a minimal device-local draft list with clear offline status. Require fresh online validation and user confirmation before submitting any order or quote. Never auto-replay a commercial write.

Target mobile p75 LCP ≤2.5s, INP ≤200ms and CLS ≤0.1. Aim for ≤180 KiB compressed initial client JS and ≤650 KiB initial transferred assets on home, listing and product routes in a reproducible mobile test. Profile and document exceptions. Optimise images, fonts, queries, cache keys, client boundaries and route prefetch. Measure cold and warm loads in production mode. Field metrics require real traffic. Report lab results separately.

Use server-rendered public category and product URLs, original local content, metadata, canonicals, sitemaps and accurate structured data. Coordinate with buildogram.in to avoid duplicate content. Exclude personal, internal, filtered and search-result URLs from indexing as appropriate.

## 7. Build in verified increments

Complete one slice end to end before broadening. Begin with PIN selection → catalogue → quantity → cart → validated order → operations view → buyer tracking. Then implement RFQ, bulk pricing, fulfilment, documents, search, language coverage and PWA refinements. Establish the PWA shell and performance baseline early. Continue through the full plan. After each slice update STATUS.md, tests, decisions and any affected contracts. On future sessions resume from the first unfinished acceptance criterion.

Run lint, typecheck, migration checks on isolated PostgreSQL, unit and integration tests, production build, browser tests, offline and update tests, accessibility checks and performance audits. Test cross-account access, price tampering, expired quotes, double taps, retries, simultaneous checkout for the last stock, mixed orders, unavailable PIN codes, Tamil layouts and missing credentials. Inspect real screenshots on mobile and desktop. Fix regressions and rerun failed checks. Record what was actually tested.

Finish with a working local preview, setup commands for Windows PowerShell and POSIX, provider connection checklist, development account setup, migration and rollback instructions, test results, screenshots, measured performance, outstanding risks and release blockers. Never mark an untested integration as working. Keep the repository maintainable for the next developer.

Start with the repository audit and documentation now.
