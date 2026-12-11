# Initial decisions
A single Express API owns writes to PostgreSQL. Web and API share one origin through a proxy. A one-hour signed bearer token lives in sessionStorage so refreshing a tab retains the session. Script injection could expose it, so the UI renders text through React and avoids third-party scripts. Authorization reads the current database role.

Serialize inventory writes on the event row. Take the event lock before the booking lock and read the clock after lock acquisition. Soft deletion hides a catalog entry while preserving cancellations and foreign keys. Snapshot purchased event details and store money in PostgreSQL decimal columns, exposed as two-decimal INR strings. Use UTC instants with explicit offsets. Tests inject a clock for start-time boundaries.

The first red test registers an email with mixed case and surrounding spaces and inspects the persisted hash, ordinary role and sanitized response. Additional requests exercise duplicates, malformed input and attempted role assignment.
