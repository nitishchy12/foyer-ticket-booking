# Local API and PostgreSQL performance

An authenticated, closed-loop HTTP workload completed **5,750 measured requests with zero unexpected statuses or transport failures**. At 16 concurrent buyers competing for one event, the API completed 141.2 purchases/s with a 152.30 ms p95. The database observer sampled nine waiting sessions on the event lock. A separate single-request-at-a-time phase completed 80.6 purchases/s with a 15.99 ms p95. All 766 purchases across both phases, including warm-ups, reduced the event inventory exactly once. A full-dataset query found zero conservation violations.

## Workload and results

The December 13 run used an Intel Core i5-1135G7 (4 cores, 8 logical CPUs), 14.9 GiB RAM, Linux x86-64, Node 24.18.0, npm 11.16.0, Prisma 7.10.1 and PostgreSQL 16.16. The database ran in Docker using its writable filesystem and default settings, with `pg_stat_statements` enabled. The driver, API child process and database shared the host with other audit work. The API used its normal Express and Prisma code with a randomly assigned port. It used loopback directly. Proxy, TLS, browser paint, wide-area latency and multiple API replicas were outside the measurement.

The generated fixture contained 201 accounts, 5,000 events (3,428 visible and upcoming), and 6,432 single-ticket receipts. The measured account had 32 receipts for 32 distinct events. The case-insensitive “quartet” search matched 380 visible events. One account issued all measured requests, including the hot-event purchases. Eight sequential warm-up requests preceded each phase. Each worker waited for a complete JSON response before starting its next request. Latencies use nearest-rank percentiles. Elapsed phase time excludes setup, warm-up and resource reporting. The complete benchmark process took 23.164 s. [Reproducible benchmark](../../apps/api/audit/performance.audit.cjs)

| HTTP workload | Requests | Concurrent | Time (s) | Requests/s | p50 (ms) | p95 (ms) | p99 (ms) | Errors |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| GET event catalog, first 12 | 2,000 | 8 | 5.693 | 351.3 | 21.26 | 33.22 | 44.74 | 0 |
| GET search, literal substring | 1,500 | 8 | 4.719 | 317.9 | 24.42 | 34.24 | 39.13 | 0 |
| GET own 32-receipt history | 1,500 | 8 | 3.890 | 385.6 | 19.63 | 30.59 | 41.59 | 0 |
| POST one ticket, single event | 250 | 1 | 3.104 | 80.6 | 12.45 | 15.99 | 17.78 | 0 |
| POST one ticket, same event | 500 | 16 | 3.541 | 141.2 | 113.43 | 152.30 | 160.96 | 0 |

The GET phases returned HTTP 200. Both purchase phases returned 201 throughout. A preceding run with the same dimensions gave a hot-event p95 of 155.71 ms and 136.4 purchases/s. The broader ranges in read-phase rates on this shared host preclude a production throughput estimate.

| Workload | PostgreSQL samples | Peak API sessions, including idle | Peak sessions waiting for locks | API CPU (s) | API RSS at phase start → finish (MiB) |
|---|---:|---:|---:|---:|---|
| Catalog | 134 | 8 | 0 | 6.802 | 146.3 → 264.6 |
| Search | 110 | 8 | 0 | 4.672 | 264.7 → 297.2 |
| History | 93 | 8 | 0 | 4.706 | 297.2 → 345.1 |
| Single purchase worker | 73 | 8 | 0 | 1.830 | 345.2 → 345.7 |
| 16 purchase workers | 84 | 10 | 9 | 3.071 | 345.7 → 347.2 |

The observer queried `pg_stat_activity` approximately every 40 ms and identified API sessions by their application name. CPU figures combine process user and system time. The child’s RSS grew during the read phases. A multi-hour soak and post-GC live-heap profile remain unverified. A busy event consumed all ten observed pool slots during the final phase. Increasing the pool size cannot remove serialization on that event. The separate 5.5 s lock test exercised the timeout and successful retry. [Timeout and crash recovery](CONCURRENCY_TEST_REPORT.md)

## Database access paths

After bulk loading and vacuum/analyze, PostgreSQL executed each representative statement with `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`. All five observations were shared-buffer hits. These warm timings measure SQL execution for the listed query shapes, separate from authentication, Prisma and HTTP overhead. The benchmark prints complete plans on stdout.

| Query shape | Actual plan and rows | Shared buffers hit | Execution (ms) |
|---|---|---:|---:|
| First visible page ordered by start and ID | Sequential scan passed 3,428 rows to a top-N sort. Limit returned 12 | 164 | 1.053 |
| All visible upcoming events, exact count | Index-only scan of `Event_deletedAt_startsAt_id_idx`, 3,428 rows | 44 | 0.593 |
| Visible upcoming, literal case-insensitive substring count | Sequential scan evaluated 5,000 rows, matched 380 | 164 | 2.301 |
| History for one account, descending booking time and ID | Bitmap index scan on `Booking_userId_bookedAt_id_idx`, heap read and sort of 32 rows | 34 | 0.080 |
| Lock one event by ID | Primary key index scan and LockRows, 1 row | 5 | 0.035 |

For an actual history HTTP response, server-side statement counters recorded exactly one owner/role query, one owner-filtered bookings query, and one event start-time query with 32 IDs in an IN list. This observation rules out one lookup per receipt for the exercised case. One user can accumulate an unbounded history and return a large JSON array. The documented public contract returns all entries. Its latency and memory cost for a very large account remain unverified. Catalog pages are bounded at 100 items, but their exact count and prefix-free substring filters can visit many rows. Existing indexes supported the measured history, count and event-lock paths. A selective substring index or a different ordered catalog index has no demonstrated product latency requirement in this fixture. [Catalog](../../apps/api/src/events.ts#L138) · [History](../../apps/api/src/bookings.ts#L124) · [Indexes](../../apps/api/prisma/migrations/202612110001_initial/migration.sql#L27)

## Browser-side scope

Discovery uses a nine-item server page and keys its cache by encoded path and filters. The query client treats entries as fresh for 15 seconds. Successful mutations invalidate catalog and booking queries. The React code registers event-boundary timers so cancellation eligibility can update at the start instant. Browser render counts and main-thread profiles are unverified. See the [browser audit](BROWSER_AUDIT.md) for observed user journeys. [Catalog hook](../../apps/web/src/events/catalog.ts) · [Query policy](../../apps/web/src/main.tsx) · [Invalidation and timers](../../apps/web/src/components/Shared.tsx#L158)

The web production build with the form-submission fixes produced a 446,038-byte JavaScript bundle (136,594 bytes using gzip level 9) and 19,895 bytes of CSS (5,860 compressed). Four self-hosted font files totaled 86,768 bytes on disk. These are artifact sizes. Actual transferred bytes depend on the browser’s chosen font subset, cache and server compression.

## Reproduction

Run the Bash block in the [concurrency report](CONCURRENCY_TEST_REPORT.md#reproduce-in-an-isolated-database). Its last stage creates the empty, dedicated `foyer_perf_test` database, deploys both migrations and executes `node audit/performance.audit.cjs` from `apps/api`. It emits newline-delimited JSON for fixture sizes, five SQL plans, actual history query counts, HTTP latency percentiles and resource summaries. The benchmark requires the PostgreSQL container setting `shared_preload_libraries=pg_stat_statements`. It refuses a nonempty fixture database. The measured API included the cancellation media-type correction and finite-money migration. Later changes to the readiness path did not participate in these timed workloads.
