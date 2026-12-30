# Buildogram.store — Chennai Catalogue Gap Audit & Baseline

**Audit Date** • 2026-12-31  
**Baseline PIN** • `600089` (Porur / Manapakkam, Chennai West)  
**Languages Checked** • English (`en`) & Tamil (`ta`)  
**Scope** • Local development + isolated PostgreSQL schema (`catalogue_exp_dev`). **Zero writes to production Neon `public.*` tables and zero production deployment.**

---

## 1. Live Public Baseline Snapshot (`https://www.buildogram.store`)

Verified read-only on 2026-12-31:
- **Search Page (`/search`)**: `HTTP 200`, `247,338` bytes.
- **Active Products**: **22 families** across **12 categories**, **58 visible variants** (`isDemo: false`, RFQ / WhatsApp quote mode).
- **Old Hidden/Archived Rows**: `15` deactivated `isDemo: true` `sample-*` placeholders retained in DB for FK safety (`active: false`).
- **Media Baseline Problem Confirmed**:
  - `gen-cement.jpg` shared across **all 4** cement brands (UltraTech, Ramco, Dalmia, Chettinad)
  - `gen-steel.jpg` shared across **all 4** TMT brands (Tata Tiscon, JSW Neosteel, ARS Steel, Agni Steels)
  - `gen-aac.jpg` shared across **all 3** AAC brands (Renacon, BirlaNu Aerocon, UltraTech Xtralite)
  - `gen-waterproofing.jpg` shared across **both Dr. Fixit 101 Pidiproof LW+ and Asian Paints Apex** (cross-brand & cross-category error!)
  - `13` total generic studio images — **0 exact authorised Indian retail pack/brand photographs** on disk or licensed.
- **Search Shortcut Bug Confirmed**: `src/components/search-bar.tsx` quick chip `12mm Fe500D` does not match any active real TMT brand (all 4 active brands are `Fe550D` / `550SD`).
- **Pack Quantity Bug Confirmed**: `src/modules/pricing/domain/money.ts` checked `(qty - min) % step === 0` without enforcing **integer-only sealed packs** (`bag`, `can`, `pail`, `coil`, `carton`, `sheet`, `piece`, `nos`) or displaying **net pack totals** (e.g., `2 × 200 ml = 400 ml`, `2 × 10 L = 20 L`).

---

## 2. Category Gap Matrix (Baseline vs. Expansion Target)

| Category | Baseline Families | Baseline Variants | Key Verified Gaps Identified from 52-Queue Research |
| --- | ---: | ---: | --- |
| Cement | 4 | 4 | UltraTech Super (PPC), Ramco Supercrete (PPC), Maha OPC 53 (HD+) & Maha PPC, Zuari PPC & PowerShield, Coromandel King PPC, Priya OPC 53 (Maxload), ACC PPC Concrete+; resolve Dalmia DSP vs RCF Expert++ & Chettinad OPC 53 |
| TMT Steel | 4 | 16 | **ARS Steel Fe550D** missing `20/25/32 mm`; **ARS CRS Fe550D** (separate Corrosion-Resistant line, `8–32 mm`); **Suryadev Fe550D / CRS**, **iSTEEL XLS Fe550D**, **Sangam TMT**, **Arun Plus CRS**, **Vizag Steel (RINL)**, **SAIL TMT** |
| Sand & Aggregates | 3 | 6 | VSI M-Sand, cone dust / mixing dust, 55 mm aggregate, GSB, WMM (hold pending supplier specs & unit verification — no guessed density!) |
| AAC Blocks & Wall Panels | 3 | 10 | **Renacon AAC** `125 mm` block; separate **Renacon Wall Panels** (`50 mm`, `75 mm` — NOT masonry blocks!); **Porotherm** hollow clay blocks (`100/150/200 mm`) |
| Bricks & Concrete Blocks | 1 | 2 | **SLN Fly Ash Bricks** (`230×110×75 mm`, verify with supplier); hollow/solid concrete blocks quarantined pending dimension reconciliation |
| Ready-Mix Concrete | 1 | 4 | M10, M15, M40 design-mix grades (plant-supplied only; never competitor-branded service) |
| Waterproofing & Construction Chemicals | 1 | 3 | **Dr. Fixit 101 Pidiproof LW+** missing **`200 ml`, `10 L`, `50 L`**; **Ramco Hard Worker** `HW101` (integral waterproofing), `HW103` (2K coat), `HW201` (Tile Fix), `HW210` (Tile Grout), `HW211` (Epoxy Grout), `HW302` (Block Fix AAC), `HW305` (Eco Plaster), `HW401` (Micro Concrete), `HW402` (Anchoring Grout), `HW403` (Epoxy Bonding), `HW404` (SBR Bonding) |
| Plumbing | 1 | 3 | **Astral CPVC Pro** fittings (`90° Elbow`, `Tee`, `Coupler`, `Reducer`, `End Cap`, `Union` — separate from pipes) |
| Electrical | 1 | 3 | **Polycab Etira FR** (`1.5 mm² 90 m`, ID `54529`) & **Polycab Primma LF-FR** (`1.5 mm² 90 m`, ID `54691` — distinct lead-free line!) |
| Hardware & Door Fittings | 1 | 2 | **Godrej** SS 304 Tower Bolt (`100–300 mm`) & Plain Joint Butt Hinge (`75/100/125 mm`) |
| Finishes, Tiles, Paints & Prep | 2 | 5 | **Kajaria Eternity E-Shield** (`600×600 mm`, GVT); **Birla Opus One Pro Putty+Primer** (`4/10/20 kg`), **Calista Perfect Choice Primer**, **JSW Wall Putty** (cement & acrylic kept distinct!) |
| **New: Plywood & Boards** | 0 | 0 | **CenturyPly Sainik 710 BWP** (`8×4 ft`, IS 710, marine-grade — plywood kept separate from blockboard!) |
| **New: Power Tools** | 0 | 0 | **INGCO RH10506** (`1050 W, 26 mm SDS-Plus`), **INGCO RH150028** (`1500 W, 32 mm SDS-Plus, Anti-Vibration`) |

---

## 3. Photo Rights & Honest Fallback Policy

- Zero competitor-hosted images hotlinked or copied.
- Zero watermark removal or synthetic fake brand-pack lookalikes.
- **Manufacturer website visibility does NOT equal commercial redistribution permission.**
- All products without an explicit authorised retail pack photograph on disk are switched off shared cross-brand generic placeholders (`gen-cement.jpg`, `gen-steel.jpg`, `gen-aac.jpg`, `gen-waterproofing.jpg`) and rendered with an honest, clearly labelled **neutral pending-photo fallback** (`public/catalog/photo-pending.svg`) in preview + logged row-by-row inside `catalogue-importer/expansion/missing-media.csv`.

---

## 4. Source Permissions & Access Summary

| Source | Role | Automated Extraction Status | Notes |
| --- | --- | --- | --- |
| `buildingneeds.in` | Competitor research | `DISABLED` (read-only research facts only) | No written reuse/media license |
| `buildiyo.store` | Competitor research | `DISABLED` (read-only research facts only) | No written reuse/media license |
| `rajbuilding.solutions` | Local dealer lead | `DISABLED` (read-only research facts only) | No written reuse/media license |
| `anandhhardwares.in`, `dechta.com`, `suppliable.in`, `kumarhardware.com`, `sribalajihardwareagencies.co.in` | Local discovery leads | `DISABLED` (read-only leads) | Requires supplier agreements |
| Manufacturer datasheets (UltraTech, Ramco, Dalmia, Maha, Zuari, Coromandel, Priya, ARS, Suryadev, iSTEEL, Renacon, Wienerberger, Pidilite/Dr. Fixit, Birla Opus, JSW Paints, Astral, Polycab, Kajaria, CenturyPly, INGCO, Godrej) | `specification` (factual specs only) | Verified via public datasheet search | **No image reuse license assumed** |
| `infra.market` | Blocked competitor | `BLOCKED` | Terms prohibit automated scraping |
