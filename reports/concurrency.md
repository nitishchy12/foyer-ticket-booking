# Inventory transaction audit

On December 11, 2026 (IST), the database workstream tested application revision `98e3880` using Node 24.18.0, Prisma Client 7.10.1, and a newly migrated, disposable PostgreSQL 16.16 instance. The production Compose volume was never connected. The three existing suites for purchases, cancellations, and catalog operations passed 70/70. The additional six audit cases passed in three separate runs, 18/18 with zero skips or retries. These opt-in cases are counted separately from the standard Jest suite.

## Observed outcomes

Each audit round started with new fixture rows. A separate SQL connection held the target event's row lock while the test dispatched authenticated HTTP requests through Express. Before release, another connection observed at least two application transactions actively waiting on the locking query in `pg_stat_activity`. The same observer read committed counts and quantities after all responses. A four-second deadline fails the experiment if the observation never occurs. [Audit harness](../apps/api/audit/inventory.audit.cjs)

| Scenario, repeated three times | Observed HTTP outcomes per round | PostgreSQL state per round |
|---|---|---|
| 10 distinct buyers, 5 seats | 5 created, 5 insufficient seats | 5 receipts, 5 confirmed tickets, 0 available |
| 100 distinct buyers, 23 seats | 23 created, 77 insufficient seats | 23 receipts, 23 confirmed tickets, 0 available |
| 20 requests from one buyer, 7 seats | 7 created, 13 insufficient seats | 7 distinct receipts for that account, 7 confirmed tickets, 0 available |
| 15 owner cancellations and 5 requests from another user on one five-ticket purchase | 1 cancellation, 14 already cancelled, 5 forbidden | 1 cancelled receipt, 0 confirmed tickets, all 5 seats available |
| One admin repricing, a four-seat addition, one four-ticket cancellation and 12 one-ticket purchases | 3 updates succeeded, 12 created | Capacity 24, 12 available, 13 receipts including 1 cancelled. Each new receipt matched a coherent event name and price |
| Purchase and cancellation blocked until the injected clock reached the start instant | Both returned 409 EVENT_ALREADY_STARTED | Original 2-ticket receipt stayed confirmed, 3 seats remained out of 5 |

The matcher checked each acknowledged sale ID and owner against persisted rows. The independent SQL aggregate checked `available + confirmed ticket quantity = capacity` for every case. No invariant violation was observed. Outcomes above omit fixture setup requests.

The existing rollback cases independently made PostgreSQL reject the **second** write within the application transaction. A rejected receipt insert returned 500 and left five seats and zero bookings. A rejected inventory restoration returned 500 and preserved the confirmed two-ticket booking, null cancellation time and three remaining seats. The standard suites also covered concurrent archiving, code collisions and simultaneous additions. [Purchase rollback at line 96](../apps/api/tests/bookings.test.cjs#L96) · [Cancellation rollback at line 98](../apps/api/tests/cancellation.test.cjs#L98) · [Catalog races at line 459](../apps/api/tests/events.test.cjs#L459)

## Why the state holds

The server reported `read committed` for the default transaction isolation level. Inventory-changing operations leave isolation at the database default. Purchases lock the parent event, load its current state, check time and seats, decrement inventory and insert the immutable receipt in one transaction. Cancellations use the receipt's stable event identifier to lock that same parent, reread the receipt and check ownership, status and time before updating either row. Admin edits, seat additions and archive operations take the same event lock. A waiting writer under Read Committed sees the updated committed row after its predecessor finishes. Catalog pagination uses an explicit Repeatable Read snapshot for its page and count. [Row lock at line 19](../apps/api/src/shared.ts#L19) · [Purchase and cancellation at lines 44 and 77](../apps/api/src/bookings.ts#L44) · [Catalog transactions at line 148](../apps/api/src/events.ts#L148) · [PostgreSQL isolation semantics](https://www.postgresql.org/docs/16/transaction-iso.html#XACT-READ-COMMITTED)

The migration checks each row's seat bounds, quantity, exact price product and cancellation fields. The cross-table conservation equation also depends on **all writers using this protocol**. Writing inconsistent cross-table values by hand falls outside the API guarantee. Cancellation's initial reference lookup takes no row lock. No supported inventory operation needs to acquire two different event row locks. This limits lock-order cycles, while unique constraints, DDL, other clients and configuration changes can still affect availability. [Migration at lines 21 and 29](../apps/api/prisma/migrations/202612110001_initial/migration.sql#L21)

## Findings and limits

| ID | Severity | Evidence, impact and disposition |
|---|---|---|
| DB-01 | Informational, verified | Expected one accepted cancellation and one seat restoration. Fifteen owner requests produced exactly one successful cancellation. The other user's five requests returned 403. Direct SQL matched the expected state. No correction indicated. [Cancellation at line 85](../apps/api/src/bookings.ts#L85) |
| DB-02 | Operational limitation | The adapter uses one pg pool per Prisma client. With default settings the installed pool reports 10 clients and a 10-second idle lifetime. The installed Prisma 7.10.1 client defaults to a 2-second interactive-transaction acquisition budget and a 5-second transaction duration. The database reported `max_connections=100`, `lock_timeout=0`, and `statement_timeout=0`. Lock contention can occupy a whole pool. Transient transaction failures have a 503 mapping. Collect pool wait, transaction timeout and hot-event latency measurements before sizing for a busy deployment. No throughput SLA was assessed. [Configuration at line 29](../apps/api/src/config.ts#L29) · [pg pool defaults](https://node-postgres.com/apis/pool) |
| DB-03 | Documented product limitation | A purchase POST is a distinct order, even if the account and request body match. The 20-request test persisted seven purchases while stock lasted. A response lost after commit leaves the buyer uncertain whether a new request would buy a second ticket. The original brief does not require an idempotency key. Reconcile history before manual retry. If automated retries become a requirement, store an account-scoped request key and result in the same transaction. [Purchase at line 38](../apps/api/src/bookings.ts#L38) |

Confidence is high for the exercised HTTP contracts and single-database lock protocol. The three repetitions cover genuine lock waits on one machine. They do not establish performance limits, cross-host clock accuracy, failover behavior, or correctness of untested writers.

## Reproduce

From the repository root, use Bash, Docker, Node 24 and an available loopback port assigned by Docker. This creates a fresh temporary database and deletes only that container on exit. The existing integration harness clears its target test database. Run these commands in a subshell to keep test configuration separate from local application configuration.

```bash
(
  set -eu
  stock_pg="foyer-stock-$(openssl rand -hex 6)"
  export POSTGRES_PASSWORD="$(openssl rand -hex 32)"
  docker run -d --name "$stock_pg" -e POSTGRES_PASSWORD -e POSTGRES_DB=event_test \
    -p 127.0.0.1::5432 --tmpfs /var/lib/postgresql/data:rw postgres:16-alpine
  trap 'docker rm -f "$stock_pg" >/dev/null' EXIT
  until docker exec "$stock_pg" pg_isready -q -h 127.0.0.1 -U postgres; do sleep 1; done
  stock_port="$(docker port "$stock_pg" 5432/tcp | cut -d: -f2)"
  export DATABASE_URL="postgresql://postgres:$POSTGRES_PASSWORD@127.0.0.1:$stock_port/event_test"
  export JWT_SECRET="$(openssl rand -hex 48)"
  cd apps/api
  npm ci
  npm run build
  npm run migrate
  npm test -- --runTestsByPath tests/bookings.test.cjs tests/cancellation.test.cjs tests/events.test.cjs
  for round in 1 2 3; do
    node_modules/.bin/jest --runInBand --testMatch '**/audit/inventory.audit.cjs' --verbose
  done
)
```

The audit used the installed dependency tree from the workspace, compiled the baseline checkout and ran its committed migration in the new database. The reproduction command installs from the lockfile for a new checkout. All migration, compilation and suite commands exited 0.
