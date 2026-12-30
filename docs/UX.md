# Storefront and interaction design

## First screen at 390 × 844

Keep the upper bar compact. Place the authentic mark at left and the selected site or PIN with an edit control alongside it. Use a full-width search box below. Present a compact category grid with consistent isolated product photographs. Show at least one useful quick-add or saved-list action above the bottom navigation. Prioritise recently purchased items for returning buyers and common materials for new visitors. Avoid hiding products behind promotions.

Use a light canvas, high-contrast text, restrained dividers, approved Buildogram accent, tabular prices and one clear primary action per context. Sample the parent brand and save token provenance. Provisional fallback only is ink #17242D, white #FFFFFF, background #F5F7F8 and action #07594E. Keep 16 px body text, 44 px or larger tap targets and visible focus. Validate WCAG 2.2 AA, text zoom, safe areas and long Tamil words.

### Verified Buildogram Brand Tokens (from `https://www.buildogram.in/`, 2026-12-29)

| Token | Value | Provenance / Accessibility note |
| --- | --- | --- |
| `--brand-orange` | `#FC6E20` | Exact primary accent from `buildogram.in` (logo blocks, highlights, active indicators). Contrast vs `#0F172A` = 6.0:1 (AA pass). |
| `--brand-orange-soft` | `#FFF1E8` | Tinted surface for highlights, active pills, selected category states. |
| `--brand-orange-action` | `#C2410C` | Accessible darkened orange for white-text primary CTA buttons (contrast vs `#FFFFFF` = 5.18:1, WCAG 2.2 AA pass). Hover `#9A3412`. |
| `--ink` | `#0F172A` | Exact `--secondary` from `buildogram.in`. Primary headings, prices, high-stakes confirm buttons. |
| `--text` | `#334155` | Body text (contrast vs `#FFFFFF` = 10.3:1). |
| `--text-muted` | `#64748B` | Labels, metadata, units (contrast vs `#FFFFFF` = 4.76:1, AA pass). |
| `--canvas` | `#F8FAFC` | Main app background (`buildogram.in --bg`). |
| `--surface` | `#FFFFFF` | Cards, sticky header, bottom nav, sheets. |
| `--surface-subtle` | `#F1F5F9` | Input wells, spec chips, image frames. |
| `--border` | `#E2E8F0` | Hairline structural dividers. |
| `--success` | `#047857` | Darkened accessible emerald (contrast vs white = 5.48:1) for persisted confirmations & delivered states. |
| `--warning` | `#B45309` | Darkened accessible amber for price-change/pending-quote states. |
| `--error` | `#B91C1C` | Darkened accessible crimson for validation errors, out-of-stock, unsupported PINs. |
| `--info` | `#1D4ED8` | Accessible blue for scheduled/dispatched states. |
| Font Display | `Space Grotesk` | Self-hosted via `next/font/google`, headings, numerals (`tabular-nums`). |
| Font Body | `Be Vietnam Pro` | Self-hosted via `next/font/google`, body & UI copy. |
| Font Tamil | `Noto Sans Tamil` | Loaded on `/ta` routes so English initial payload stays under budget. |
| Logo | `public/brand/logo-main.png` + crisp vector blueprint `B` SVG mark | Extracted from `buildogram.in/logo-main.png`; vector mark used in compact mobile bar and PWA icons. |

| Surface | Required behaviour |
| --- | --- |
| /, /categories, /c/[slug] | PIN-aware service status, category grid, applied filters and scroll restoration |
| /search | Predictive results, spelling suggestions, unit matching, exact SKU first, clear all and request missing item |
| /p/[slug] | Image, brand, specification, unit, MOQ, increment, price basis, available slot, certificates if available, editable quantity and one sticky action |
| /cart, /checkout | Separate seller or slot groups, editable units, price changes, address, cost breakdown and final review |
| /quotes and /quotes/[id] | Manual BOQ lines, optional attachment, submitted status, latest revision, prior versions and expiry |
| /orders and /orders/[id] | History, order timeline, quantities, discrepancies, protected documents and reorder |
| /account, /sites | Session, site management, language, local draft controls, privacy and sign out |
| /ops | Separate role-protected queue, filters, bulk edits, preview, confirmations and audit trails |

Prefix public Tamil pages with /ta and keep one stable English URL per page. Persist UI language across navigation. Private pages may use the account locale. Bottom tabs are Home, Categories, Orders, Cart, Account. Place Quotes in Orders and give it a direct link from RFQ screens. When editing quantities, avoid stacking a fixed button across the keyboard or navigation.

## Search examples

- “12mm Fe500D”, “12 mm rod” and “12மிமீ கம்பி” should reach matching steel. Never silently substitute a different grade.
- “jalli”, “jelly”, “ஜல்லி” and “20mm aggregate” should reach aggregates. Keep 20 mm distinct from 40 mm.
- Match “msand”, “m sand” and “M-Sand”. Keep P-sand distinct. Include translation review with a Tamil-speaking operator.

## Every screen

Design pending, loaded, empty, partial, offline, permission denied, error and retry states. Never show a green confirmation until persisted. Preserve typed fields on failure. Announce cart updates accessibly. Test back, refresh, deep links, expired sessions, form dismissal, hardware keyboard and screen readers. Use licensed imagery or original assets, with neutral category art as an explicit development fallback.
