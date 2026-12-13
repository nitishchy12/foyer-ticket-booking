# Candidate review worksheet

For Nitish Kumar Choudhary to complete personally. Each item is open. Use a checkout at a recorded commit and the disposable test databases described in the README. Record what you ran or inspected, what you observed and any disagreement with the design. A test report can support an observation without establishing who performed the review.

**Review date and Git revision:** ____________________
**Local environment:** ____________________

| Reviewed | Inspect or exercise | Interview question and reasoning to demonstrate |
|---|---|---|
| [ ] Architecture | Follow a real purchase from the [client](../apps/web/src/events/BookingDialog.tsx) through the [router](../apps/api/src/bookings.ts) and inspect the [journey](../e2e/tests/booking.spec.ts). | At what point can the client show a receipt? Locate the database commit and the independent HTTP response. |
| [ ] Authentication | Trace normalization, hashing, token issuance and expiry in [auth.ts](../apps/api/src/auth.ts). Run the [authentication suite](../apps/api/tests/auth.test.cjs). | What survives refreshing a tab and what survives logout? Explain token lifetime, storage and current-account lookup. |
| [ ] Authorization | Trace the [admin middleware](../apps/api/src/shared.ts), [admin seed](../apps/api/src/seed.ts), [seed cases](../apps/api/tests/seed.test.cjs) and [cancellation tests](../apps/api/tests/cancellation.test.cjs). | Who supplies the role and how is receipt ownership enforced? Identify both server-side checks. |
| [ ] Schema | Compare the [Prisma model](../apps/api/prisma/schema.prisma), [SQL migration](../apps/api/prisma/migrations/202612110001_initial/migration.sql) and [catalog tests](../apps/api/tests/events.test.cjs). | Which invariants survive an independent direct write? Distinguish row constraints, foreign keys and cross-row conservation. |
| [ ] Purchase transaction | Inspect the [purchase](../apps/api/src/bookings.ts) and reproduce the [forced insert failure](../apps/api/tests/bookings.test.cjs). | What would two autocommit writes leave behind? Show the seat and receipt assertions after failure. |
| [ ] Capacity and receipt pricing | Inspect [add-seats](../apps/api/src/events.ts), [purchase tests](../apps/api/tests/bookings.test.cjs) and [history tests](../apps/api/tests/history.test.cjs). | Why store capacity, availability, unit price and total separately? Derive a bound and explain a receipt after repricing. |
| [ ] Cancellation | Inspect [cancel](../apps/api/src/bookings.ts) and run the [duplicate cancellation cases](../apps/api/tests/cancellation.test.cjs). | Why does a repeat restore zero extra seats and return 409? Contrast its database effect with its HTTP response. |
| [ ] Concurrency | Follow the [event lock](../apps/api/src/shared.ts) and [independent contention scenarios](../apps/api/audit/inventory.audit.cjs). Inspect the count queries. | Can a queued request book after the event begins? Explain the placement of the clock read and how to demonstrate a real lock wait. |
| [ ] Test strategy | Inspect the [Jest harness](../apps/api/tests/harness.cjs), [component cases](../apps/web/tests/catalog.test.tsx) and [browser runner](../e2e/run.mjs). | Which failure could each layer miss? Explain fixture cleanup, API stubbing and the real database boundary. |
| [ ] TDD history | Compare `git show 6489b1b` and `git show 0241951`. Follow the [isolated replay](../reports/test-quality-audit.md). | Why was red caused by missing behavior? Show one assertion that stayed unchanged and turned green. |
| [ ] Docker and recovery | Inspect [startup dependencies](../compose.yaml) and reproduce the [disposable persistence smoke](../e2e/compose-smoke.mjs). | How do you establish that a replacement container read the same persisted booking? Explain the volume and the stable identifiers. |
| [ ] CI and delivery | Read the [workflow](../.github/workflows/quality.yml) and compare its steps with the [browser check](../e2e/tests/booking.spec.ts). | Which results have local evidence and which require a hosted runner? Explain failure propagation, uploaded artifacts and coverage targets. |
| [ ] Security decisions | Compare [request handling](../apps/api/src/app.ts), [networking](../compose.yaml), [HTTP tests](../apps/api/tests/http.test.cjs) and the [dependency audit](../reports/security-audit.md). | What risk remains after a clean runtime npm audit? Explain dependency reachability, privileges and operational scope. |
| [ ] AI-assisted work | Compare the [AI disclosure](../README.md#my-ai-usage), [conversation inventory](../docs/ai-usage/README.md) and [test-quality findings](../reports/test-quality-audit.md). | Which claim did you personally check? Identify the artifact, result, disagreement or change, and what Codex did. |
| [ ] Known limitations | Inspect [purchase and history](../apps/api/src/bookings.ts), [same-account contention](../apps/api/audit/inventory.audit.cjs) and [architecture decisions](architecture-decisions.md). | A purchase commits and the response disappears. How would you investigate safely? Explain why an automatic retry can place a new order. |

## Candidate's own observations

- Commands run or files inspected, with dates and results: ____________________
- One design trade-off I can explain and the evidence I used: ____________________
- A failure, uncertainty or limitation I investigated: ____________________
- AI-assisted work I accepted, corrected or rejected, and why: ____________________
- Changes I personally made, with commit references if applicable: ____________________
- How AI affected my workflow in this assessment: ____________________
- Questions or review items still open: ____________________

After completion, add the candidate's own reflection to the README and retain only observations the candidate can substantiate.
