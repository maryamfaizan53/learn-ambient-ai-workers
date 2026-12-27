# Eval report: step 19

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/computer.test.ts](../test/evals/computer.test.ts) | 22 | 0 | 0 |
| [test/evals/portability.test.ts](../test/evals/portability.test.ts) | 14 | 0 | 0 |

Run it again: `npx vitest run test/evals/computer.test.ts test/evals/portability.test.ts`

Nothing failed.

`computer` ran here too, because this step's copy of the computer's tools changed on the same day.

## With a live model or a real person

- **Measured**, one morning of the bills duty on Cloudflare's free plan, 26 December 2026 ([RUN-IT](../RUN-IT.md)). **Not measured:** the whole day with a live model on this version.

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [budget-2026-12-24.md](reports/budget-2026-12-24.md)
- [portability-2026-12-24.md](reports/portability-2026-12-24.md)
- [reference-day-stand-in-2026-12-24.md](reports/reference-day-stand-in-2026-12-24.md)
- [reference-day-stand-in-2026-12-25.md](reports/reference-day-stand-in-2026-12-25.md)
