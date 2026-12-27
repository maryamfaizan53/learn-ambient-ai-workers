# Eval report: step 10

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/identity.test.ts](../test/evals/identity.test.ts) | 23 | 0 | 0 |

Run it again: `npx vitest run test/evals/identity.test.ts`

Nothing failed.

## With a live model or a real person

- None. **Not measured:** a real address, a real signature on an email, and a key from Cloudflare's store ([run.md](../run.md)).

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [identity-2026-12-23.md](reports/identity-2026-12-23.md)
- [identity-day-2026-12-23.md](reports/identity-day-2026-12-23.md)
