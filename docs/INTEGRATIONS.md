# Owner connection checklist

Use .env.example as a list of names. Read actual secrets only from the environment. Keep local secret files untracked and separate from test config. Match names to the selected auth library and Prisma version. Do not turn a missing provider into a fake success.

## Neon PostgreSQL

1. The owner provides an isolated Neon branch for development. Use dedicated least-privilege application credentials and a separate migration role. Keep production out of local and CI environments. Validate the expected database identity before any migrations or seed.
2. Configure pooled DATABASE_URL for runtime and DIRECT_URL for controlled migrations. Verify TLS settings, adapter behaviour, timeouts and pooling with the selected versions. Use a server-side singleton per process. Never pass URLs into browser code.
3. Without Neon, use disposable local PostgreSQL with the same schema, extensions and transaction tests. Provide Docker or Podman instructions and a non-container option. If no database can run, keep building independent UI against labelled fixtures, and report DB verification as pending.
4. Run schema checks, migrate an empty test database, seed fictional data and test writes, rollback and simultaneous checkout. Run a read-only health query and report latency without returning credentials. Test preview cold starts separately.

## Cloudinary

1. Use separate public catalogue and restricted document policies. The owner connects cloud name, API key and secret on the server. Never use NEXT_PUBLIC for secrets. Keep a narrow image host and transformation allowlist.
2. Authorise upload purpose, object access, limits and allowed types before signing fixed parameters using the official SDK. Generate an opaque key per upload intent. Do not accept arbitrary folder, overwrite or transformation options from the client.
3. Verify signed response or server-side metadata, actual size, resource type, expected identifier, version, uploader and scan state. Bind each accepted asset once. Clean up orphan assets via a reviewed retention job.
4. Serve public catalogue images at responsive sizes using auto format and quality. Keep BOQs, invoices, receipts and certificates in authenticated delivery mode. Recheck object rights on each download and stream through an authorised server endpoint with no-store, or enforce short-lived token access where supported. A static signed URL alone does not enforce expiry.
5. Verify the account supports required restricted formats and scanning. If it does not, leave private uploads disabled. Offer manual material entry. In development use original local images and simulated upload states clearly marked as fixtures.

## Mobbin MCP

Connect at the Antigravity workspace level. Verify access using docs/MOBBIN.md. No credentials or Mobbin SDK belong in deployed storefront code.

## Other providers

Keep email, SMS, WhatsApp automation, payments, live maps and Civil Tracker connections disabled until separately configured. Use server-side feature flags. Provide an isolated local auth and mailbox strategy. Do not imply OTP delivery or payment capture if no provider exists.
