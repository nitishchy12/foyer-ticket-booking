# Test quality and historical TDD audit

## Historical replay

On December 11, 2026, the reviewer created three detached, local clones and a new PostgreSQL 16.16 container with a temporary data directory. Nothing in this audit connected to the application's database. Each revision used its own API lockfile, Node 24.18.0, generated Prisma client and compiled application.

| Revision | Install, build, migration | Jest invocation | Observed result |
|---|---|---|---|
| `6489b1b` purchase specification | Exit 0 for each command | Purchase suite | Exit 1. All 11 cases failed. The API returned 404 at the missing purchase endpoint, including for a valid exact-capacity purchase expecting 201. The race saw zero successful purchases. |
| `0241951` purchase implementation | Exit 0 for each command | Same purchase suite | Exit 0. All 11 passed, including inventory, decimal receipt, contention and forced rollback cases. |
| `98e3880` submitted development baseline | Exit 0 for each command | Full API suite | Exit 0. All 92 passed across eight suites, zero failed or skipped. |

The purchase test has Git blob ID `8f09817a695e6b605381a505d315002f7610669d` at both historical revisions. The implementation commit adds the transaction and mounts the route. A catalog commit lies between the two revisions and leaves the purchase tests untouched. This independently reproduces the red and green application behavior.

### Reproduce the replay

Run in Bash from the repository with Node 24 on PATH. This creates a disposable database named `event_test`; its random host port and private password exist for this run alone. The last loop checks for the expected red exit code as well as both green exit codes. Inspect the named assertions in the red output.

```bash
set -eu
repo=$(pwd -P)
scratch=$(mktemp -d)
export POSTGRES_PASSWORD=$(openssl rand -hex 32)
db=$(docker run -d --rm --tmpfs /var/lib/postgresql/data \
  -e POSTGRES_PASSWORD -e POSTGRES_DB=event_test \
  -p 127.0.0.1::5432 postgres:16-alpine)
trap 'docker stop "$db" >/dev/null; rm -rf -- "$scratch"' EXIT
until docker exec "$db" pg_isready -U postgres -d event_test >/dev/null; do sleep 1; done
port=$(docker port "$db" 5432/tcp | cut -d: -f2)
export DATABASE_URL="postgresql://postgres:$POSTGRES_PASSWORD@127.0.0.1:$port/event_test"
export JWT_SECRET=$(openssl rand -hex 40)
for ref in 6489b1b 0241951 98e3880; do
  git clone -q --no-local --no-checkout "$repo" "$scratch/$ref"
  git -C "$scratch/$ref" checkout --quiet --detach "$ref"
  (
    cd "$scratch/$ref/apps/api"
    npm ci --no-audit
    npm run build
    npm run migrate
    suite=(tests/bookings.test.cjs)
    expected=0
    if [ "$ref" = 98e3880 ]; then suite=(); fi
    if [ "$ref" = 6489b1b ]; then expected=1; fi
    status=0
    node node_modules/jest/bin/jest.js --runInBand "${suite[@]}" || status=$?
    test "$status" -eq "$expected"
  )
done
```

## Mutation evidence

The reviewer changed one behavior at a time in the private clone's compiled `dist` and invoked Jest directly. The regular pretest hook recompiles TypeScript, which would erase a compiled mutation. Compiled output was restored between executions. All source line references in this table refer to `98e3880`. These experiments sampled selected faults and do not give an exhaustive mutation score.

| Isolated change and location | Test run | Expected application behavior | Observed assertion under mutation |
|---|---|---|---|
| Reject requests for exactly the remaining seats, `bookings.ts:50` | Exact inventory purchase | 201 and zero seats | 409. Detected. |
| Skip availability check, `bookings.ts:50` | Ten distinct users | Five 409 inventory conflicts | Zero 409 responses. Detected despite database constraints. |
| Permit zero quantity in the validator, `bookings.ts:118` | Invalid booking with zero tickets | 400 before mutation | 500. Detected. |
| Execute purchase writes as autocommit statements, `bookings.ts:44` | Failed booking insert | Five seats after insertion failure | Three seats persisted. Detected by a database assertion. |
| Restore twice the purchased quantity, `bookings.ts:109` | Owner can cancel a deleted upcoming event exactly once | One 200 and one 409 | Both returned 500 against the capacity constraint. Detected. |
| Map unexpected errors to HTTP 200, `app.ts:58` | Failed booking insert | 500 | 200. Detected. |
| Persist event start as purchase time, `bookings.ts:69` | Full baseline API suite | Receipt and database retain the purchase instant | All 92 passed with the wrong date. Survived. |

To repeat a targeted case, build a scratch checkout, apply one listed semantic change, then run `node node_modules/jest/bin/jest.js --runInBand --testNamePattern='<case substring>'` from its API directory. Use the full suite without a filter for the receipt-date case. Filtered executions select one case and omit the others by design.

**TQ-01 · P2 · fixed test gap.** The original contract calls for the booking date and time at `docs/ai-usage/assessment.txt:350`. The purchase test checked price and quantity but omitted the purchase instant. The wrong date could appear on every receipt or reorder history while the backend suite remained green. The corrected case compares both the API timestamp and the persisted row with the injected clock (`apps/api/tests/bookings.test.cjs:33` and `:37`). Applying the new assertions to the timestamp mutant produced a genuine failure: expected June 15, 2032 at 12:00 UTC, received August 1, 2032 at 12:00 UTC. The application already used the correct clock. After restoring the original application, the full suite passed twice, 92/92 each, with Jest randomized seeds 842359 and 13579, zero skips and no retries. Confidence is high for this exact regression.

## Test boundaries and outstanding limits

- PostgreSQL integration cases exercise real HTTP handlers, row locks, constraints and committed data. Both rollback cases inject a database failure into the second write and query persisted state. The normal fixture clock makes event-start equality deterministic. Authentication-specific cases exercise Argon2id and actual sign-in while inventory fixtures issue a valid token directly. [Purchase tests](../apps/api/tests/bookings.test.cjs) · [Cancellation tests](../apps/api/tests/cancellation.test.cjs) · [Harness](../apps/api/tests/harness.cjs)
- Component tests stub network responses and use a new query client. This allows deterministic loading, error and stale-state tests. The jsdom shim in `apps/web/tests/setup.ts:9` models only the dialog's open state. Browser focus trapping, native tab order and PostgreSQL behavior require browser or integration evidence. The Playwright runner creates a random schema and drops only that schema after execution. [Browser fixture](../e2e/run.mjs) · [Browser journeys](../e2e/tests/booking.spec.ts)
- **TQ-02 · P3 · fixture isolation limit.** At `apps/api/tests/harness.cjs:53`, each suite deletes the named local test database's booking, event and account rows. Rollback cases install table-level test-only check constraints. Inspect the harness and both rollback cases to reproduce the scope of these writes. Each independent test process should have exclusive use of its database. Separate containers or databases prevent one invocation from clearing another's fixtures. CI supplies a disposable database and runs Jest serially. Shuffled runs support order independence within this configuration. Simultaneous Jest invocations sharing one database were outside the supported setup. Confidence is high in the source-level isolation limitation.
- Jest and Vitest include the application sources for coverage. The workflows report measured coverage, and the brief calls the numbers engineering targets. The six detected mutations above give evidence about specific business rules. Two shuffled runs cannot establish a general flakiness rate. [Jest configuration](../apps/api/jest.config.cjs) · [Vitest configuration](../apps/web/vitest.config.ts) · [Final verification](final-verification.md)

## Commit and provenance review

The reviewer inspected the 63 reachable baseline commits, their subjects, contribution bodies, authorship trailers and changed paths. All 63 end with the requested Codex co-author trailer after two empty lines. The 27 test, 14 feature, seven fix, seven documentation, two build, two maintenance, two refactor and two CI commits cover 100 distinct historical paths. Tracked generated outputs were the requested reports, screenshots and lockfiles. Historical path inspection found no dependency directories, private environment files or checked-in build directories. Credential-content inspection is covered by the [security audit](security-audit.md). `git fsck --no-dangling` exited 0.

**TQ-03 · P3 · evidence limitation.** Inspect `git ls-tree -r 2e87bf7 -- apps/api` and its commit message. That early catalog test commit contains an API test file alone; the API harness and its package files enter the recorded tree in `a5f5b7c`. Its claimed contemporaneous run cannot be replayed from that exact snapshot alone. Parallel work in the shared workspace is consistent with this sequence. The purchase pair *is* independently reproducible as shown above. Commit metadata and files can establish order and observed behavior, but cannot independently attest original wall-clock execution or individual human authorship. Preserve this history and supply the complete original conversations for provenance. Confidence is high in the tree contents; the missing original conversations limit verification of events outside Git.
