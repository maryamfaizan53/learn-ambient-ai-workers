# Eval report: step 15

Run on 27 December 2026, on this step's own code, with recorded or scripted answers and no key. Written by Claude from the test runner's results.

## This step's own suite

| Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- |
| [test/evals/computer.test.ts](../test/evals/computer.test.ts) | 22 | 0 | 0 |
| [test/evals/keys.test.ts](../test/evals/keys.test.ts) | 13 | 0 | 0 |
| [test/evals/switch.test.ts](../test/evals/switch.test.ts) | 16 | 0 | 0 |

Run it again: `npx vitest run test/evals/computer.test.ts test/evals/keys.test.ts test/evals/switch.test.ts`

Nothing failed.

`computer` ran here too, because this step's copy of the computer's tools changed on the same day.

## With a live model or a real person

- **Measured** ([run.md](../run.md)): Groq to Workers AI, 16 of 16 checks, passed. Workers AI to Groq **failed twice**, 15 of 16 (the brief ran out of its 60 seconds) and 13 of 16 (no option at 08:30), and passed 16 of 16 after both were repaired. The repairs came after reading the failures, so this pass is weaker evidence. Groq prohibited: 0 requests sent, 16 of 16, passed.
- **Not checked:** the zero requests against AI Gateway's own log.

## Regression gate

`npm run gate`: **passes**, 27 December 2026. It judges the latest level-0 record of the worker (23 December 2026, Groq, 24 of 24), carried from step 2, so it shows that record still meets my floors, not that this step's new work was measured.

## Every report of this step

- [keys-2026-12-24.md](reports/keys-2026-12-24.md)
- [switch-2026-12-24.md](reports/switch-2026-12-24.md)
