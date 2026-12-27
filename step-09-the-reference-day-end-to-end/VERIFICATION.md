# Verification: step 09, 27 December 2026

The code and tests here are those of the commit tagged `step-09-done-v2` (27 December 2026). This file shows what is proven and what is not.

| Level | What ran | Result | Evidence |
| --- | --- | --- | --- |
| 1. Source code | typecheck, architecture check | pass | `npm run typecheck`, `npm run check:architecture` |
| 2. Automated tests | the full test suite, with recorded or scripted answers and no key | 935 of 960 pass, 25 skipped, none fails (below). That was before the sources repair of the same day; after it, every test file it affects ran again: 307 pass, 5 skipped, none fails. After the brief was added to the inbox page, the same once more: 124 pass, 3 skipped, none fails | the runs of 27 Dec |
| 2. Automated tests | the `memory` suite | pass | `evals/reports/memory-2026-12-23.md` |
| 2. Automated tests | the whole reference day, with the scripted stand-in | every check passes | `evals/reports/reference-day-stand-in-2026-12-23.md` |
| 2. Automated tests | a real restart of every Durable Object, at three points of the day | pass | `npm run test:restart` |
| 2. Automated tests | a live recording stopped by a daily limit goes on where it stopped, and asks nothing twice | pass, with the stand-in | `test/replay/continue.test.ts`, `test/scripts/patient.test.ts` |
| 2. Live runs | the reference day on Groq and on Workers AI, three runs each | **3 of 3 on each**, every check, after repairs (below) | `evals/reports/reference-day-groq-gateway-2026-12-25.md`, `evals/reports/reference-day-workers-ai-2026-12-26.md` |
| 3. Browser | the inbox page at 07:30, 08:30 and after a restart, from a recorded live day | **partly run**: on this computer, not on staging and without my sign-in. all three moments are right, after a repair: at first the page at 07:30 didn't show the brief | `verification/browser/` |
| 4. Domain | the answer key, on the six live runs | every check passes | the same two reports |
| 4. Domain | at least three cases of my own | the figure and the decision are right in 3 of 3; by my full rule, which also asks for every source, **0 of 3 matched at first, and 3 of 3 after a repair** | `verification/oracle.md` |

Browser driver: Microsoft Edge, headless, started by Claude.

## What failed and what I changed

- **The first live days failed.** Workers AI passed 0 of 3 on 25 December, and Groq's first run failed too. The worker was repaired after reading those failures, so the passes that followed are weaker evidence than a first pass (`evals/reports/reference-day-changes.md`). The failed runs stay in `evals/replay/earlier/`.
- **My own cases found a gap the answer key didn't.** The worker's figures and decisions are right, but it didn't name every source: not payroll when it offers Thursday, nothing on a refused option, and not the opening balance for Monday. It was repaired on 27 December 2026 and the recorded runs were played again: 3 of 3 match. The first result stays in the file. The repair followed the reading of these same cases, so the second result is weaker evidence. I wrote the cases after the runs, and two of the three are also in the answer key.
- **The browser found a gap the tests didn't.** At 07:30 the inbox page showed the two duties but not the brief itself. Now the owner's last brief is on her page and in the chat, for the owner only, with a safety test (`IN17`).
- **A payroll document that disappears stopped the worker.** If it was gone when the next bank row came, the worker failed with an error instead of telling her. Found while repairing the sources. Now the options are withdrawn with that reason, with a test, from this step on. Steps 4 to 8 still have the gap.
- **Four tests failed in the full run of 24 December.** One was an old level-0 payroll recording, since replaced by a newer one. The three plugin tests look for the Academy's `plugin/` folder, which this fork doesn't have; they are now skipped, not passed, and are 3 of the 25 skipped.
- **The model port sent no output limit**, so one provider cut answers off at its own default. The port now sends a limit and names a cut-off answer. The earlier qualification records stay in step 3's history, and those models are measured again.
- **A recording stopped by a free plan's daily limit lost its work.** It now keeps every answer and goes on with the same command.
- **Deleting a company left data behind** in the tables steps 4 to 8 added. Fixed here, with a test. The earlier step folders still have the gap.
- **An alert interrupted by a crash goes out up to 5 minutes late**, when the crashed run's claim ends. It is never lost or sent twice. The restart test states it.

## What this does not prove

- That a model gets this day right every time: it passed three runs on each provider, on one simulated day, after repairs.
- That the inbox works on staging after a real sign-in, or that its buttons work in a browser: the browser only opened the page, on this computer.
- That the deployed worker, Neon, Cloudflare Queues or AI Gateway behave the same: every test uses a local Postgres and a local queue.
- That my worker is better than the reference product. Its record is unavailable (`benchmarks/product/2026-12-22-reference-day-claude-duet.yaml`), so no comparison is claimed.
- That corrections help Nadia, or that 30 and 90 days are the right lengths: only the tests have used them.
- That Nadia finds the 90-day question about her alert times useful: it is tested, never used by a person.
