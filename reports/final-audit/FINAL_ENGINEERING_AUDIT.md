# Foyer engineering audit and scorecard

**Engineering verified — manual actions pending. Submission is not ready.** The final application passed 132 standard tests and preserved inventory through genuine lock contention, transaction failure and process interruption. The strongest evidence for senior backend engineering is the combination of the shared event-lock protocol, independent checks of committed balances, and a recovery test that interrupts a purchase between its two writes. The employer also requires original AI conversations, the candidate's reflection and a final deliverable link. Each remains outstanding.

The resumed review began on clean `main` at `4aaaa900b39add25cf47665b8a5c0d7dc61e6555`. The local review branch is `l5-final-audit`. Application, migration and regression code was last changed at `52fd71dbd5fdf5db6b1efff66bb02d4b6b9e87c9`. Later changes record audit evidence. Prior verified artifacts remain in place. Four new specialist sessions covered the database/performance, backend/test/security, frontend/browser, and independent hiring/compliance reviews. The coordinator integrated each red/green change and checked the clean release. No remote or user-facing deployment was performed.

## Evidence and open items

| Question | Result | Report |
|---|---|---|
| What was reviewed? | 113 tracked files at recovery, 136 in the final ledger. Source, tests and configuration received behavioral or source review. Generated locks, PNGs and historical machine outputs have appropriate artifact checks. | [Per-file ledger](FILE_REVIEW_LEDGER.md) |
| Which requirements pass? | 16 of 21 grouped mandatory obligations verified. Two partial, one unverified, two failed. One optional deployment unverified. 433 detailed project checks separately tracked. | [Traceability](REQUIREMENT_TRACEABILITY.md) |
| What did the audit change? | Seven product findings corrected in this pass, including five duplicate UI actions across three findings, two cancellation representation errors, readiness during recovery, and finite monetary constraints. One additional meaningful mutant exposed a test gap. | [Defects, roots, tests and commits](DEFECT_AND_FIX_LEDGER.md) |
| What actually ran? | 99 API, 26 web, 7 Chromium standard tests. Zero failed/skipped/flaky. Clean installs, format, lint, types, builds, migration, cold image builds and production smoke passed. The API/web line coverage was 94.49% / 94.25%. | [Exact commands, times, outcomes and coverage](TEST_EXECUTION_REPORT.md) |
| Could independent tests distinguish wrong code? | 30 independent functional cases passed. 11 distinct selected mutants detected, including the capacity boundary that initially survived the normal suite. | [Contract cases](HIDDEN_TEST_SIMULATION.md) · [Mutations](MUTATION_TEST_REPORT.md) |
| Were concurrent operations really overlapping? | Independent observer saw PostgreSQL lock waiters. Nine scenarios repeated three times, with a final 9/9 rerun. The 100-buyer case produced 23 sales and 77 expected conflicts for 23 seats each round. Crash before commit left no receipt or deduction. | [Concurrency and recovery](CONCURRENCY_TEST_REPORT.md) |
| What do end users see? | Seven journeys per engine passed in Chromium, Firefox and WebKit after the UI fixes. The affected cancellation journey passed again on both alternate engines after the final backend change. Delayed, refused, stale and expired states were observed. | [Browser evidence and four new captures](BROWSER_AUDIT.md) |
| What is known about cost and risk? | 5,750 measured local HTTP requests, no unexpected failure; p95 152.30 ms for 16 concurrent buyers of one event. No published runtime npm findings; 18 moderate API development records. | [Performance](PERFORMANCE_REPORT.md) · [Security](SECURITY_AUDIT.md) |
| Can the assessment be delivered now? | Original conversation archive, candidate reflection/provenance, and final link are missing. No final bundle created. | [Candidate checklist and deadline](SUBMISSION_CHECKLIST.md) |

## Senior engineering scorecard

These are judgments about this repository against the requested senior engineering standard. A hiring level also depends on the candidate's individual decisions, scope of responsibility, sustained impact and interview performance. The gate column identifies whether the cited limitation requires action for the employer submission.

| Dimension | /10 | Evidence, remaining impact | Submission gate |
|---|---:|---|---|
| Assessment compliance | 7 | The functional and process evidence covers 16 mandatory groups. Missing originals, reflection and link prevent acceptance of the package. | Yes |
| Functional correctness | 9 | End-to-end purchase, history, cancellation, start boundaries, Unicode, dated filters and large exact prices were verified. | Clear |
| Architecture and design | 9 | A modular monolith gives stock, receipt and cancellation a single transaction boundary. API, browser and persistence concerns have readable ownership. | Clear |
| Backend engineering | 9 | Explicit validation, predictable status codes, real driver failure and recovered dependency were exercised. | Clear |
| Database integrity | 9 | Constraints, foreign keys, decimal totals, atomic upgrades and historic receipt stability have real PostgreSQL evidence. | Clear |
| Concurrency correctness | 9 | Observed row-lock waits, test gates, cross-table conservation and an interrupted child process independently validate the supported writers. | Clear |
| API design | 8.5 | Stable errors and OpenAPI are backed by HTTP tests. A lost acknowledgement after commit leaves a purchase retry ambiguous; history lookup is the available reconciliation path. | No; payment/retry contract is outside the kata |
| Security | 8 | Runtime scan clear. A bootstrap superuser, weaker docs headers, per-process limiter and development advisories restrict the scope of safe exposure. | No for local review; revisit before public hosting |
| Test effectiveness | 9 | Red/green evidence includes actual HTTP, SQL storage and browser faults. Sensitive assertions caught all 11 selected mutants after correction. | Clear |
| Hidden-test resilience | 8.5 | 30 documented independent cases probe input, asymmetry and ordering. Actual evaluator cases and combinations outside the sample are unknown. | No |
| Frontend engineering | 8.5 | A delayed response exposed five duplicate actions; each now has a regression and permits retry. Component-local guards require similar discipline in future forms. | No |
| Accessibility | 8 | Keyboard, focus, mobile widths and sampled automated contrast checks passed. Screen-reader use, physical devices and full conformance remain unverified. | No |
| Performance | 8 | Measured hot-event contention and query plans. Unbounded history and observed RSS growth leave large-account and long-duration behavior uncertain. | No |
| Reliability | 8.5 | Recovery from database outage, service interruption and normal container replacement is verified. Backup restoration and ambiguous post-commit retry are open. | No for kata |
| DevOps and reproducibility | 8.5 | Clean lockfile installs, cold image builds and local CI commands passed. Mutable base tags and the absence of a hosted CI run limit reproducibility claims. | No; public CI optional |
| Maintainability | 8.5 | Small feature modules and narrow corrections are easy to trace. Repeated UI submission guards and the need for exclusive test databases add maintenance cost. | No |
| Documentation | 9 | Local setup, contract, source-indexed audit, actual performance limits, screen captures and evidence boundaries are documented. | Clear for technical docs |
| TDD and Git discipline | 8.5 | New red/green commits and the historical purchase pair are reproducible. An early catalog red snapshot lacks its harness, so its historical execution cannot be independently replayed. | Preserve history; complete originals required |
| Engineering trade-offs | 9 | Row locks fit one-event commands; retained snapshots protect purchased history; the report distinguishes measured contention from production capacity. | Clear |
| Submission readiness | 4 | The code is reviewable. The employer cannot receive or assess a compliant final package until the candidate completes the original records, reflection and link. | Yes |

The independent final reviewer challenged the newly added cancellation guard with two encodings of the same empty request and reproduced a new 400 on a valid operation. The coordinator recorded the failing case, implemented the correction and reran the integrated suite. The reviewer then reinspected the changed path. No outstanding critical or high correctness or security finding was identified in the assessed scope. Optional public hosting and hosted CI remain unverified.
