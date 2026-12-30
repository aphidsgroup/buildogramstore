# Interfaces and failure behaviour

Use typed contracts and a single source of business logic. Keep UI-internal queries server-side where possible. Expose only the required endpoints under /api/v1. Base example names may be adjusted with a recorded mapping.

| Operation | Inputs | Required outcome |
| --- | --- | --- |
| GET /catalog | query, filters, locale, cursor | Public products and variants, no private bids |
| POST /availability | PIN or authorised site, variant IDs | Eligibility, unit, minimum, delivery type and expiry |
| POST /cart/review | site, quantities, chosen offers | Authoritative groups, totals, missing terms, review ID and expiry |
| POST /orders | review ID, site, fulfilment selection, allowed payment method | Idempotent order or explicit conflict |
| POST /rfqs | site, item list, optional approved document IDs | Traceable request reference |
| POST /quotes/{id}/accept | revision, site, confirmed terms ID | Exactly one authorised order |
| GET /orders/{id} | authenticated membership | Role-safe timeline and receipt quantities |
| POST /ops/quotes/{id}/revisions | authorised offer and charges | New immutable revision |
| POST /ops/orders/{id}/deliveries | movement reference and line quantities | Audited receipt or discrepancy |
| POST /media/intents | purpose, owner, expected size/type | Scoped signed upload permission |
| GET /documents/{id} | verified ownership, link and purpose | Protected download with private cache policy |

Use Idempotency-Key for all consequential writes, including staff actions. Use a version field or If-Match to prevent stale staff updates. Accept no client-calculated authoritative amounts. Require server session checks on every object. Deny cross-tenant access without disclosing sensitive records.

Stable error codes include PRICE_CHANGED, QUOTE_EXPIRED, INVALID_INCREMENT, OUT_OF_STOCK, SITE_UNSUPPORTED, SLOT_UNAVAILABLE, ALREADY_PROCESSED and UPLOAD_DISABLED. Return safe field errors, status and request ID. Provide a new review on changed pricing. Apply 401, 403 or 404 as appropriate, 409 for stale or conflicting commitments, 422 for invalid input and 429 for rate limits. Never log raw request bodies or bearer tokens.

Future integration events include material.requested.v1, order.placed.v1 and delivery.received.v1. Require a unique event ID, occurrence time, schema version and authorised project mapping. Use redacted references. Transmit nothing until the receiving system and permissions are configured.
