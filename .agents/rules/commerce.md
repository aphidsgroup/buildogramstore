---
trigger: glob
globs: "**/commerce/**, **/pricing/**, **/orders/**, **/quotes/**, **/inventory/**, **/checkout/**, **/prisma/**"
description: "Commercial correctness, tenant isolation and safe migrations"
---
Read docs/COMMERCE.md, docs/DATA.md and docs/API.md. Add PostgreSQL transaction tests for changes to inventory, order or quote invariants. Make migrations compatible with deployed clients. Separate quote requests, accepted orders, deliveries and payment states. Never send supplier costs to buyers.
