# Verification: step 09, 24 December 2026, not yet committed

The commit's short hash goes here when I tag the step. Until the live runs, this file shows what is proven and what is not.

| Level | What ran | Result | Evidence |
| --- | --- | --- | --- |
| 1. Source code | typecheck, architecture check | pass | `npm run typecheck`, `npm run check:architecture` |
| 2. Automated tests | the full test suite, with recorded or scripted answers and no key | 886 of 914 pass, 24 skipped, 4 fail (below) | the run of 24 Dec, in four parts |
| 2. Automated tests | the `memory` suite | pass | `evals/reports/memory-2026-12-23.md` |
| 2. Automated tests | the whole reference day, with the scripted stand-in | every check passes | `evals/reports/reference-day-stand-in-2026-12-23.md` |
| 2. Automated tests | a real restart of every Durable Object, at three points of the day | pass | `npm run test:restart` |
| 2. Automated tests | a live recording stopped by a daily limit goes on where it stopped, and asks nothing twice | pass, with the stand-in | `test/replay/continue.test.ts`, `test/scripts/patient.test.ts` (after the full run) |
| 2. Automated tests | the reference day on Groq and on Workers AI, three runs each | **not run** | needs a model that qualified on each provider for all three duties |
| 3. Browser | the inbox at 07:30, 08:30 and after a restart | **not run** | nothing is deployed; `verification/browser/` |
| 4. Domain | the answer key, with the stand-in only | pass, but it proves the code, not a model | the same report |
| 4. Domain | at least three cases of my own | **not written yet** | `verification/oracle.md` |

Browser driver, and why: _my choice, to write before the run_.

## What failed and what I changed

- **Four tests fail, all carried from earlier steps.** One is the recorded level-0 payroll answer copied from an old run, which doesn't cite the bank balance (step 1's newer recording passes 8 of 8). Three are plugin tests that look for the Academy's `plugin/` folder, which this fork doesn't have.
- **The model port sent no output limit**, so one provider cut answers off at its own default. The port now sends a limit and names a cut-off answer. The earlier qualification records stay in step 3's history, and those models are measured again.
- **A recording stopped by a free plan's daily limit lost its work.** It now keeps every answer and goes on with the same command.
- **Deleting a company left data behind** in the tables steps 4 to 8 added. Fixed here, with a test. The earlier step folders still have the gap.
- **An alert interrupted by a crash goes out up to 5 minutes late**, when the crashed run's claim ends. It is never lost or sent twice. The restart test states it.

## What this does not prove

- That any model gets this day right: no provider has run it.
- That the deployed worker, Neon, Cloudflare Queues or AI Gateway behave the same: every test uses a local Postgres and a local queue.
- That my worker is better than the reference product. Its record is unavailable (`benchmarks/product/2026-12-22-reference-day-claude-duet.yaml`), so no comparison is claimed.
- That corrections help Nadia, or that 30 and 90 days are the right lengths: only the tests have used them.
- That Nadia finds the 90-day question about her alert times useful: it is tested, never used by a person.
