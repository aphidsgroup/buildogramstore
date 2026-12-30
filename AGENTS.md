# Buildogram.store workspace rules

Read docs/STATUS.md and docs/PLAN.md before every task. On the first implementation read the master prompt and all design records. For later tasks read the relevant contracts before editing. Product scope and tests live in the repository. When instructions change, update affected records and the decision log.

- Use the connected Mobbin MCP per docs/MOBBIN.md for design research before UI implementation and final review. Record actual evidence and pending gaps.
- Preserve the user's work. Inspect Git status and project instructions before changes. Avoid resets, force pushes and overwriting other Buildogram projects. Never create or deploy cloud resources by default.
- Use strict TypeScript and a pinned package manager. Keep UI small. Keep business rules deterministic and testable, separate from framework and SDK code. Expose only role-safe view models.
- Server validates identity, site membership, prices, units, quotes, service zones, tax rules and inventory. Every checkout or acceptance is transactional and retry-safe. No money calculations with binary floats.
- Never cache sensitive pages, personal documents or live trade terms in a service worker. Never silently retry a commercial action in the background.
- Use isolated databases and fictional fixtures. Never point seed, test, reset or preview scripts at a live database. No secret values in commits, docs, logs or client code.
- Work one accepted slice at a time. Keep the whole product goal. Continue available work when credentials are absent. Clearly isolate unsupported production features.
- Do not add a dependency without a concrete purpose. Verify current documentation before using version-specific APIs. Record material changes in docs/decisions.
- Before reporting completion run applicable tests and inspect the UI. Report unrun checks and failures. Update docs/STATUS.md with the next exact step, touched paths, evidence and blockers. Never mark a task complete on visual appearance alone.
