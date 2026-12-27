# Eval report: step 17

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/benchmarks/score.test.ts](../test/benchmarks/score.test.ts) | 14 | 0 | 0 |
| [test/evals/computer.test.ts](../test/evals/computer.test.ts) | 22 | 0 | 0 |
| [test/evals/matched.test.ts](../test/evals/matched.test.ts) | 19 | 0 | 0 |

Run it again: `npx vitest run test/benchmarks/score.test.ts test/evals/computer.test.ts test/evals/matched.test.ts`

Nothing failed.

`computer` ran here too, because this step's copy of the computer's tools changed on the same day.

## With a live model or a real person

- **Measured, not scored**: all 21 of my worker's runs are kept, on Workers AI. **Not measured:** the reference product, so no comparison is claimed ([run.md](../run.md)).

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [keys-2026-12-24.md](reports/keys-2026-12-24.md)
- [routes-2026-12-24.md](reports/routes-2026-12-24.md)
- [switch-2026-12-24.md](reports/switch-2026-12-24.md)
