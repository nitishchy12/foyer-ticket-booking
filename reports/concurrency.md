# PostgreSQL concurrency results

Executed December 11, 2026 with Supertest, Express, Prisma and PostgreSQL 16.16. Requests were launched concurrently using independent authenticated HTTP requests. Each test inspected committed state after receiving the responses. Results are recorded by test name in [backend-tests.json](backend-tests.json).

| Scenario | Observed passing invariant |
|---|---|
| Ten distinct buyers, five available seats | Five HTTP 201 responses, five 409 INSUFFICIENT_SEATS responses, five confirmed purchases, zero remaining seats |
| Two simultaneous cancellations | One 200, one 409, one cancellation timestamp, exactly two tickets returned |
| Purchase during cancellation | Both requests succeeded, two seats remained from five and three tickets remained confirmed |
| Concurrent seat additions | Each accepted increment appeared in both available and total capacity |
| Purchase during seat addition | Purchase and capacity addition both contributed their exact deltas |
| Purchase during price and name update | Entire receipt contained one coherent catalog revision and its exact total |
| Purchase during archive | The observed outcome matched one legal ordering; no purchase succeeded after archive completion |
| Competing normalized event codes | A single event persisted, and the competing create returned a conflict |
| Failed receipt insert or failed seat restoration | The other write in the transaction rolled back; each test inspected both inventory and booking rows |

These cases measure correctness on one PostgreSQL instance. They are not a throughput benchmark. [Purchase suite](../apps/api/tests/bookings.test.cjs) · [Cancellation suite](../apps/api/tests/cancellation.test.cjs) · [Catalog suite](../apps/api/tests/events.test.cjs)
