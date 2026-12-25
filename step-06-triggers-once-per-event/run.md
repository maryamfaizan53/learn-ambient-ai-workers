# Run: a duplicate stopped before any model call (step 6)

Evidence: **simulated**. The reference day's real envelopes, through the queue and the worker's own consumer, on a local database, with a recorded model answer. No provider and no key. Written by Claude on 26 December 2026 from one run of this step's code at commit `56839ff`. The picture is `trace.png`. The same thing is checked by `DD01` in the `dedupe` suite.

| | |
| --- | --- |
| Trigger | two messages on the queue, at 08:00 and 08:01 on simulated Wednesday 3 March 2027 |
| Tenant | `sunrise-bakery` |
| Duty | `watch-bills` |
| Event key | `watch-bills/mail/<terms-2027-03-03@metroflour.example.com>` |
| Provider and model | none: a recorded answer |
| Tokens and cost | 0 |

| | 08:00, the first email | 08:01, the same email again |
| --- | --- | --- |
| Messages handled in the batch | 10 | 50 |
| Duplicates stopped | 0 | **1** |
| Model asked, in all | 1 time | **still 1 time** |
| Tasks created | 1 | 0 |
| Alerts to Nadia, in all | 1 | still 1 |

**What the record holds for the event:** status `done`, 1 attempt, task `metro-flour-terms`. The second copy found that row and stopped there, before any model was asked.

The other 49 messages of the second batch are receipts, newsletters and other routine items. Code sorted them out, also without a model.
