# Independent review

The catalog workstream reviewed transaction boundaries in the booking and cancellation implementations on December 11, 2026. All experiments used an isolated PostgreSQL 16 database.

| Priority | Finding | Resolution and evidence |
| --- | --- | --- |
| High | Prisma Decimal's default 20 significant digits rounded 9,999,999,999.99 × 999,999,999 down by one paisa. The database's exact-total constraint then rejected a valid purchase. | Failing integration case in `b594944`, corrected calculation in `11537c0`. The upper-bound test returned exactly 9999999989990000000.01. |
| Operational | Prisma's schema option and PostgreSQL's raw-query search path must select the same schema to lock the intended event table. | Reproduced with the configuration test in `3fbcfe6`. The adapter fix in `6e374ed` derives both the ORM schema and the PostgreSQL search path from the same validated identifier. |
| Operational | The API runtime image needs prisma.config.ts for migrations to resolve their datasource. | The production image copies the Prisma config. The clean-clone startup and restart checks passed. [Container evidence](e2e-compose.md) |

## Database integrity

The purchase, cancellation, add-seats, event edit and archive handlers acquire the event row lock first. Cancellation uses the immutable event foreign key to acquire that same lock before rereading ownership and status. PostgreSQL holds the lock until commit or rollback. The migration restricts user and event deletion when a booking refers to them and checks quantity, inventory, prices, status and cancellation timestamp.

The independent run passed 87 tests in seven backend suites. Catalog coverage included 52 real HTTP/database cases, with competing purchases versus repricing, seat growth and archiving. Direct writes attempting a negative price, lowercase code, negative inventory, inventory above capacity and capacity above the supported maximum all failed without modifying the original row. These results refer to the reviewed revision. The final pipeline results are reported separately.

## Test sensitivity

Four controlled changes were applied individually to a disposable copy of the compiled API. Each targeted test failed with the changed code. Restoring the original compiled artifact returned both affected suites to green, 18 of 18 tests. The working tree never contained the changes.

| Temporary change | Targeted case | Observed result |
| --- | --- | --- |
| Skip the insufficient-seats condition | Ten distinct users contend for five seats | Five expected business conflicts were no longer returned |
| Permit cancellation at the exact start instant | Exact start boundary | Expected 409, received 200 |
| Skip the booking-owner check | Ownership, existence and authentication | Expected 403, received 200 |
| Skip the cancelled-status check | Duplicate cancellation on a deleted upcoming event | Failed the expected 200/409 response pair |

Tests make no claim about assigning a predictable winner to competing requests. They inspect quantities, committed rows and allowed serial outcomes.
