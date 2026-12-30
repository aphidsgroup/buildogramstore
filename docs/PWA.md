# Installability, speed and offline contract

The first visit must work as an ordinary website. Use HTTPS in production, a stable manifest ID and scope, start URL, standalone display, theme and background colours, regular 192 and 512 icons, separate maskable icons, Apple touch icon and shortcuts to search, orders and cart. Use verified artwork. Offer install after a useful action where supported. Provide brief iOS Add to Home Screen guidance and keep dismissal persistent. Never block shopping on installation.

## Service worker policy

| Resource | Strategy |
| --- | --- |
| Versioned static CSS, scripts, icons and self-hosted fonts | Cache first with version cleanup, limited precache and rollback plan |
| Explicitly allowlisted public product thumbnails | Bounded cache with maximum age, count and versioned URLs |
| Public HTML navigation | Network, then a minimal self-contained offline page on failure |
| RSC payloads, API, auth, price, account, staff, media signatures and documents | Network only and no service-worker caching |
| Writes, order acceptance, payment and RFQ submission | Online user confirmation only, no background replay |

Default unmatched requests to network. Never store private responses in public CDN caches. Skip cross-origin media unless explicitly public and allowlisted. Cache an offline page with local assets that can read a minimal device draft. Do not store addresses, private prices, BOQs, secrets or identity in this draft. Keep only product and variant IDs, non-sensitive display names, units and desired quantities. Explain shared-device risk, allow deletion and expire old drafts. Clear on logout and account change. Recheck current terms on reconnect.

Serve the worker script with update-friendly headers. Detect waiting updates, prompt at a safe moment, save non-sensitive work and activate only when checkout is idle. Test two open tabs and an old app version. Keep previous assets available through rollout. Provide a documented cleanup worker or recovery route for a broken release.

## Performance acceptance

- Field target at p75 separately for mobile and desktop is LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1. Collect privacy-conscious field measurements after launch.
- Proposed lab budgets for each of home, category and product are ≤180 KiB compressed client JS and ≤650 KiB initial total transfer including images, plus median Lighthouse mobile performance ≥90. Measure on a production build in five clean mobile runs under a recorded fixed network and CPU profile. Include deferred transfers triggered by initial rendering. Record cold and warm results separately. Do not present lab proxies as field INP.
- Reserve image dimensions. Use small responsive Cloudinary images and one optimisation pipeline. Preload only the true LCP candidate. Lazy-load long lists, noncritical features, admin tools and calculators. Avoid fetching all routes on a grid. Limit Tamil and English font payloads to the active locale.
- Test cold database wake-up separately from warm application response. Co-locate the app and database where supported. Check query counts and indexes, and inspect client bundle reports. Document any missed budget, impact, proposed fix and date for reassessment.
