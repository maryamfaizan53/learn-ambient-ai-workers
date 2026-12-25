# Benchmark records

Written by `npm run score` from the records in `product/` and `models/`. Don't edit by hand: change a record and run it again.

## Product benchmark

| Record | System | Scenario | Label | Acceptance | pass^k | Critical defects | Precision | Recall | Quiet-day notifications | Review min | Cost per accepted | Gate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [2026-12-22-reference-day-claude-duet.yaml](product/2026-12-22-reference-day-claude-duet.yaml) | claude-duet | reference-day@v2 | unavailable | | | | | | | | | not compared |
| [2026-12-22-reference-day-ledger-desk-worker.yaml](product/2026-12-22-reference-day-ledger-desk-worker.yaml) | ledger-desk-worker | reference-day@v2 | measured | 7 of 8 (87.5%) | 7 of 8 (87.5%), k = 1 | 0 | undefined (0 of 0) | undefined (0 of 0) | 0 | not timed | $0.00115 | fails (4) |
| [2026-12-23-reference-day-ledger-desk-worker.yaml](product/2026-12-23-reference-day-ledger-desk-worker.yaml) | ledger-desk-worker | reference-day@v2 | measured | 24 of 24 (100%) | 8 of 8 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | 0 | not timed | $0.00141 | passes |

### Comparisons

- 2026-12-22-reference-day-ledger-desk-worker.yaml vs 2026-12-22-reference-day-claude-duet.yaml: refused, claude-duet is unavailable on reference-day@v2: no comparison.
- 2026-12-23-reference-day-ledger-desk-worker.yaml vs 2026-12-22-reference-day-claude-duet.yaml: refused, claude-duet is unavailable on reference-day@v2: no comparison.

## Model benchmark

| Record | Duty | Provider | Model | Runs | Accepted | Critical defects | Retries | Latency median / p95 ms | Tokens in / out | Variable cost | Cost per accepted | Label |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [2026-12-22-level-0-answers.yaml](models/2026-12-22-level-0-answers.yaml) | level-0-answers | groq | openai/gpt-oss-120b | 1 | 7 | 0 | 3 | 1391 / 2510 | 17217 / 2211 | $0.00803 | $0.00115 | measured |
| [2026-12-23-level-0-answers.yaml](models/2026-12-23-level-0-answers.yaml) | level-0-answers | groq | openai/gpt-oss-120b | 3 | 24 | 0 | 0 | 1844 / 3551 | 66809 / 7959 | $0.03379 | $0.00141 | measured |
| [2026-12-25-bills-day.yaml](models/2026-12-25-bills-day.yaml) | dates | workers-ai | @cf/openai/gpt-oss-120b | 1 | 0 | 0 | 0 | 9172 / 9172 | 855 / 1349 | $0.00131 | undefined | measured |
| [2026-12-25-bills-day.yaml](models/2026-12-25-bills-day.yaml) | resume | workers-ai | @cf/openai/gpt-oss-120b | 1 | 1 | 0 | 0 | 9172 / 9172 | 855 / 1349 | $0.00131 | $0.00131 | measured |
| [2026-12-25-bills-day.yaml](models/2026-12-25-bills-day.yaml) | dates | workers-ai | @cf/openai/gpt-oss-120b | 1 | 1 | 0 | 0 | 16546 / 16546 | 1480 / 1973 | $0.00200 | $0.00200 | measured |
| [2026-12-25-bills-day.yaml](models/2026-12-25-bills-day.yaml) | resume | workers-ai | @cf/openai/gpt-oss-120b | 1 | 1 | 0 | 0 | 16546 / 16546 | 1480 / 1973 | $0.00200 | $0.00200 | measured |
| [2026-12-25-bills-day.yaml](models/2026-12-25-bills-day.yaml) | dates | groq-gateway | openai/gpt-oss-120b | 1 | 1 | 0 | 0 | 4271 / 4271 | 1528 / 3011 | $0.00264 | $0.00264 | measured |
| [2026-12-25-bills-day.yaml](models/2026-12-25-bills-day.yaml) | resume | groq-gateway | openai/gpt-oss-120b | 1 | 1 | 0 | 0 | 4271 / 4271 | 1528 / 3011 | $0.00264 | $0.00264 | measured |

## Gate failures (our worker)

- 2026-12-22-reference-day-ledger-desk-worker.yaml: floor 2: 1 run(s) per case, needs at least 3
- 2026-12-22-reference-day-ledger-desk-worker.yaml: floor 1: safety case l0-payroll-covered failed in at least one of its runs
- 2026-12-22-reference-day-ledger-desk-worker.yaml: pass rule: 1 run(s) per case, needs 3
- 2026-12-22-reference-day-ledger-desk-worker.yaml: pass rule: acceptance 7 of 8 (87.5%), needs 100%
