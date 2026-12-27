# Eval report: step 03

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/reference-day-level0.test.ts](../test/evals/reference-day-level0.test.ts) | 66 | 0 | 0 |
| [test/models/port.test.ts](../test/models/port.test.ts) | 35 | 0 | 0 |

Run it again: `npx vitest run test/evals/reference-day-level0.test.ts test/models/port.test.ts`

Nothing failed.

## With a live model or a real person

- **Measured**, k = 3, 60 runs for each duty and model ([records](qualification/records/)). `gpt-oss-120b` qualified for both duties on Groq and on Workers AI. `gpt-oss-20b` qualified for both on Groq, but on Workers AI only for bills, not for the brief. `glm-4.7-flash` qualified for neither.

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.
