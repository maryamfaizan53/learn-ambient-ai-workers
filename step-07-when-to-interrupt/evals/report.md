# Eval report: step 07

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/alerts.test.ts](../test/evals/alerts.test.ts) | 18 | 0 | 0 |

Run it again: `npx vitest run test/evals/alerts.test.ts`

Nothing failed.

## With a live model or a real person

- **Measured**, sorting mail and bank rows: `gpt-oss-120b` qualified on Groq and on Workers AI with 63 of 63, on the third version of the prompt. The attempts before it got 36 and 60 of 63 ([classify-qualification](reports/classify-qualification.md)).
- **Recorded** live answers, 108 days on each provider, 78 of them quiet: precision 33 of 33, recall 33 of 33, no quiet-day interruption ([alerts](reports/alerts-2026-12-26.md); what was repaired first is in [alerts-changes](reports/alerts-changes.md)).

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [alerts-2026-12-22.md](reports/alerts-2026-12-22.md)
- [alerts-2026-12-23.md](reports/alerts-2026-12-23.md)
- [alerts-2026-12-26.md](reports/alerts-2026-12-26.md)
- [alerts-changes.md](reports/alerts-changes.md)
- [classify-qualification.md](reports/classify-qualification.md)
