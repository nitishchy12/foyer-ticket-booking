# Initial decisions

A single Express API owns writes to PostgreSQL. Web and API share one origin through a proxy. A one-hour signed bearer token lives in sessionStorage so refreshing a tab retains the session. Script injection could expose it, so the UI renders text through React and avoids third-party scripts. Authorization reads the current database role.

Serialize inventory writes on the event row. Take the event lock before the booking lock and read the clock after lock acquisition. Soft deletion hides a catalog entry while preserving cancellations and foreign keys. Snapshot purchased event details and store money in PostgreSQL decimal columns, exposed as two-decimal INR strings. Use UTC instants with explicit offsets. Tests inject a clock for start-time boundaries.

The first red test registers an email with mixed case and surrounding spaces and inspects the persisted hash, ordinary role and sanitized response. Additional requests exercise duplicates, malformed input and attempted role assignment.

## Decision record

| Decision | Reason and consequence |
|---|---|
| Feature-oriented monolith and PostgreSQL | Accounts, catalog and bookings share one transaction-capable relational store. Keeping writes together lets one transaction cover both inventory and the receipt. |
| Common event lock | Purchases, cancellations and admin changes serialize on one event before writing. The immutable event FK lets cancellation find the parent first. Hot-event throughput is bounded by lock duration. The adapter selects the same schema for Prisma and raw SQL. |
| Bearer access and database roles | A signed, short-lived token identifies the account. The server loads the current role. Session storage retains a tab's session over refresh and exposes it to scripts in that origin. |
| Archived events and purchased snapshots | Keeping the parent row protects foreign keys and eligibility checks. The immutable JSON snapshot captures exactly what the attendee bought without maintaining a full catalog version history. |
| Exact prices and explicit instants | Calculate the authoritative total with 32-digit decimal precision. A database check independently verifies multiplication. Offset-aware input, TIMESTAMPTZ(3) and a clock sampled under the lock establish the booking boundary. |
| AI assistance | Keep genuine red/green history and co-author trailers. Verify generated decisions with real infrastructure, browser tests and independent review. Save original user-visible exports and record observed candidate contributions. |
