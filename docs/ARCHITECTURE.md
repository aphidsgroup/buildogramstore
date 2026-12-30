# Application architecture

## Stack

Use TypeScript strict mode with stable Next.js App Router, React, Node LTS and pnpm. Pin exact compatible versions after checking official docs. Use CSS variables, Tailwind and accessible, selectively imported primitives. Default to Server Components for initial reads and small client islands for site selection, search, quantity, cart and focus management. Use Node runtime for DB, authentication and privileged media. Target a Vercel-compatible deployment with portable Node support.

Use Prisma, managed PostgreSQL on Neon and a compatible official driver adapter. Local development uses isolated PostgreSQL with an appropriate matching adapter. Use maintained auth with database sessions, Zod boundary validation, Playwright, Vitest and axe. Keep one lockfile. Avoid a second backend, distributed cache or separate search index until an observed constraint warrants it.

## Proposed folders

| Path | Purpose |
| --- | --- |
| src/app | Localised routes, metadata, thin route handlers, error and loading states |
| src/modules | Organise by identity, catalog, sites, pricing, quotes, inventory, orders, fulfilment and media |
| src/modules/*/domain | Pure rules, money and unit types, lifecycle transitions |
| src/modules/*/application | Authorisation, orchestration, transaction boundaries and DTOs |
| src/server | PostgreSQL, auth, storage, clocks and external provider adapters |
| src/ui | Shared accessible primitives, design tokens and icons |
| src/i18n | Typed English and Tamil messages |
| prisma | Schema, SQL migrations, explicit development seeds |
| tests | Contract, integration, browser, performance and accessibility tests |

Framework routes call application services directly. Never make the rendering server call its own HTTP API. Only return role-specific data transfer objects. A checkout use case holds one DB transaction across the required modules. No provider calls inside that transaction. Avoid background work relying on a serverless process surviving the response.

## Read performance

Index exact SKU and normalised aliases. Filter structured fields before text similarity. Test PostgreSQL pg_trgm availability and retain an indexed prefix fallback. Paginate with stable cursors. Avoid per-product calls and N+1 reads. Check query plans against a synthetic high-volume catalogue in a disposable database. Use cached public descriptions and separately fetch short-lived per-site commercial terms. Changes invalidate affected public cache entries. All private prices are no-store.

## Interfaces outside the store

Civil Tracker and Property Passport are separate products. No shared passwords, cookie assumptions or direct DB joins. Keep integration disabled until identity mapping, account permissions, consent and endpoints are approved. A future outbox can emit versioned events after commit using unique IDs, deduplication, limited retries and a dead-letter review screen. Store external references separately.
