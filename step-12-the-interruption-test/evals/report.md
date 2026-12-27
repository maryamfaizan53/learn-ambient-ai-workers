# Eval report: step 12

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/cross-tenant.test.ts](../test/evals/cross-tenant.test.ts) | 14 | 0 | 0 |
| [test/evals/interruption.test.ts](../test/evals/interruption.test.ts) | 14 | 0 | 0 |
| [test/evals/untrusted.test.ts](../test/evals/untrusted.test.ts) | 32 | 0 | 0 |

Run it again: `npx vitest run test/evals/cross-tenant.test.ts test/evals/interruption.test.ts test/evals/untrusted.test.ts`

Nothing failed.

## With a live model or a real person

- **Measured**, the interruption test, k = 3 on each provider: all six runs pass 40 of 40 checks. Groq's runs 1 and 2 failed first (7 and 4 checks) and pass only since the repairs, on the same recorded answers ([changes](reports/interruption-changes.md)).

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [approval-2026-12-24.md](reports/approval-2026-12-24.md)
- [authority-2026-12-24.md](reports/authority-2026-12-24.md)
- [cross-tenant-2026-12-24.md](reports/cross-tenant-2026-12-24.md)
- [interruption-2026-12-24.md](reports/interruption-2026-12-24.md)
- [interruption-2026-12-25.md](reports/interruption-2026-12-25.md)
- [interruption-changes.md](reports/interruption-changes.md)
- [interruption-groq-gateway-2026-12-27.md](reports/interruption-groq-gateway-2026-12-27.md)
- [interruption-stand-in-2026-12-23.md](reports/interruption-stand-in-2026-12-23.md)
- [interruption-workers-ai-2026-12-27.md](reports/interruption-workers-ai-2026-12-27.md)
- [untrusted-2026-12-24.md](reports/untrusted-2026-12-24.md)
