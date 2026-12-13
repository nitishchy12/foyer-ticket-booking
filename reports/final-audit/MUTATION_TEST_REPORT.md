# Mutation testing

**First pass: 10 meaningful changes attempted and 10 detected after strengthening the ordinary suite.** The final follow-up below brings the distinct total to 11. One real boundary error initially survived all 95 ordinary API cases present in the isolated checkout. Independent case H26 caught it. The ordinary capacity test now checks both sides of that boundary. This is a selected sample of faults in the API. [Independent case H26](../../apps/api/audit/functional.audit.cjs#L173) · [Capacity regression](../../apps/api/tests/events.test.cjs#L428)

The experiment used a private clone of `4aaaa90` with the cancellation fix and regression later recorded at `a2b9f65` and `189941f`. It ran Node 24.18.0 with a freshly installed API lockfile, generated Prisma client, and a disposable PostgreSQL 16.16 database. The booking transactions use generated test identities and fixture inventory. Each experiment replaced exactly one matching expression in the clone's emitted JavaScript. The runner restored the original bytes in a `finally` block and compared them after every case. The working repository's compiled code and TypeScript source received none of these experimental mutations.

| ID | Source and precise temporary change | Test checking the effect | Observed failure under mutation | Jest process time¹ |
|---|---|---|---|---:|
| M01 | bookings.ts:50, change stock rejection from `<` to `<=` | Exact inventory purchase | Exact-capacity booking expected 201, received 409. | 2.227 s |
| M02 | bookings.ts:69, replace `bookedAt: now` with `bookedAt: event.startsAt` | Exact inventory purchase | Expected June 15 purchase instant, received August 1 event instant. | 2.301 s |
| M03 | bookings.ts:58, decrement availability by one for every order | Exact inventory purchase | Three tickets bought, expected zero seats remaining, found two. | 2.342 s |
| M04 | bookings.ts:31, change the start guard from `<=` to `<` | Start-boundary cancellation | Exact start expected 409, received 200. The one-millisecond-past control passed. | 2.282 s |
| M05 | bookings.ts:109, restore one seat per cancellation | Cancel archived future event | Expected all five seats after cancelling the two-ticket order, found four. | 1.859 s |
| M06 | bookings.ts:121, return 200 for a newly created booking | Exact inventory purchase | Expected 201, received 200. | 1.645 s |
| M07 | events.ts:74, use UTC midnight instead of 23:59:59.999 for a date-only end bound | Whole UTC day and inclusive instant bounds | Expected three shows on the day, found zero. | 1.674 s |
| M08 | events.ts:142, change `lte: f.endDate` to `lt: f.endDate` | Whole UTC day and inclusive instant bounds | Expected the show whose instant equals both bounds, found none. | 1.814 s |
| M09 | events.ts:200, change capacity overflow from `>` to `>=` | Full ordinary suite, independent H26, strengthened ordinary capacity test | Original 95/95 passed (8.722 s). H26 expected 200 on reaching exactly one billion, received 409 (1.358 s). The strengthened ordinary test failed on the same assertion. | 1.120 s² |
| M10 | bookings.ts:135, disable the newly added non-JSON cancellation guard | Cancellation requires JSON for a supplied body | Expected 400, received 200. | 1.325 s |

¹ Elapsed process time from Node invocation through Jest result output. Each selected failure had process exit 1 and a failed business assertion. Text-match filtering skips unrelated named cases in these diagnostic commands. The full-suite M09 baseline had no skips. ² The M09 strengthening run records Jest's internal elapsed time. After byte restoration, that same test passed (exit 0, 1.071 s). It books 999,999,999 tickets through the API, adds the final unit of capacity, then rejects a further seat without affecting the outstanding reservation. [Booking source](../../apps/api/src/bookings.ts) · [Catalog source](../../apps/api/src/events.ts)

## Reproduction

Allocate a private clone and a disposable local database as described in the [test setup](HIDDEN_TEST_SIMULATION.md). Install the API lockfile, migrate and build. Run an unmodified suite first. In that clone alone, save a copy of `dist/bookings.js` or `dist/events.js`, make one replacement from the table, then run Jest directly from `apps/api`. The normal pretest hook recompiles the code and would erase a compiled mutation. For example, M09 uses these selections.

```sh
node node_modules/jest/bin/jest.js --runInBand tests/events.test.cjs -t 'reserves enough integer space'
node node_modules/jest/bin/jest.js --runInBand --testMatch '**/audit/functional.audit.cjs' -t H26
```

Restore the saved file byte-for-byte and rerun the same commands. In each red run verify the expected assertion text against the table. Setup failures, syntax errors and timeouts do not count as detections. Rebuild, rerun the complete suite and review the final diff. The [test execution report](TEST_EXECUTION_REPORT.md) records full verification. Historical mutation and TDD replay on older revisions remain separately documented. [Prior experiments](../test-quality-audit.md)

## Final cancellation recheck at 52fd71d

The independent reviewer discovered an additional representation that distinguishes a zero-byte request from one carrying a body. Following that correction, the coordinator disabled the final unread-body check in a disposable checkout and repeated M10. The nonempty case expected 400 and received 200 (exit 1, 1.441 s). One new mutation, M11, rejected all chunked cancellation bodies without checking their contents. The zero-byte case expected 200 and received 400 (exit 1, 1.251 s). The runner required the expected status mismatch and restored the exact compiled bytes after each run. **Across this resumed audit the final result is 11 distinct meaningful mutations, 11 detected, zero surviving, zero equivalents or invalid mutations excluded.** M10's rerun counts once. The older seven-mutation experiment is separate and overlaps this sample. [Empty-body regression](../../apps/api/tests/cancellation.test.cjs#L148)
