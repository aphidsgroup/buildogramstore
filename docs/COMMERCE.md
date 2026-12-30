# Pricing, units and state transitions

## Exact purchase terms

For each line determine site, seller, variant, unit, minimum order quantity, increment, price slab, active revision, tax basis, availability and delivery eligibility. Validate the allowed quantity range and step against the offer. Express is an option only if a site, slot and product qualify.

Store base amounts as exact decimals. In an exclusive-tax fixture calculate line net from quantity × rate less applicable discount. Round money half-up to paise at the agreed line or charge boundary. Apply the configured tax to each taxable amount. Sum rounded net and tax entries into the order total. Inclusive rules extract tax without charging it twice. Allocate shared discounts once, with a deterministic residual-paise rule. Track freight, loading, unloading, pumping and other charges explicitly. An unresolved payable component forces RFQ. Have finance validate real tax rules, invoice issuer and rounding before launch.

Use kg ↔ metric tonnes only at 1,000 kg per tonne. A per-bar sale needs verified length and mass. A bag is a product-specific size. CFT, m³, load, piece and box are distinct. A load needs a stated capacity and basis. An estimated theoretical mass cannot replace measured billing weight. If final measured weight may change the amount, define a consent and reconciliation workflow or sell by manual quote only.

## Workflows

- Basket → priced review → explicit submission → one persisted order. Show the final seller and all fees. Reprice any modified cart or site. New total requires review. A mixed cart has separate direct and RFQ groups. Committing one keeps the other intact.
- RFQ draft → submitted → under review → offer issued → accepted, declined or expired. New revision supersedes prior revision. Require approval of the current complete terms. Supplier costs remain confidential. Respect valid locked quotes according to terms. Withdraw and reissue when fulfilment is impossible. Never silently reprice an accepted offer.
- Order placed → confirmed → scheduled → dispatched → partially delivered → delivered → closed. Permit an authorised full-delivery transition without partial. Log each delivery line. Shortage, damage and cancellation requests follow explicit review and correction. Never automatically cancel quantities already delivered.
- Payment is tracked separately as unpaid, pending, paid, failed or refunded with evidence. COD starts unpaid. A browser redirect cannot mark an order paid. Reorder copies only desired variants and quantities, then recalculates all terms.

## Submission safety

For each command scope the idempotency key by actor, workspace and operation. Bind it to a canonical request digest. Reuse the previous result on exact replay, reject changed payloads on key reuse. Commit order, stock mutation, history and idempotency result together. Resolve uncertain network outcomes by checking the original command before retry. Never replay commercial writes from a service worker. Record commercial changes in the audit log.
