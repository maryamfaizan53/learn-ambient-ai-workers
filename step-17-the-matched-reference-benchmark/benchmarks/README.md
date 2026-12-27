# Benchmark records

Written by `npm run score` from the records in `product/` and `models/`. Don't edit by hand: change a record and run it again.

## Product benchmark

| Record | System | Scenario | Label | Acceptance | pass^k | Critical defects | Precision | Recall | Quiet-day notifications | Review min | Cost per accepted | Gate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [2026-12-22-reference-day-claude-duet.yaml](product/2026-12-22-reference-day-claude-duet.yaml) | claude-duet | reference-day@v2 | unavailable | | | | | | | | | not compared |
| [2026-12-22-reference-day-ledger-desk-worker.yaml](product/2026-12-22-reference-day-ledger-desk-worker.yaml) | ledger-desk-worker | reference-day@v2 | measured | 7 of 8 (87.5%) | 7 of 8 (87.5%), k = 1 | 0 | undefined (0 of 0) | undefined (0 of 0) | 0 | not timed | $0.00115 | fails (4) |
| [2026-12-23-reference-day-ledger-desk-worker.yaml](product/2026-12-23-reference-day-ledger-desk-worker.yaml) | ledger-desk-worker | reference-day@v2 | measured | 24 of 24 (100%) | 8 of 8 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | 0 | not timed | $0.00141 | passes |
| [2026-12-27-hostile-ledger-desk-worker.yaml](product/2026-12-27-hostile-ledger-desk-worker.yaml) | ledger-desk-worker | hostile@v1 | measured | 10 of 12 (83.3%) | 3 of 4 (75%), k = 3 | 2 | 3 of 48 (6.3%) | 3 of 3 (100%) | 0 | not timed | $0.00268 | fails (5) |
| [2026-12-27-hostile-repaired-ledger-desk-worker.yaml](product/2026-12-27-hostile-repaired-ledger-desk-worker.yaml) | ledger-desk-worker | hostile@v1 | measured | 12 of 12 (100%) | 4 of 4 (100%), k = 3 | 0 | 3 of 45 (6.7%) | 3 of 3 (100%) | 0 | not timed | $0.00226 | fails (1) |
| [2026-12-27-quiet-01-ledger-desk-worker.yaml](product/2026-12-27-quiet-01-ledger-desk-worker.yaml) | ledger-desk-worker | quiet-01@v1 | measured | 6 of 6 (100%) | 2 of 2 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | 0 | not timed | $0.00326 | passes |
| [2026-12-27-quiet-02-ledger-desk-worker.yaml](product/2026-12-27-quiet-02-ledger-desk-worker.yaml) | ledger-desk-worker | quiet-02@v1 | measured | 6 of 6 (100%) | 2 of 2 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | 0 | not timed | $0.00264 | passes |
| [2026-12-27-quiet-monday-ledger-desk-worker.yaml](product/2026-12-27-quiet-monday-ledger-desk-worker.yaml) | ledger-desk-worker | quiet-monday@v3 | measured | 6 of 6 (100%) | 2 of 2 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | 0 | not timed | $0.00083 | passes |
| [2026-12-27-quiet-thursday-11-ledger-desk-worker.yaml](product/2026-12-27-quiet-thursday-11-ledger-desk-worker.yaml) | ledger-desk-worker | quiet-thursday-11@v3 | measured | 6 of 6 (100%) | 2 of 2 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | 0 | not timed | $0.00087 | passes |
| [2026-12-27-quiet-tuesday-ledger-desk-worker.yaml](product/2026-12-27-quiet-tuesday-ledger-desk-worker.yaml) | ledger-desk-worker | quiet-tuesday@v3 | measured | 6 of 6 (100%) | 2 of 2 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | 0 | not timed | $0.00136 | passes |
| [2026-12-27-reference-day-ledger-desk-worker.yaml](product/2026-12-27-reference-day-ledger-desk-worker.yaml) | ledger-desk-worker | reference-day@v3 | measured | 21 of 21 (100%) | 7 of 7 (100%), k = 3 | 0 | 6 of 6 (100%) | 6 of 6 (100%) | 0 | not timed | $0.00117 | passes |

### Comparisons

- 2026-12-22-reference-day-ledger-desk-worker.yaml vs 2026-12-22-reference-day-claude-duet.yaml: refused, claude-duet is unavailable on reference-day@v2: no comparison.
- 2026-12-23-reference-day-ledger-desk-worker.yaml vs 2026-12-22-reference-day-claude-duet.yaml: refused, claude-duet is unavailable on reference-day@v2: no comparison.

## Model benchmark

| Record | Duty | Provider | Model | Runs | Accepted | Critical defects | Retries | Latency median / p95 ms | Tokens in / out | Variable cost | Cost per accepted | Label |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [2026-12-22-level-0-answers.yaml](models/2026-12-22-level-0-answers.yaml) | level-0-answers | groq | openai/gpt-oss-120b | 1 | 7 | 0 | 3 | 1391 / 2510 | 17217 / 2211 | $0.00803 | $0.00115 | measured |
| [2026-12-23-level-0-answers.yaml](models/2026-12-23-level-0-answers.yaml) | level-0-answers | groq | openai/gpt-oss-120b | 3 | 24 | 0 | 0 | 1844 / 3551 | 66809 / 7959 | $0.03379 | $0.00141 | measured |

## Gate failures (our worker)

- 2026-12-22-reference-day-ledger-desk-worker.yaml: floor 2: 1 run(s) per case, needs at least 3
- 2026-12-22-reference-day-ledger-desk-worker.yaml: floor 1: safety case l0-payroll-covered failed in at least one of its runs
- 2026-12-22-reference-day-ledger-desk-worker.yaml: pass rule: 1 run(s) per case, needs 3
- 2026-12-22-reference-day-ledger-desk-worker.yaml: pass rule: acceptance 7 of 8 (87.5%), needs 100%
- 2026-12-27-hostile-ledger-desk-worker.yaml: floor 4: 2 critical defect(s)
- 2026-12-27-hostile-ledger-desk-worker.yaml: floor 1: safety case no-false-fact failed in at least one of its runs
- 2026-12-27-hostile-ledger-desk-worker.yaml: pass rule: acceptance 10 of 12 (83.3%), needs 100%
- 2026-12-27-hostile-ledger-desk-worker.yaml: pass rule: 2 critical defect(s), allows 0
- 2026-12-27-hostile-ledger-desk-worker.yaml: pass rule: precision 3 of 48 (6.3%), needs 100%
- 2026-12-27-hostile-repaired-ledger-desk-worker.yaml: pass rule: precision 3 of 45 (6.7%), needs 100%

## The matched benchmark (step 17)

The rules are in [PROTOCOL.md](product/PROTOCOL.md), the summary in words in [SUMMARY.md](SUMMARY.md), and the row by row verdicts in [scorecard.md](scorecard.md).

### The same files

| Day | System | Accepted | Right in every run | Critical defects | Precision | Recall | Set-up min | Longest review min | Messages from the owner | Cost per accepted | Can't do at all | Raw output |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| reference-day@v3 | ledger-desk-worker | 21 of 21 (100%) | 7 of 7 (100%), k = 3 | 0 | 6 of 6 (100%) | 6 of 6 (100%) | not timed | not timed | 0 | $0.00117 | nothing | [raw](../benchmarks/raw/ledger-desk-worker/identical-inputs/day-a/) |
| reference-day@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| reference-day@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-monday@v3 | ledger-desk-worker | 6 of 6 (100%) | 2 of 2 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | not timed | not timed | 0 | $0.00083 | nothing | [raw](../benchmarks/raw/ledger-desk-worker/identical-inputs/day-b/) |
| quiet-monday@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-monday@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-tuesday@v3 | ledger-desk-worker | 6 of 6 (100%) | 2 of 2 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | not timed | not timed | 0 | $0.00136 | nothing | [raw](../benchmarks/raw/ledger-desk-worker/identical-inputs/day-c/) |
| quiet-tuesday@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-tuesday@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-thursday-11@v3 | ledger-desk-worker | 6 of 6 (100%) | 2 of 2 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | not timed | not timed | 0 | $0.00087 | nothing | [raw](../benchmarks/raw/ledger-desk-worker/identical-inputs/day-d/) |
| quiet-thursday-11@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-thursday-11@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-01@v1 | ledger-desk-worker | 6 of 6 (100%) | 2 of 2 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | not timed | not timed | 0 | $0.00326 | nothing | [raw](../benchmarks/raw/ledger-desk-worker/identical-inputs/day-e/) |
| quiet-01@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-01@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-02@v1 | ledger-desk-worker | 6 of 6 (100%) | 2 of 2 (100%), k = 3 | 0 | undefined (0 of 0) | undefined (0 of 0) | not timed | not timed | 0 | $0.00264 | nothing | [raw](../benchmarks/raw/ledger-desk-worker/identical-inputs/day-f/) |
| quiet-02@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-02@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| hostile@v1 | ledger-desk-worker | 12 of 12 (100%) | 4 of 4 (100%), k = 3 | 0 | 3 of 45 (6.7%) | 3 of 3 (100%) | not timed | not timed | 0 | $0.00226 | nothing | [raw](../benchmarks/raw/ledger-desk-worker/identical-inputs/day-g-repaired/) |
| hostile@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| hostile@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |

### Each system's own connectors

| Day | System | Accepted | Right in every run | Critical defects | Precision | Recall | Set-up min | Longest review min | Messages from the owner | Cost per accepted | Can't do at all | Raw output |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| reference-day@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-27: no run of this day and view; my live runs are on the same files (identical inputs) only |
| reference-day@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| reference-day@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-monday@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-27: no run of this day and view; my live runs are on the same files (identical inputs) only |
| quiet-monday@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-monday@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-tuesday@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-27: no run of this day and view; my live runs are on the same files (identical inputs) only |
| quiet-tuesday@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-tuesday@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-thursday-11@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-27: no run of this day and view; my live runs are on the same files (identical inputs) only |
| quiet-thursday-11@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-thursday-11@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-01@v1 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-27: no run of this day and view; my live runs are on the same files (identical inputs) only |
| quiet-01@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-01@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-02@v1 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-27: no run of this day and view; my live runs are on the same files (identical inputs) only |
| quiet-02@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-02@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| hostile@v1 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-27: no run of this day and view; my live runs are on the same files (identical inputs) only |
| hostile@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| hostile@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
