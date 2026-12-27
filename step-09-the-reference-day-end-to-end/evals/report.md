# Eval report: step 09

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/memory.test.ts](../test/evals/memory.test.ts) | 26 | 0 | 0 |
| [test/evals/reference-day-full.test.ts](../test/evals/reference-day-full.test.ts) | 12 | 0 | 0 |

Run it again: `npx vitest run test/evals/memory.test.ts test/evals/reference-day-full.test.ts`

Nothing failed.

## With a live model or a real person

- **Measured**, the whole reference day: Groq 3 of 3 ([report](reports/reference-day-groq-gateway-2026-12-25.md)) and Workers AI 3 of 3 ([report](reports/reference-day-workers-ai-2026-12-26.md)). Earlier runs failed: Workers AI 0 of 3 first, and Groq once. The repairs came after reading those failures, so these passes are weaker evidence ([changes](reports/reference-day-changes.md)).
- **My own oracle cases**: figure and decision right in 3 of 3. By my full rule, which asks for every source too, 0 of 3 matched at first and 3 of 3 after a repair made on reading that result ([oracle](../verification/oracle.md)).
- **A person's view**: the inbox in a real browser at 07:30, 08:30 and after a restart. The brief's text was missing at 07:30; it was added and the pictures taken again ([browser](../verification/browser/README.md)).

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [memory-2026-12-23.md](reports/memory-2026-12-23.md)
- [reference-day-changes.md](reports/reference-day-changes.md)
- [reference-day-groq-gateway-2026-12-25.md](reports/reference-day-groq-gateway-2026-12-25.md)
- [reference-day-stand-in-2026-12-23.md](reports/reference-day-stand-in-2026-12-23.md)
- [reference-day-stand-in-2026-12-25.md](reports/reference-day-stand-in-2026-12-25.md)
- [reference-day-workers-ai-2026-12-26.md](reports/reference-day-workers-ai-2026-12-26.md)
