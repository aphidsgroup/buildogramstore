# ADR 0001 • One application and one transactional database

Status — proposed for a new repository.

A small team must keep pricing, quotes, stock and orders consistent during retries. A modular monolith keeps these writes in one PostgreSQL transaction, avoids an extra network hop and fits the existing Buildogram technology background. Module contracts and integration tests make future extraction possible.

Use server-rendered public pages for fast discovery. Keep interactions local and limit client script. Installability and a local list support intermittent site connections. Commercial commitments require a current server check.

Trade-offs include a shared release cycle, a single primary database and deliberate cache boundaries. Revisit only after profiling shows contention, independent scaling or operational isolation requirements. Start with vendor fulfilment and a manual order queue. The decision on live seller identity and settlement remains open.

Before coding, append the selected version matrix, current compatibility checks, implementation date, owner and deviations. Record subsequent decisions in numbered documents with context, options, choice, costs and reversal path.

## Selected version matrix (verified 2026-12-29)

- **Workspace runtime**: Node.js `v20.19.2`, pnpm `10.11.0`, Git available.
- **Framework**: `next@16.5.3` (`node >=20.9.0`), `react@19.3.1`, `react-dom@19.3.1`, TypeScript strict mode (`typescript@5.x`).
  - Deviation / note for Next.js 16: `middleware.ts` is replaced by `proxy.ts` exporting `proxy()`. Images allowlist strictly configured via `remotePatterns`.
- **Styling & UI**: `tailwindcss@4.3.5` with `@tailwindcss/postcss@4.3.5` and CSS custom properties grounded in `buildogram.in`, `lucide-react@1.96.0` (lightweight SVG icons, tree-shaken).
- **Database & ORM**: `prisma@6.19.3` + `@prisma/client@6.19.3` (`node >=18.18`) with `pg@8.23.1`.
  - Why Prisma 6.19.3 instead of Prisma 7/8: npm registry currently shows `prisma@8.0.1` alongside `@prisma/client@7.10.1`, creating a major-version mismatch, and `better-auth@1.7.32` explicitly peers on `prisma: ^5.0.0 || ^6.0.0 || ^7.0.0`. Prisma 6.19.3 supports Neon's pooled `DATABASE_URL` + unpooled `DIRECT_URL` directly inside `schema.prisma`, stable interactive `$transaction`, and zero breaking adapter churn.
- **Auth**: `better-auth@1.7.32` with `@better-auth/prisma-adapter` and `nextCookies()` plugin (`zod@^4.6.6` peer aligned).
- **Validation & Exact Math**: `zod@4.6.7`, `decimal.js@10.6.0` (no binary float money arithmetic; final INR in integer paise).
- **Media**: `cloudinary@2.12.1` (server-side signed uploads only; private BOQs/certificates gated and disabled unless restricted delivery & scanning verified).
- **Testing**: `vitest@3.2.7` (selected because Vitest 5.x requires Node `>=22.12.0`, whereas this workspace runs Node `20.19.2`), `@playwright/test@1.66.1`, `@axe-core/playwright@4.14.1`, `tsx@4.23.16`.
- **Brand extraction**: Directly verified from `https://www.buildogram.in/` (`logo-main.png`, `#FC6E20` primary orange, `#0F172A` deep slate ink, `Space Grotesk` + `Be Vietnam Pro`).
- **Owner / Implementation date**: Buildogram.store principal build, started 2026-12-29.
- **Workspace layout**: App scaffolded cleanly at workspace root (`D:\Buildogram Store Web\`). Original archive folder `Buildogram-Store-Antigravity-Kit/` kept untouched.

