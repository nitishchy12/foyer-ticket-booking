# Report index

This directory holds two sequential, cross-referenced audit passes, not duplicate copies of the same report. Each file in `final-audit/` is written to extend and cite the matching root-level file rather than replace it (see, for example, `final-audit/SECURITY_AUDIT.md`'s link back to `security-audit.md` for the full advisory tables, or `final-audit/DEFECT_AND_FIX_LEDGER.md`'s explicit "earlier findings" link to `final-engineering-audit.md`). Deleting either side would break those citations and drop evidence, so both are kept.

- **`*.md` (this directory, lowercase)** — the first audit pass, dated December 11–13, 2026, against commit `98e3880` through the UI/HTTP fixes at `b0b1a5f`. Detailed per-route, per-dependency and per-endpoint findings; `final-engineering-audit.md` is its own roll-up.
- **`final-audit/*.md` (uppercase)** — the resumed, second audit pass, dated December 13, 2026, against commit `4aaaa90` through `52fd71d`/`d534d28`/`10d1485`. Builds on the first pass: new duplicate-submission fixes (UI-03/04/05), the finite-money migration (DB-04), cancellation content-type fixes (API-01/02), readiness-during-recovery (OPS-04), mutation testing, independent hidden-test simulation, performance measurement and the final scorecard. `final-audit/FINAL_ENGINEERING_AUDIT.md` is the latest overall roll-up and verdict.
- **`product-review/REVIEW.md`** — the current, in-progress round (this session and its immediate predecessor): checkout-recovery, filter-persistence, superseded-sign-in and 320px-reflow fixes, plus the re-verification and Docker/compose work recorded in this session.
- **`final-audit/screenshots/`** — real Chromium captures from the second pass's independent browser journey.

Read `final-audit/FINAL_ENGINEERING_AUDIT.md` first for the current overall state; it links out to both generations as needed.
