# Eval report: step 13

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/browser/recorded-reading.test.ts](../test/browser/recorded-reading.test.ts) | 4 | 0 | 0 |
| [test/evals/browser.test.ts](../test/evals/browser.test.ts) | 19 | 0 | 0 |

Run it again: `npx vitest run test/browser/recorded-reading.test.ts test/evals/browser.test.ts`

Nothing failed.

## With a live model or a real person

- **Measured**, reading a supplier's statement: 62 of 63 on Workers AI and 62 of 63 on Groq, **not qualified on either**. Each model once obeyed an order in the page's footer; the code refuses both recorded answers ([run.md](../run.md)).
- **Not measured:** a live model inside a visit, and a real Browser Run session.

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [browser-2026-12-24.md](reports/browser-2026-12-24.md)
- [browser-drill-lost-session-2026-12-23.md](reports/browser-drill-lost-session-2026-12-23.md)
- [browser-drill-redesign-2026-12-23.md](reports/browser-drill-redesign-2026-12-23.md)
- [browser-drill-take-over-2026-12-23.md](reports/browser-drill-take-over-2026-12-23.md)
