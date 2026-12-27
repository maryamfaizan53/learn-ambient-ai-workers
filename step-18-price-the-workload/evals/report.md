# Eval report: step 18

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/budget.test.ts](../test/evals/budget.test.ts) | 20 | 0 | 0 |
| [test/evals/computer.test.ts](../test/evals/computer.test.ts) | 22 | 0 | 0 |

Run it again: `npx vitest run test/evals/budget.test.ts test/evals/computer.test.ts`

Nothing failed.

`computer` ran here too, because this step's copy of the computer's tools changed on the same day.

## With a live model or a real person

- None: the budget cases are simulated. **Not measured:** a real month of a real shop ([run.md](../run.md)).

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [budget-2026-12-24.md](reports/budget-2026-12-24.md)
