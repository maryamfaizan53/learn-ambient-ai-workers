# Run: one day of the worker under its own name (step 10)

Evidence: **scripted**. Recorded answers at made-up token counts, a local database, simulated time. No provider was called, no email was sent and nothing is deployed. Written by Claude on 26 December 2026 from `evals/reports/identity-day-2026-12-23.md`. The picture is `trace.png`.

| | |
| --- | --- |
| Trigger | The morning brief's time (07:30), an email from Metro Flour (08:00) and a bank row (08:30) |
| Day | Wednesday 3 March 2027 |
| Tenant | `sunrise-bakery` |
| Who acted | `worker:sunrise-bakery`, never Nadia |
| Provider and model | none: scripted answers |
| Model calls | 7 |
| Alerts raised | 2 |
| Stopped because | the day ended |

| At | What the worker recorded |
| --- | --- |
| 07:30 | Wrote the brief |
| 08:00 | Opened the Metro Flour task with 2 options, wrote a draft (not sent) and alerted her |
| 08:01 | Kept the Gulf Pack invoice for the brief |
| 08:30 | Changed the options after the oven repair, wrote a new draft (not sent) and alerted her |

The records check out against the meter: 8 effects, 0 without an activity record. The costs in that report ($0.002366 for the day) are made up from the made-up token counts, so they are **not a measured cost**.

**Not measured:** a real address, a real signature on an email, and a key taken from Cloudflare's store. They need a domain, and none is set up.
