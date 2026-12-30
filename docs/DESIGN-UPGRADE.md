# Competitor visual comparison & design upgrade record (2026-12-30)

## Honest visual comparison vs Indian construction competitors

| Dimension | Competitor patterns (`buildiyo.store`, `home-run.co`, `suppliable.in`, `buildingneeds.in`, `materialdepot.com`) | Buildogram.store BEFORE | Buildogram.store AFTER |
| --- | --- | --- | --- |
| Above-the-fold identity | Strong visual banner stating core promise + service zone + category photos | Bare search box + flat orange/black SVG cartoons | Compact dark-slate architectural blueprint banner with live PIN coverage, IS-grade/unit/freight trust markers, direct Quote & Browse CTAs + **photorealistic Cloudinary category tiles** |
| Category label wrapping (390 px) | Clean 3-column or padded wrapping without broken words | Broken English `break-all` (`J alli`, `R MC`, `Waterproofin g`, `Tile s`) | Fixed 3-col mobile / 4-col tablet / 6-col desktop grid with clean word wrapping (Tamil-only `break-words`) |
| Material discovery | Stage/vertical filters & instant stocked-vs-bulk separation | Flat 12-card wall with no filter | **Direct vs Quote/Bulk tabs** + **Construction Stage Finder** (`Foundation & RCC`, `Walls & Masonry`, `Waterproofing`, `Plumbing & Electrical`, `Tiles & Finishes`) |
| Product card polish | Large clean framed studio photo + strong typographic contrast | Tiny 74 px thumbnail + repetitive white box borders | Crisp editorial photo top on desktop (`168px` cover + grade & stock overlay badges), larger `100px` framed thumbnail on mobile, hover elevation, cleaner MOQ/step/freight row, `eager` load on first 6 cards (fixes blank lazy tiles) |
| First-time buyer trust | Explains ordering, quality verification & delivery steps | Jumped straight from cards to FAQ | Added **3-step Procurement Flow** (`Pick exact grade & site PIN → Authoritative price review → Tracked dispatch & receipts`) |
| Local Chennai relevance | Lists serviceable hubs/PINs visibly | Hidden inside header modal | Added interactive **one-tap Chennai PIN chips strip** switching live zone offers right from `/` |
| Footer | Rich structured multi-column dark footer with categories, tools, coverage & policies | 4 tiny inline orange links | Full **Deep Slate (`#0F172A`) multi-column footer** with brand info, materials, procurement tools, Chennai coverage, policies, `/llms.txt`, `/sitemap.xml`, and `buildogram.in` link |

## Referenced design skills & frameworks evaluation

| Source | Decision | What we applied |
| --- | --- | --- |
| **Hallmark** (`nutlope/hallmark`) | **Adopted principles** | Structural rhythm variation (not identical card grids stacked back-to-back), strict root semantic CSS tokens, zero AI-slop gradients, real browser screenshot gate |
| **Anthropic `frontend-design/SKILL.md`** | **Adopted principles** | Anchored visual language directly in Chennai civil engineering (blueprint grid, structural slate `#0F172A`, safety orange `#FC6E20`, drafting canvas `#F8FAFC`, tabular numerals) |
| **Astryx** (`astryx.atmeta.com`) | **Adopted principles** | Semantic tokens over hardcoded hexes in components, clean composable component islands (`CatalogFilterGrid`, `ZoneChipsStrip`, `SiteFooter`) |
| **Shadcn UI / Minimalist UI / Material 3** | **Adopted principles** | Crisp hairline borders, 44px+ touch ergonomics, clear tab/pill affordances, high WCAG 2.2 AA contrast |
| **GSAP** (`greensock/gsap-skills`) | **Skipped intentionally** | Avoids adding heavy JS animation runtime that threatens our mobile LCP/INP/JS budget; pure CSS `150–200ms` transitions respect `prefers-reduced-motion` |
| **SwiftUI / Expo Skills** | **Not applicable** | This is a Next.js App Router web PWA, not native iOS/Expo |
| **Industrial Brutalist** | **Skipped intentionally** | Too aggressive for Chennai homeowner buyers; architectural clarity + warm trust converts better |
