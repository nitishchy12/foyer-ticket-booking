# PostgreSQL concurrency and integrity

On December 13, 2026, the purchase, cancellation and administrative writers conserved inventory across nine synchronized scenarios, each run three times. Tests used loopback HTTP, PostgreSQL 16.16 in a private disposable Docker container and independent connections for holding locks and observing committed state. All nine outcomes below were asserted on every round. The last three runs included the readiness fix at `e1342ac`, the exact-capacity regression at `d534d28` and schema-aware money regression at `10d1485`. They passed 9/9 each in 10.560 s, 10.239 s and 13.559 s, with no skips or retries. [Contention suite](../../apps/api/audit/inventory.audit.cjs) · [Recovery suite](../../apps/api/audit/recovery.audit.cjs)

## Business invariants

For an event with capacity C, availability A and confirmed ticket quantities Q, the supported writers must preserve **A + sum(Q) = C**. The migration enforces 0 ≤ A ≤ C ≤ 1,000,000,000, positive integer ticket counts and valid foreign keys. Prices are fixed-point and finite. The receipt total equals its unit price times quantity. Cancellation status and a non-null cancellation timestamp occur together. SQL checks apply to individual records. The cross-table conservation equation depends on the transaction protocol. [Initial SQL](../../apps/api/prisma/migrations/202612110001_initial/migration.sql) · [Finite prices](../../apps/api/prisma/migrations/202612130001_finite_money/migration.sql)

A purchase locks its event, rereads it, checks its current start and availability, deducts stock and inserts one purchase-time snapshot. Cancellation looks up the booking’s immutable parent, locks that event, rereads the booking, checks owner, time and status, then updates the status and restores the exact quantity. Admin edits, archive and seat additions take the same parent lock. A soft-deleted event stays available for valid owner cancellation. All of those writers use PostgreSQL’s observed default Read Committed isolation. Each operates on one parent event, which avoids a multi-event locking order in these paths. The separate catalog list/count transaction requests Repeatable Read. [Parent lock](../../apps/api/src/shared.ts#L19) · [Purchases and cancellations](../../apps/api/src/bookings.ts#L38) · [Admin mutations and catalog snapshot](../../apps/api/src/events.ts#L138)

The seed uses unique email and event code lookups. Repeat invocation preserves existing administrator credentials, role, and catalog stock. The five neighboring test suites exercised that behavior, code uniqueness, boundary times, historical prices, rejected second writes, restoration after soft deletion, and concurrent archive/purchase. All 74 cases passed on the initial checkout in 7.110 s. [Seed](../../apps/api/src/seed.ts) · [Neighboring integration tests](../../apps/api/tests/)

## Race and recovery results

The gate connection locked the event until a separate observer saw at least two PostgreSQL backends waiting on the writer’s locking query. Requests all started before release. Pool size limits how many of 100 HTTP requests can own database connections at once. The timeout case required one observed waiter. The crash case observed the actual blocked INSERT in a uniquely named API process. UUIDs varied across rounds. Case sizes, ordering within each request array, and the frozen clock in ordinary race cases were fixed.

| Scenario per round | HTTP/client observation | Committed state per round |
|---|---|---|
| Two buyers, last ticket | 1 × 201, 1 × 409 insufficient seats | 0 available, 1 receipt belonging to the successful buyer |
| Ten distinct buyers, five seats | 5 × 201, 5 × 409 insufficient seats | 0 available, 5 confirmed one-ticket receipts |
| 100 distinct buyers, 23 seats | 23 × 201, 77 × 409 insufficient seats | 0 available, 23 confirmed receipts, exact returned IDs and owners |
| 20 purchases by one user, seven seats | 7 × 201, 13 × 409 insufficient seats | 0 available, 7 receipts belonging to that account |
| 15 owner cancellations plus five other-account cancellations | 1 × 200, 14 × 409 already cancelled, 5 × 403 | 1 cancelled receipt and all 5 original seats available |
| Reprice/rename, add four seats, cancel a four-ticket booking, buy 12 singles | 3 × 200, 12 × 201 | Capacity 24, 12 available, 12 held, 13 receipts including 1 cancelled. Unit prices matched the corresponding old or new name |
| Purchase and cancellation waiting as the clock crossed the event start | Both 409 event already started | Original two-ticket receipt confirmed, 3 available of 5 |
| Lock retained for 5.5 s past the start of a waiting purchase | 503 service unavailable. A later purchase received 201 | After the failure, 1 available and 0 receipts. After retry, 0 available and 1 confirmed receipt |
| Stop the API after deduction while PostgreSQL waits to insert the receipt. Start a new API against the same database | Original HTTP connection reset. Restarted process returned 200 with empty history. An explicit retry then received 201 | Before retry, 1 available and 0 receipts. Afterwards, history returned the new receipt ID, 0 seats available and 1 confirmed |

A separate standard regression makes PostgreSQL reject a receipt insert after deduction. The caller receives 500, all five seats remain and there is no receipt. For cancellation, a rejected second write leaves the original two-ticket receipt confirmed, with no cancellation instant and three seats available. The interrupted request above is distinct from a lost acknowledgement *after* commit. Purchase POSTs have no idempotency key. A buyer can check history before retrying. This is a documented limitation in ambiguous network failures. [Rollback assertions](../../apps/api/tests/bookings.test.cjs#L96) · [Cancellation rollback](../../apps/api/tests/cancellation.test.cjs#L98) · [Design decision](../../docs/architecture-decisions.md)

## DB-04 · P3 · Invalid stored monetary values fixed

A direct PostgreSQL insert accepted an event with `ticketPrice = 'NaN'`. A second insert accepted a receipt with both prices set to `'NaN'`. The original nonnegative and exact-product checks passed because PostgreSQL orders numeric NaN above finite values and considers NaN equal to itself. Regular validated HTTP requests already restricted monetary syntax. Database clients still had a route to invalid stored prices. The two new SQLSTATE regressions each failed before the fix with one row updated. The existing migration remained intact. The additive migration constrains event and receipt unit prices. Its exact-product predecessor then excludes a NaN total on any valid receipt. [Original checks at lines 20 and 35](../../apps/api/prisma/migrations/202612110001_initial/migration.sql#L20) · [Regression](../../apps/api/tests/monetary-constraints.test.cjs) · [Additive migration](../../apps/api/prisma/migrations/202612130001_finite_money/migration.sql) · [PostgreSQL numeric values](https://www.postgresql.org/docs/16/datatype-numeric.html#DATATYPE-NUMERIC-DECIMAL)

| Independent check | Result |
|---|---|
| Red test-only change, `22823fb` | 2 failures, exit 1, 0.858 s. Both updates unexpectedly succeeded |
| Green migration, `d039a08` | Both updates rejected by PostgreSQL with CHECK SQLSTATE 23514. 2 passed, exit 0, 0.736 s |
| Upgrade an existing database containing valid data | Additive migration deployed in 1.221 s. 96/96 API cases passed in 7.286 s on the original application plus the money fix |
| Fresh database | Both migrations applied in order to a new database and the 5,000-event load fixture passed all conservation checks |
| Invalid pre-existing data in a disposable database | A deliberately preserved NaN receipt caused deploy to exit 1. Zero new constraints survived. Restoring the fixture’s saved original values, marking the failed migration rolled back and redeploying produced two validated constraints |
| Schema-aware regression helper, `10d1485` | Before selecting the configured schema, a non-public test target produced two false failures because both SQL writes targeted zero rows (0.774 s). Using the same schema as Prisma, the two checks passed in the named schema (0.794 s) and public schema (0.799 s) |
| Last independent API run | 98/98 standard API cases across nine suites, 8.989 s, no skips. See the [repository-wide execution report](TEST_EXECUTION_REPORT.md) |

For an installation with direct database writers, inspect affected IDs before deploying. Correct any discovered values from authoritative event pricing and purchase records. A fabricated replacement price would corrupt history. If a deployment has already failed, inspect the failed migration and restore valid values. After confirming the transaction rolled back, run `npx prisma migrate resolve --rolled-back 202612130001_finite_money` and `npm run migrate` from `apps/api`.

```sql
SELECT id FROM "Event" WHERE "ticketPrice" = 'NaN'::numeric;
SELECT id FROM "Booking"
WHERE "unitPrice" = 'NaN'::numeric OR "totalPrice" = 'NaN'::numeric;
```

## Reproduce in an isolated database

Run the following in Bash from the repository root with Node 24 and Docker. The Jest harness clears its target database. The commands create a new container and bind its random port to loopback. The final three commands reproduce the separate performance experiment. The actual audit used a clean local clone, cached npm artifacts for `npm ci --offline --no-audit` (9.096 s), and `npm run build` (4.122 s at baseline).

```bash
(
  set -eu
  export POSTGRES_PASSWORD="$(openssl rand -hex 32)"
  export JWT_SECRET="$(openssl rand -hex 48)"
  audit_pg=$(docker run -d --rm -p 127.0.0.1::5432 \
    -e POSTGRES_DB=event_test -e POSTGRES_PASSWORD postgres:16-alpine \
    -c shared_preload_libraries=pg_stat_statements)
  trap 'docker stop "$audit_pg" >/dev/null' EXIT
  until docker exec "$audit_pg" pg_isready -q -h 127.0.0.1 -U postgres; do sleep 1; done
  audit_port=$(docker port "$audit_pg" 5432/tcp | cut -d: -f2)
  export DATABASE_URL="postgresql://postgres:$POSTGRES_PASSWORD@127.0.0.1:$audit_port/event_test"
  cd apps/api
  npm ci
  npm run build
  npm run migrate
  node_modules/.bin/jest --runInBand
  for round in 1 2 3; do
    node_modules/.bin/jest --runInBand --testMatch '**/audit/{inventory,recovery}.audit.cjs'
  done
  docker exec "$audit_pg" createdb -U postgres foyer_perf_test
  export DATABASE_URL="${DATABASE_URL%/event_test}/foyer_perf_test"
  npm run migrate && node audit/performance.audit.cjs
)
```

The database reported 100 maximum connections and default lock and statement timeouts of 0. The timeout experiment verifies the failed transaction and subsequent retry after the blocker released. It does not establish a hard upper bound on HTTP response time while a database lock stays held. Cross-node clock skew and database failover were outside this run.
