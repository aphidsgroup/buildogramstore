# Access and sensitive data

Use a maintained auth library with server-validated sessions, secure HTTP-only cookies, appropriate SameSite settings, origin and CSRF checks, revocation and session expiry. Prefer an isolated domain cookie. Require staff MFA before public launch. Use an explicit one-time staff provisioning procedure. Prevent public self-assignment of admin roles.

| Actor | Allowed scope |
| --- | --- |
| Guest | Browse published products, check public serviceability and keep a local list |
| Site requester | Prepare lists and request quotes within assigned sites |
| Approved buyer | Commit authorised orders and accept quotes in assigned sites |
| Organisation owner | Manage its members, site access and delegated buyer privileges |
| Procurement staff | Review assigned requests, bids, quotes and commercial records |
| Fulfilment staff | Assigned dispatches, receipt evidence and discrepancy handling |
| Platform administrator | Manage supplier and access configuration with audit logs |

Deny by default. Enforce identity, current membership, action and resource scope in server application services on every call. Scope search, reports, exports and attachments too. Record the initiator, action, reference, timestamp and safe change summary. Never trust a role or organisation from a browser field.

Validate payload size and shape, parameterise database queries, limit abusive actions with shared production throttling, escape CSV formula prefixes and render customer text as plain text. Use restrictive content and framing policies, dependency and secret checks, redacted telemetry and short-lived upload permissions. Validate real type and size after upload. Reject unknown formats, scripts and unscanned documents. Quarantine until approved. Do not put customer documents in public asset folders.

Review privacy notice, retention periods, consent, support contact, account deletion, financial record obligations, consumer policies and seller details with qualified business owners before go-live. Collect minimum data. No real documents in demos. Test unauthorised reads and cache isolation with two unrelated accounts on the same device.
