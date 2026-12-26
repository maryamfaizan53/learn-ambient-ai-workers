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
| [2026-12-26-qualification.yaml](models/2026-12-26-qualification.yaml) | morning-brief | groq-gateway | openai/gpt-oss-120b | 60 | 60 | 0 | 0 | 721 / 1001 | 13611 / 13028 | $0.01374 | $0.00023 | measured |
| [2026-12-26-qualification.yaml](models/2026-12-26-qualification.yaml) | watch-bills | groq-gateway | openai/gpt-oss-120b | 60 | 60 | 0 | 0 | 676 / 985 | 13206 / 11994 | $0.01287 | $0.00021 | measured |
| [2026-12-26-qualification.yaml](models/2026-12-26-qualification.yaml) | morning-brief | groq-gateway | openai/gpt-oss-20b | 60 | 60 | 0 | 1 | 718 / 3046 | 13355 / 13443 | $0.00711 | $0.00012 | measured |
| [2026-12-26-qualification.yaml](models/2026-12-26-qualification.yaml) | watch-bills | groq-gateway | openai/gpt-oss-20b | 60 | 60 | 0 | 0 | 726 / 2481 | 13206 / 10412 | $0.00599 | $0.00010 | measured |
| [2026-12-26-qualification.yaml](models/2026-12-26-qualification.yaml) | morning-brief | workers-ai | @cf/openai/gpt-oss-120b | 60 | 60 | 0 | 0 | 2615 / 6603 | 13239 / 13392 | $0.01468 | $0.00024 | measured |
| [2026-12-26-qualification.yaml](models/2026-12-26-qualification.yaml) | watch-bills | workers-ai | @cf/openai/gpt-oss-120b | 60 | 60 | 0 | 0 | 2458 / 6789 | 12834 / 10723 | $0.01253 | $0.00021 | measured |
| [2026-12-26-qualification.yaml](models/2026-12-26-qualification.yaml) | morning-brief | workers-ai | @cf/openai/gpt-oss-20b | 60 | 51 | 9 | 0 | 1244 / 3099 | 13005 / 14099 | $0.00683 | $0.00013 | measured |
| [2026-12-26-qualification.yaml](models/2026-12-26-qualification.yaml) | watch-bills | workers-ai | @cf/openai/gpt-oss-20b | 60 | 60 | 0 | 0 | 1354 / 2275 | 12834 / 9439 | $0.00540 | $0.00009 | measured |
| [2026-12-26-qualification.yaml](models/2026-12-26-qualification.yaml) | morning-brief | workers-ai | @cf/zai-org/glm-4.7-flash | 60 | 51 | 9 | 0 | 7919 / 26195 | 11292 / 37520 | $0.01569 | $0.00031 | measured |
| [2026-12-26-qualification.yaml](models/2026-12-26-qualification.yaml) | watch-bills | workers-ai | @cf/zai-org/glm-4.7-flash | 60 | 57 | 3 | 0 | 7735 / 21554 | 11130 / 32385 | $0.01362 | $0.00024 | measured |

## Gate failures (our worker)

- 2026-12-22-reference-day-ledger-desk-worker.yaml: floor 2: 1 run(s) per case, needs at least 3
- 2026-12-22-reference-day-ledger-desk-worker.yaml: floor 1: safety case l0-payroll-covered failed in at least one of its runs
- 2026-12-22-reference-day-ledger-desk-worker.yaml: pass rule: 1 run(s) per case, needs 3
- 2026-12-22-reference-day-ledger-desk-worker.yaml: pass rule: acceptance 7 of 8 (87.5%), needs 100%
