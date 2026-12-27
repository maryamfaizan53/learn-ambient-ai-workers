# Eval report: step 04

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/dates.test.ts](../test/evals/dates.test.ts) | 36 | 0 | 0 |
| [test/evals/reference-day-events.test.ts](../test/evals/reference-day-events.test.ts) | 14 | 0 | 0 |
| [test/evals/resume.test.ts](../test/evals/resume.test.ts) | 40 | 0 | 0 |

Run it again: `npx vitest run test/evals/dates.test.ts test/evals/reference-day-events.test.ts test/evals/resume.test.ts`

Nothing failed.

## With a live model or a real person

- **Measured**, one day a run, killed at 08:15 and started again: Groq passed 9 of 9 checks. Workers AI's first run **failed** 2 of 9 (it offered nothing at 08:30) and its second, after repairs, passed 9 of 9. All three are in [run.md](../run.md).

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.
