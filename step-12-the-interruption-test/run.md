# Run: the worker is killed in the middle of its work (step 12)

Evidence: **measured on a live run**, 26 December 2026, on simulated time and a local database. Nothing is deployed. Written by Claude from the recording of `npm run interruption -- --provider groq-gateway --k 3`. The picture is `trace.png`.

| | |
| --- | --- |
| Trigger | Metro Flour's email at 08:00 and a bank row at 08:30 |
| Day | Wednesday 3 March 2027 |
| Tenant | `sunrise-bakery` |
| Duty | `watch-bills` |
| Provider and model | Groq through AI Gateway, `openai/gpt-oss-120b` |
| The interruption | the worker is killed at 12 places, from database step 1 to 98, and started again each time |

| Run | Requests | Tokens in / out | Cost at list price | First judged | Judged again after the repairs |
| --- | --- | --- | --- | --- | --- |
| 1 | 51 | 44,625 / 16,386 | $0.02636 | **7 of 40 checks failed** | every check passed |
| 2 | 42 | 31,198 / 14,675 | $0.02071 | **4 of 40 checks failed** | every check passed |
| 3 | | | | not finished: Groq's free daily limit | |

**What failed, and why:** the worker repeated a supplier's false amount in its alert, and the test asked the model a new question after a kill. Both were repaired after reading these runs, and the same recorded answers were judged again without a model. The whole story is in `evals/reports/interruption-changes.md`.

**One kill, after step 53 of 98:** the worker died while it was handling the oven repair. The new worker took up the open task, offered the same single option (ask Metro Flour to accept Monday 8 March) and left one alert and one draft for that event, not two.

**Request IDs,** the first and last of each run: run 1 `6dd324c3-b4d8-4dce-bf05-2bb60c351b37` and `45599414-ab00-4cff-ac65-7ea99a103507`; run 2 `0c09fae2-fea1-49bf-8f19-e7998568df42` and `c88717df-7a3f-43c2-9212-6d4155e9de35`.

**Not finished:** run 3 on Groq, and all three on Workers AI. So the step's rule, every case on every run on both providers, isn't met yet.
