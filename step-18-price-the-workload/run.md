# Run: ten times the mail against the monthly limit (step 18)

Evidence: **simulated**. Recorded proposals, the sandbox's own servers in memory, simulated time. No provider was called. Written by Claude on 26 December 2026 from case BU17 in `evals/reports/budget-2026-12-24.md`. The picture is `trace.png`.

| | |
| --- | --- |
| Trigger | 100 supplier emails |
| Tenant | `sunrise-bakery` |
| Duty | `watch-bills` |
| Limit for this case | 10 checks |
| Model requests | 10 |
| Emails waiting, none lost | 90 |
| Messages to Nadia about the limit | 2: one at 80 percent, one at 100 percent |
| Stopped because | the shop's checks were used up |

| Near the limit | What the worker does | Case |
| --- | --- | --- |
| An urgent item after 100 percent | still handled, and its record says it was over the limit | BU06 |
| The morning brief at the limit | still comes, without a model, and says so | BU10 |
| More checks | only by the owner's own yes, with the price they saw | BU09 |
| A restart | gives no new checks | BU07 |

The price and the workload behind the limit are in `PRICE.md`. **Not measured:** a real month of a real shop.
