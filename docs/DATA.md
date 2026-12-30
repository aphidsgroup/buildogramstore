# Relational data contract

Use migrations reviewed as SQL. Store instants in UTC and display IST. Store PIN codes as strings. Use opaque IDs and separate readable order references. Use decimal strings at API boundaries for precise quantities and monetary rates. Model final INR as integer paise with safe serialisation. Use database constraints as well as request validation.

| Group | Core records | Important constraints |
| --- | --- | --- |
| Identity | User, Session, Organisation, Membership, Site, SiteAccess | Unique membership, server-derived scope and site rights |
| Catalogue | Category, Brand, Product, Variant, Alias, Unit, Media | Unique SKU and locale slug, typed specification, base unit, precision and step |
| Supply | Supplier, Seller, Zone, ZonePIN, OfferRevision, Stock, Slot | Seller and supplier may differ. Enforce one applicable commercial rule per context or explicit priority |
| Purchasing | Cart, CartLine, QuoteRequest, RequestLine, SupplierBid, CustomerQuote, QuoteRevision, QuoteLine | Unique revision number per quote, separate bid visibility, expiry and immutable issued revisions |
| Orders | Order, OrderLine, Charge, StockMovement, Delivery, DeliveryLine, Discrepancy | One accepted order per quote revision, immutable accepted amounts, address and SKU snapshots |
| Records | Document, DocumentLink, PaymentRecord, AuditEvent, IdempotencyRecord, OutboxEvent | Owner and purpose required, unique provider reference where present, unique scoped idempotency key |

## Database invariants

- Use composite ownership constraints or equivalent enforced checks to prevent linking an order to another tenant's site or document. Index organisation, site, state and created time. Test list, detail and export isolation.
- Make quantities positive with explicit scale. Use exact decimals for pricing calculations. Store rates, discounts, tax basis, per-charge tax amounts, rule version and final rounded amounts. Model unknown charges separately from zero.
- For tracked stock require nonnegative available quantity. Within a transaction decrement with a conditional update and check affected rows. Lock multiple rows in a consistent order. Release cancelled allocations exactly once. Unconfirmed supplier availability stays quote-only.
- Lock quote aggregate and its latest revision on acceptance. Persist accepted order reference under a unique constraint. Reject superseded, expired, previously rejected or wrong-site revisions.
- Record order history and adjustments instead of editing accepted snapshots. Preserve physical receipt measurements independently of billed quantity. Keep any variance in a review state.
- Use explicit archival and retention policy. Avoid deleting historical orders by cascading catalogue changes. Treat customer documents and addresses as sensitive. Seed only fictional tagged fixtures.

Before coding, append an entity relationship diagram and migration sequence for this repository. After schema changes update this contract in the same change.

## Entity relationship diagram

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ Account : links
    User ||--o{ Membership : joins
    Organisation ||--o{ Membership : contains
    Organisation ||--o{ Site : owns
    Site ||--o{ SiteAccess : grants
    User ||--o{ SiteAccess : holds

    Category ||--o{ Product : groups
    Brand ||--o{ Product : manufactures
    Product ||--o{ Variant : defines
    Product ||--o{ ProductAlias : indexed_by
    Variant ||--o{ OfferRevision : priced_by
    Variant ||--o{ StockItem : tracked_in

    Seller ||--o{ OfferRevision : sells
    Supplier ||--o{ OfferRevision : supplies
    Zone ||--o{ ZonePin : covers
    Zone ||--o{ OfferRevision : scopes
    Zone ||--o{ DeliverySlot : schedules

    Organisation ||--o{ Cart : owns
    Site ||--o{ Cart : targets
    Cart ||--o{ CartLine : contains
    Variant ||--o{ CartLine : references

    Organisation ||--o{ QuoteRequest : submits
    Site ||--o{ QuoteRequest : delivers_to
    QuoteRequest ||--o{ RequestLine : lists
    QuoteRequest ||--o{ SupplierBid : receives
    QuoteRequest ||--o{ CustomerQuote : produces
    CustomerQuote ||--o{ QuoteRevision : versions
    QuoteRevision ||--o{ QuoteLine : prices

    Organisation ||--o{ Order : places
    Site ||--o{ Order : delivers_to
    QuoteRevision |o--o| Order : accepted_as
    Order ||--o{ OrderLine : snapshots
    Order ||--o{ OrderCharge : itemises
    Order ||--o{ Delivery : dispatches
    Delivery ||--o{ DeliveryLine : receives
    Order ||--o{ PaymentRecord : tracks
    Order ||--o{ Discrepancy : records
    Variant ||--o{ StockMovement : logs

    Document ||--o{ DocumentLink : attaches
    Organisation ||--o{ IdempotencyRecord : scopes
```

## Migration sequence

1. `0001_init_core` — Better Auth tables (`user`, `session`, `account`, `verification`), organisations, memberships, sites, site access, categories, brands, products, variants, aliases, media, sellers, suppliers, zones, zone PINs, delivery slots, offers, stock items, carts, quote requests, supplier bids, customer quotes, revisions, orders, order lines, charges, stock movements, deliveries, discrepancies, payments, documents, audit events, idempotency records, and outbox events. Includes `pg_trgm` extension attempt (guarded fallback), unique constraints, non-negative stock check constraints, and ownership indexes.
2. Future migrations follow **expand → backfill → switch → verify → retire** discipline with SQL reviewed prior to execution.

