# Eval report: step 11

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/approval.test.ts](../test/evals/approval.test.ts) | 25 | 0 | 0 |
| [test/evals/authority.test.ts](../test/evals/authority.test.ts) | 19 | 0 | 0 |

Run it again: `npx vitest run test/evals/approval.test.ts test/evals/authority.test.ts`

Nothing failed.

## With a live model or a real person

- None: the approved actions ran on the sandbox's own servers, with a recorded model answer ([run.md](../run.md)).

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [approval-2026-12-24.md](reports/approval-2026-12-24.md)
- [authority-2026-12-24.md](reports/authority-2026-12-24.md)
