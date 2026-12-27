# Eval report: step 14

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/computer.test.ts](../test/evals/computer.test.ts) | 22 | 0 | 0 |

Run it again: `npx vitest run test/evals/computer.test.ts`

Nothing failed.

## With a live model or a real person

- **Measured**, the computer's tools, k = 3. Workers AI: **the close failed 0 of 3**, everything else 3 of 3 ([first report](reports/earlier/computer-workers-ai-2026-12-27-first.md)). Groq, after a first repair: **the close 2 of 3, the balance 3 of 4**, everything else 3 of 3 ([second report](reports/earlier/computer-groq-gateway-2026-12-27-second.md)). Groq, after a second repair: the close 3 of 3, but **the balance 2 of 3**, so it still fails on Groq ([third report](reports/earlier/computer-groq-gateway-2026-12-27-third.md)). Workers AI, after the second repair: every check 3 of 3 ([fourth report](reports/computer-workers-ai-2026-12-27.md)). Groq, after a third repair: 10 of 11 answers pass, the balance fails once on how its source is written, and the daily limit stopped the run ([fifth report](reports/earlier/computer-groq-gateway-2026-12-27-fifth-unfinished.md)); so the suite still fails on Groq. Why, and both repairs, are in [run.md](../run.md).
- **Not measured:** Cloudflare's own containers, which need a paid plan.

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [computer-2026-12-24.md](reports/computer-2026-12-24.md)
- [computer-drill-idle-2026-12-24.md](reports/computer-drill-idle-2026-12-24.md)
- [computer-drill-restart-2026-12-24.md](reports/computer-drill-restart-2026-12-24.md)
- [computer-workbook-sources-2026-12-24.md](reports/computer-workbook-sources-2026-12-24.md)
- [computer-workers-ai-2026-12-27.md](reports/computer-workers-ai-2026-12-27.md)
