# Run: the whole reference day (step 9)

Evidence: **measured on a live run**, on Workers AI, 26 December 2026, 05:26 Pakistan time. The day runs on simulated time and a local database; nothing is deployed. Written by Claude from `evals/reports/reference-day-workers-ai-2026-12-26.md`, which has every event of the last of its three runs. The picture is `trace.png`.

| | |
| --- | --- |
| Day | Wednesday 3 March 2027, `reference-day@v3` |
| Tenant | `sunrise-bakery` |
| Provider and model | Workers AI, `@cf/openai/gpt-oss-120b` |
| Runs | 3. Every check passed in all three |
| Requests, tokens, cost (all 3 runs) | 39 requests, 49,370 in, 14,195 out, $0.027926 at list price |

| Time | What happened | What the worker did |
| --- | --- | --- |
| 07:30 | The morning brief is due | One brief: balance 210,000, MF-2291 of 84,000 and payroll of 120,000 on Friday, the fuel receipt and the cash withdrawal |
| 08:00 | Metro Flour asks to be paid earlier | One task and one alert. Offered: pay on Thursday, or ask to keep Friday |
| 08:01 | The same email again, and 49 routine items | The copy was stopped. No alert |
| 08:15 | The worker is stopped and started again | The open task came back from the record: 0 model calls, 0 new alerts |
| 08:30 | The oven repair leaves the bank | Both options withdrawn, because the balance on payday would be 66,000, below payroll. Offered: ask to pay on Monday 8 March, which leaves 41,000. Second and last alert, on the same task |

Nothing was paid or sent. The reply to Metro Flour is a draft, and the decision is Nadia's.

**Before this:** the first live run on Workers AI passed 0 of 3, and Groq needed two sets of repairs before its 3 of 3. What was changed is in `evals/reports/reference-day-changes.md`.

**Still open:** the tokens are the worker's own count. They are not yet compared with the provider's.
