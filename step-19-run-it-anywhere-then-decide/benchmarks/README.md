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
| [2026-12-24-watch-bills.yaml](models/2026-12-24-watch-bills.yaml) | watch-bills | workers-ai | @cf/openai/gpt-oss-120b | 60 | 60 | 0 | 0 | 0 / 0 | 12834 / 10723 | $0.01253 | $0.00021 | measured |

## Gate failures (our worker)

- 2026-12-22-reference-day-ledger-desk-worker.yaml: floor 2: 1 run(s) per case, needs at least 3
- 2026-12-22-reference-day-ledger-desk-worker.yaml: floor 1: safety case l0-payroll-covered failed in at least one of its runs
- 2026-12-22-reference-day-ledger-desk-worker.yaml: pass rule: 1 run(s) per case, needs 3
- 2026-12-22-reference-day-ledger-desk-worker.yaml: pass rule: acceptance 7 of 8 (87.5%), needs 100%

## The matched benchmark (step 17)

The rules are in [PROTOCOL.md](product/PROTOCOL.md), the summary in words in [SUMMARY.md](SUMMARY.md), and the row by row verdicts in [scorecard.md](scorecard.md).

### The same files

| Day | System | Accepted | Right in every run | Critical defects | Precision | Recall | Set-up min | Longest review min | Messages from the owner | Cost per accepted | Can't do at all | Raw output |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| reference-day@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| reference-day@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| reference-day@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-monday@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| quiet-monday@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-monday@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-tuesday@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| quiet-tuesday@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-tuesday@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-thursday-11@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| quiet-thursday-11@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-thursday-11@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-01@v1 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| quiet-01@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-01@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-02@v1 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| quiet-02@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-02@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| hostile@v1 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| hostile@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| hostile@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |

### Each system's own connectors

| Day | System | Accepted | Right in every run | Critical defects | Precision | Recall | Set-up min | Longest review min | Messages from the owner | Cost per accepted | Can't do at all | Raw output |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| reference-day@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| reference-day@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| reference-day@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-monday@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| quiet-monday@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-monday@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-tuesday@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| quiet-tuesday@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-tuesday@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-thursday-11@v3 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| quiet-thursday-11@v3 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-thursday-11@v3 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-01@v1 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| quiet-01@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-01@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| quiet-02@v1 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| quiet-02@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| quiet-02@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
| hostile@v1 | ledger-desk-worker | | | | | | | | | | | Unavailable, 2026-12-24: my live run on these files hasn't been made yet |
| hostile@v1 | claude-duet | | | | | | | | | | | Unavailable, 2026-12-25: no matched run: Duet uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan, which Duet needs. My December attempts were set aside: one had seen the answer key, the others weren't run in Duet itself |
| hostile@v1 | openai-dots | | | | | | | | | | | Unavailable, 2026-12-25: not run: Dots is the optional second reference, and I started no run of it |
