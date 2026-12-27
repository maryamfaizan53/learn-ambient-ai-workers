# Eval report: step 06

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/dedupe.test.ts](../test/evals/dedupe.test.ts) | 25 | 0 | 0 |
| [test/evals/triggers.test.ts](../test/evals/triggers.test.ts) | 17 | 0 | 0 |

Run it again: `npx vitest run test/evals/dedupe.test.ts test/evals/triggers.test.ts`

Nothing failed.

## With a live model or a real person

- None: this step's cases use a recorded model answer. **Not measured:** the live queue under a real provider.

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.
