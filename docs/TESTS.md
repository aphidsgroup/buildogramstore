# Release acceptance tests

Use Vitest for deterministic logic, a disposable real PostgreSQL database for integration, Playwright for flows, axe and manual keyboard checks for accessibility. Test the built app, including a separate service-worker-enabled suite. Use examples/pricing-cases.json as synthetic inputs only.

| ID | Scenario | Pass condition |
| --- | --- | --- |
| B01 | Enter supported PIN, search 12mm Fe500D, open result, back | Exact grade and diameter, filters and scroll preserved |
| B02 | Unsupported PIN, site switch or expired stock | No unsupported promise or stale offer survives |
| B03 | Type large quantity, negative, partial bag, invalid increment | Valid typing works. Invalid amounts rejected on both sides |
| B04 | Mixed priced and RFQ basket | No missing price treated as zero. Only selected group commits |
| B05 | Price changes after review, including freight | Explicit new review required before order |
| B06 | Double tap, timeout after commit, same-key retry | One order, one stock change and same reference |
| B07 | Two buyers request final available unit concurrently | One winner, no negative stock |
| B08 | Staff issues revision while buyer accepts old terms | Only latest valid revision may be accepted once |
| B09 | Direct request for another tenant's quote or document | Denied across page, API, media, export and cache |
| B10 | Dispatch 60 of 100 and later 40 | History retains both movements. No duplicate or over-receipt |
| B11 | BOQ uploads disabled or fail verification | Manual RFQ works. No public file or fake success |
| B12 | Log out on shared phone and sign in as buyer B | No buyer A history, drafts, pricing or documents |
| B13 | Drop network while editing list and reconnect | Minimal draft survives. Nothing auto-submits |
| B14 | Update worker during checkout with two tabs | No forced reload, lost order or stale asset loop |
| B15 | Invalid auth, missing provider secrets, failed delivery | Explicit actionable outcome. No development bypass in production |
| B16 | English and Tamil, zoom 200%, long product names | Accessible controls, readable units and no hidden CTA |
| B17 | Import CSV with duplicate SKU, invalid amount or formula | Preview errors before changes, no partial silent writes |
| B18 | COD order and subsequent cancellation | Payment starts unpaid. Reserved quantity released once |
| B19 | Reorder to a different site | Current eligibility, prices, minimums and fees checked again |
| B20 | Production-mode demo guard | Fixtures, demo credentials and unverified offers unavailable |

Inspect 320, 360, 390, 430, 768, 1024 and 1440 px. Cover Chromium, WebKit and Firefox. Verify installed behaviour on actual Android Chrome and iOS Safari where accessible. Report emulation separately and leave missing physical checks pending. Save sanitised evidence under docs/qa, including build ID, environment, run time, exact commands, failures, route metrics and screenshots. Do not commit captured personal data.
