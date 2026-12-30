# Buildogram.store

Chennai-first, engineer-led construction materials Progressive Web Application built with Next.js 16.5.3 App Router, React 19.3.1, TypeScript strict mode, Tailwind CSS 4.3.5, Prisma 6.19.3, Neon PostgreSQL 18.7, Better Auth 1.7.32, and Cloudinary 2.12.1.

## Prerequisites

- Node.js `>=20.9.0` (verified on `v20.19.2`)
- pnpm `10.11.0` (pinned via `packageManager`)
- Isolated PostgreSQL database (Neon branch or local PostgreSQL with `pg_trgm`)

## Quick start

### Windows PowerShell

```powershell
pnpm install
Copy-Item .env.example .env.local   # fill Neon DATABASE_URL/DIRECT_URL, BETTER_AUTH_SECRET & Cloudinary keys
Copy-Item .env.local .env           # Prisma CLI reads .env
pnpm db:verify                      # verifies DB host/isolation & extensions
pnpm db:push                        # syncs schema to isolated DB
pnpm db:seed                        # seeds DEMO- prefixed Chennai fixtures (requires ENABLE_DEMO_DATA=true)
pnpm build
pnpm start                          # http://localhost:3000
```

### POSIX (macOS / Linux)

```bash
pnpm install
cp .env.example .env.local
cp .env.local .env
pnpm db:verify
pnpm db:push
pnpm db:seed
pnpm build
pnpm start
```

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Local development server (`next dev --turbopack`) |
| `pnpm build` | Generates Prisma Client and builds production bundle |
| `pnpm start` | Serves production build on `http://localhost:3000` |
| `pnpm typecheck` | Strict TypeScript check (`tsc --noEmit`) |
| `pnpm test` | Runs Vitest unit + live Neon integration tests |
| `pnpm db:verify` | Read-only isolation & latency check |
| `pnpm db:validate` | Validates `prisma/schema.prisma` |
| `pnpm db:push` | Pushes schema to non-production DB |
| `pnpm db:seed` | Seeds synthetic Chennai `DEMO-` catalogue & PIN zones |
| `node scripts/qa-verify.mjs` | Runs Playwright mobile/desktop verification, screenshots & axe audit |

## Environment variables

See `.env.example`. Never commit `.env` or `.env.local`. Both are gitignored and verified via `git check-ignore`.

## Key routes

- Storefront: `/`, `/categories`, `/c/[slug]`, `/search`, `/p/[slug]`
- Buying & Account: `/cart`, `/orders`, `/orders/[id]`, `/quotes`, `/quotes/new`, `/sites`, `/account`, `/auth`
- Staff Operations (role-protected): `/ops`
- API v1: `/api/v1/health`, `/api/v1/catalog`, `/api/v1/availability`, `/api/v1/cart/review`, `/api/v1/orders`, `/api/v1/orders/[id]`, `/api/v1/sites`, `/api/v1/rfqs`, `/api/v1/quotes/[id]/accept`, `/api/v1/locale`, `/api/v1/media/intents`, `/api/v1/documents/[id]`, `/api/v1/ops/*`
- PWA & SEO: `/manifest.webmanifest`, `/sw.js`, `/offline.html`, `/robots.txt`, `/sitemap.xml`

## Provisioning first staff user

New accounts created via `/auth` always receive `globalRole = USER` (`input: false` on signup). To promote an authorised operator in an isolated dev DB, run a deliberate SQL update on `"user"` setting `"globalRole" = 'ADMIN'` (or `'PROCUREMENT_STAFF'` / `'FULFILMENT_STAFF'`). Never expose a public role-upgrade endpoint.

## Starter documentation

Original starter pack files remain untouched inside `Buildogram-Store-Antigravity-Kit/` and copied to the workspace root under `docs/`, `.agents/rules/`, and `examples/`.
