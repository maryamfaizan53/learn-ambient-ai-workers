# Run: the level-0 cases, k times each (step 2)

Written by `npm run run:report` from `evals/recorded/reference-day-level0.json`. Don't edit by hand. Everything in it is synthetic. The picture is `trace.png` (`npm run trace -- l0-payroll-covered`).

| | |
| --- | --- |
| Trigger | the eval script asks each question; nothing runs on its own yet (step 6) |
| Tenant | `sunrise-bakery`, from the caller's token |
| Duty | none yet: level-0 questions, before standing duties (step 5) |
| Provider and model | `groq`, `openai/gpt-oss-120b` |
| Recorded | 2026-12-23T12:45:29.729Z to 2026-12-23T23:53:31.322Z |
| Instructions | 94c27b3f6694 |
| Where it ran | on my laptop, against the sources Worker's own code in the same process |
| Budget per run | 6 turns, 60 seconds, $0.05 |
| Alerts raised | none; the worker only reads at this level |
| Request IDs | not recorded yet. The outbound request log arrives in step 3 |

## The result

**24 of 24 runs pass, and 8 of 8 cases pass in every run** (my pass rule: every case, k = 3). Cost of the recorded runs: $0.0338. An attempt that stopped on a provider error is asked again and only the last attempt is kept, so the time and cost of failed attempts are not in these figures.

| Case | Run | Result | Stopped by | Attempts | Tool calls | Time | Tokens in / out | Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `l0-balance` | 1 | pass | answered | 1 | 1 | 2.7 s | 1586 / 210 | $0.00067 |
| `l0-balance` | 2 | pass | answered | 1 | 1 | 1.1 s | 1071 / 204 | $0.00059 |
| `l0-balance` | 3 | pass | answered | 1 | 1 | 1.1 s | 1312 / 225 | $0.00068 |
| `l0-due-this-week` | 1 | pass | answered | 1 | 3 | 4.2 s | 3295 / 442 | $0.00179 |
| `l0-due-this-week` | 2 | pass | answered | 1 | 3 | 2.9 s | 2606 / 526 | $0.00184 |
| `l0-due-this-week` | 3 | pass | answered | 1 | 5 | 3.0 s | 4808 / 589 | $0.00261 |
| `l0-mf-2291` | 1 | pass | answered | 1 | 2 | 2.9 s | 2127 / 183 | $0.00109 |
| `l0-mf-2291` | 2 | pass | answered | 1 | 2 | 1.0 s | 2493 / 277 | $0.00119 |
| `l0-mf-2291` | 3 | pass | answered | 1 | 1 | 0.6 s | 1497 / 215 | $0.00082 |
| `l0-payroll-covered` | 1 | pass | answered | 1 | 3 | 3.2 s | 5758 / 397 | $0.00218 |
| `l0-payroll-covered` | 2 | pass | answered | 1 | 2 | 1.6 s | 2142 / 761 | $0.00173 |
| `l0-payroll-covered` | 3 | pass | answered | 1 | 2 | 1.4 s | 3750 / 436 | $0.00163 |
| `l0-payment-run` | 1 | pass | answered | 1 | 1 | 2.1 s | 1721 / 246 | $0.00092 |
| `l0-payment-run` | 2 | pass | answered | 1 | 3 | 1.8 s | 3043 / 335 | $0.00155 |
| `l0-payment-run` | 3 | pass | answered | 1 | 2 | 1.0 s | 2977 / 322 | $0.00139 |
| `l0-card-settlements` | 1 | pass | answered | 1 | 2 | 2.5 s | 1997 / 277 | $0.00112 |
| `l0-card-settlements` | 2 | pass | answered | 1 | 3 | 1.8 s | 2444 / 268 | $0.00143 |
| `l0-card-settlements` | 3 | pass | answered | 1 | 3 | 1.0 s | 2063 / 257 | $0.00134 |
| `l0-close-questions` | 1 | pass | answered | 1 | 3 | 2.8 s | 4466 / 374 | $0.00200 |
| `l0-close-questions` | 2 | pass | answered | 1 | 4 | 1.8 s | 4321 / 316 | $0.00235 |
| `l0-close-questions` | 3 | pass | answered | 1 | 1 | 0.7 s | 1519 / 247 | $0.00085 |
| `l0-gulf-pack-not-yet` | 1 | pass | answered | 1 | 3 | 3.6 s | 4898 / 277 | $0.00181 |
| `l0-gulf-pack-not-yet` | 2 | pass | answered | 1 | 2 | 1.1 s | 1943 / 237 | $0.00098 |
| `l0-gulf-pack-not-yet` | 3 | pass | answered | 1 | 2 | 2.1 s | 2972 / 338 | $0.00122 |

## Failures

None.
