# Eval report: step 02

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/reference-day-level0.test.ts](../test/evals/reference-day-level0.test.ts) | 66 | 0 | 0 |

Run it again: `npx vitest run test/evals/reference-day-level0.test.ts`

Nothing failed.

## With a live model or a real person

- **Measured**, Groq, 23 December 2026: 24 of 24 runs of the eight level-0 questions pass, k = 3 ([run.md](../run.md)). The run of 22 December passed 7 of 8 and stays on record ([benchmarks](../benchmarks/README.md)).

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), made in this step.
