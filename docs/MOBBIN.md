# Mobbin MCP design workflow

The owner will connect Mobbin MCP in Antigravity. [Official overview](https://docs.mobbin.com/overview). Use only the connected, authorised tools. Discover capabilities instead of assuming method names. Mobbin is for research and review only. Never add it as a runtime dependency, copy its screenshots into the storefront, or send secrets, customer data or private code to it.

## Before UI code

Run one small reference search to confirm access. Study relevant complete sequences on mobile and desktop. Use the best available apps, for example Blinkit, Zepto, Swiggy Instamart, BigBasket, IKEA, Amazon Business, Home Depot or comparable commerce products. These are search leads, not claims about library coverage. When a feature is absent use the nearest interaction and record how it differs.

| Buyer task | Look for in Mobbin | Buildogram decision to resolve |
| --- | --- | --- |
| Change job site | Address selector, saved location, unavailable delivery | What happens to a priced basket after a PIN change? |
| Find an exact item | Autocomplete, suggestions, category filters | Do grade and diameter remain distinct from brand? |
| Order in volume | Product list, steppers, unit selector, bulk rates | Can a user type 250 bags without tapping 250 times? |
| Compare products | Product detail, specs and comparison tables | Are total delivered amount and tax basis comparable? |
| Request a quote | Multi-item form, upload, save and resume | Is a missing rate clearly represented? |
| Review mixed cart | Split shipments, price change alerts, fee summary | Can the buyer tell what is being ordered now? |
| Confirm delivery | Slot selector, address, review and confirmation | Can a buyer catch wrong site or wrong unit before committing? |
| Receive and reorder | Timeline, partial delivery, return and buy again | Is outstanding quantity clear? |
| Operations | Desktop queues, editable tables, responsive filters | Can staff review a supplier response and issue a revision safely? |

Write a dated evidence table here with task, source app, platform, link or screen ID when provided, observable behaviour, choice and limitation. Record unavailable flows honestly. Collect enough examples to compare alternatives for discovery, quantity entry and checkout. No design-by-averaging.

## Original concepts and critique

Sketch two alternative small-screen flows. A starts with search and category tiles. B starts with the current job site, recent list and fast reorder. Compare new and returning buyers by taps, scroll, error prevention, one-handed reach, legibility, asset cost and accessibility. Choose one baseline and record why. Document navigation, component variants, interaction states and design tokens in UX.md before building the screens.

Revisit Mobbin for checkout and fulfilment before final UI sign-off. Compare rendered screens at 360, 390 and 1440 px with the relevant interactions. Fix the three most important usability issues found and document before/after evidence. Do not force cosmetic changes where there is no issue.

If the connection is unavailable, record what failed, use public reference flows and continue the independent work. Keep the Mobbin review open in STATUS.md and retry when connected. Never imply a Mobbin search succeeded without returned results.

## Current session status (2026-12-30)

> **Status: CONNECTED & VERIFIED** — Live Mobbin MCP searches executed across iOS and Web references. Real screens were opened and visually inspected before recording observations below.

### Evidence table (verified via live Mobbin MCP, 2026-12-30)

| Task | Source app | Platform | Reference link | Observation | Buildogram adaptation & limitation |
| --- | --- | --- | --- | --- | --- |
| Delivery address & quick discovery | Blinkit | iOS | [Blinkit home](https://mobbin.com/screens/70f5e5ae-ca30-40eb-a529-e7d597bfc00b?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp) | Location selector sits directly above full-width search bar; cards show compact unit chips (`1 ltr`, `200 g`) and explicit multi-option indicator (`2 options`) inside the add area. | Kept PIN selector + full-width search right at top; kept unit chips & variant count (`2 sizes`, `3 sizes`) visible before opening PDP. *Limitation:* Blinkit uses 11-min promise — intentionally NOT adopted until slots are verified. |
| Address prompt inside cart | Swiggy | iOS | [Swiggy cart](https://mobbin.com/screens/0785f7ed-c670-4788-93e1-8d6042b72f2f?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp) | When no delivery location is set, Swiggy puts explicit `Add Address` / `Select Address` actions directly beside the bottom checkout affordance so users never hit a dead end. | Updated `/cart` Direct Order footer to show direct `Sign in to check site rates` or `Add delivery site to review fees` CTA when no site is selected. |
| Multi-group split carts | Amazon Shopping | iOS | [Amazon split cart](https://mobbin.com/screens/c1e802cc-96bb-4144-997c-bcd6391b3c7f?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp) | Separates independent fulfilment baskets with separate subtotals, destination headers, and dedicated CTA button per group. | Validates our `/cart` split between **Direct Order • Ready to Review** and **Quote Request • Rates Required**, preventing unpriced items from summing as ₹0. |
| Mobile PDP buying order | Shipt | iOS | [Shipt checkout flow](https://mobbin.com/flows/22f88343-377c-4595-841f-9f610e5b82fa?tab=screens&utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp) | PDP places unit/price and primary CTA above detailed product information and tabs, minimizing thumb travel. | **Reordered mobile PDP** (`order-1 lg:order-2` on purchase box) so buyers see title, variant selector, price, direct quantity input, and Add/Quote CTA immediately before spec tables. |
| Operations queue table | Programa | Web | [Programa orders](https://mobbin.com/screens/778d404b-f903-4318-95a7-f59afe5eafe7?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp) | Crisp structured table (`Number \| Supplier \| Project \| Dates \| Amount \| Status`) with clean borders and right-aligned action. | Upgraded `/ops` Recent Orders from stacked cards to a clean responsive horizontal-scroll table with explicit `Reference`, `SKU & Qty`, `Status`, and right-aligned receipt action. |

### Design critique corrections applied (2026-12-30)

1. **Mobile PDP thumb-reach** ([product-detail-client.tsx](file:///D:/Buildogram%20Store%20Web/src/components/product-detail-client.tsx)): Moved title, variant selector, price/freight block, direct numeric quantity input, and primary Add/Quote button ABOVE specifications on mobile while preserving the 2-column sticky desktop layout.
2. **Cart dead-end prevention** ([cart/page.tsx](file:///D:/Buildogram%20Store%20Web/src/app/cart/page.tsx)): Replaced passive disabled-feel review button when unauthenticated or missing a saved site with direct actionable `Sign in to check site rates` / `Add delivery site to review fees` CTAs.
3. **Ops orders table clarity** ([ops-client.tsx](file:///D:/Buildogram%20Store%20Web/src/components/ops-client.tsx)): Upgraded operations orders queue to a scannable tabular layout matching desktop procurement conventions.
4. **Final accessibility fix** ([app-shell.tsx](file:///D:/Buildogram%20Store%20Web/src/components/app-shell.tsx)): Removed mismatched `aria-label` on logo link so visible text matches accessible name (targeting 0 axe violations on both mobile and desktop).

### Two original 390 × 844 px flow comparisons

- **Concept A — Discovery-first (new homeowner / first visit)**:
  1. Compact top bar: Buildogram mark (left) + site/PIN selector pill (right, e.g. `600089 · Porur ▾`).
  2. Full-width search bar (`Search "12mm Fe500D", cement, ஜல்லி…`) with instant dropdown autocomplete.
  3. 4-column compact category tile grid (Cement, TMT Steel, M-Sand & P-Sand, Aggregates, Blocks, RMC, Waterproofing, Plumbing, Electrical, Hardware, Finishes).
  4. Quick-order popular materials strip with grade, unit, MOQ, price basis, and direct numeric quantity input / Add or Request Quote action.
  - *Strengths*: Zero-confusion for first-time buyers, 2 taps to any category, 1 tap to search, light asset payload.
  - *Weakness*: Returning contractors reordering the same 5 materials need 1 extra scroll unless a compact "Order again" row surfaces when logged in.

- **Concept B — Job-site & reorder-first (contractor / engineer)**:
  1. Large job-site switcher banner at top with delivery slot summary.
  2. "Recent orders & saved lists" horizontal rail above the fold.
  3. Direct SKU/BOQ quick-entry rows below.
  4. Category grid pushed below the fold.
  - *Strengths*: Ultra-fast for repeat buyers with existing order history.
  - *Weakness*: Wastes above-the-fold space for guests/new buyers with empty history; harder to discover categories on first load.

### Chosen baseline: Adaptive Concept A (with compact Concept B strip for returning buyers)

We adopt **Concept A** as the canonical mobile layout because it serves both guests (straight into shopping with search + categories + quick-add cards above the fold) and returning authenticated buyers (injecting a single compact **"Reorder for [Site]"** horizontal rail right under search only when prior orders exist!). This keeps taps minimal (2–3 taps to add or quote `12mm Fe500D`), prevents wrong-unit/wrong-site errors via explicit pinned site + unit chips, supports long Tamil labels via wrapping-safe horizontal rhythm, and keeps initial mobile payload tiny.

### Key UX decisions resolved before coding
1. **Direct bulk quantity entry**: Every product card (in quick-add mode) and PDP uses an editable `<input inputMode="decimal">` flanked by `−` / `+` steppers that step by `increment`. Typing `250` bags works in one focus + type; invalid increments show inline error right below the input and disable submit until corrected.
2. **PIN change with active cart**: Switching PIN checks every cart line against the new zone. Incompatible offers are flagged clearly inside a confirmation sheet ("2 items need re-pricing or are unavailable in 600041") — never silently dropped or kept with stale prices.
3. **Mixed cart separation**: Direct-priced items and RFQ items render as visually distinct, independently actionable groups ("Direct Order · Ready to Confirm" vs "Quote Request · Rates Required") with separate primary CTAs. Unpriced items are NEVER summed as ₹0.
4. **Sticky CTA & keyboard safety**: Bottom navigation and sticky PDP action bars sit cleanly respecting `env(safe-area-inset-bottom)`. Editing a quantity input hides secondary floating bars where needed so touch keyboards never cover the submit action.

