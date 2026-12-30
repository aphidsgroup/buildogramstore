# Delivery and recovery

## Environments and CI

Separate local, CI, preview and production. Require an explicit isolated database allowlist for migrations and test fixtures. Do not attach preview builds to live data. Keep preview indexing disabled. Run frozen install, schema validation, generation, lint, strict typecheck, unit tests, isolated migration and integration tests, production build, browser checks and performance budgets. Record exact commands in README. Do not auto-apply production migrations during application startup or preview build.

## Before release

- Confirm legal seller, valid prices, service zones, realistic slots, applicable taxes, freight rules, dispute and cancellation policies, support channel, access roles and provider secrets.
- Verify a clean deployment, real-device installation, no demo fixtures, private documents and production feature flags. Establish backups, retention and a tested restore path. Document actual recovery targets agreed by the owner.
- Log anonymised request IDs and timings. Alert on failed checkouts, document access errors, repeated stock conflicts, unusual quote failures, database capacity and missing delivery updates. Never send buyer data to generic analytics.

## Change and rollback

Use expand → backfill → switch → verify → retire migrations across releases. Test on synthetic or authorised sanitised data. Preserve the previous deployable artifact and compatible worker assets. For a live ordering incident, suspend affected writes, reconcile committed references, roll back compatible application code and verify checkout before re-enabling. Use forward-fix migrations where reversal would lose data. Restore a backup into a separate target and reconcile orders before any cutover. Never blindly replay financial operations. All production actions require separate authorisation.
