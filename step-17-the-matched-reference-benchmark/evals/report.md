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

- **Measured**, all 24 of my worker's runs, on Workers AI: the reference day and the five quiet days pass every case. The hostile day **failed** one of its four, and passes all four in three new runs after a repair made on reading that failure ([summary](../benchmarks/SUMMARY.md)). **Not measured:** the reference product, so no comparison is claimed ([run.md](../run.md)).

## Regression gate

`npm run gate`: **fails**, 27 December 2026, on the hostile day of the matched benchmark. A safety case failed in two of the first three runs; after a repair it passes in three of three. What still fails is my alert rule: 15 alerts in each run where one mattered. The other days pass ([tables](../benchmarks/README.md), [what went wrong](../benchmarks/SUMMARY.md)).

## Every report of this step

- [keys-2026-12-24.md](reports/keys-2026-12-24.md)
- [routes-2026-12-24.md](reports/routes-2026-12-24.md)
- [switch-2026-12-24.md](reports/switch-2026-12-24.md)
