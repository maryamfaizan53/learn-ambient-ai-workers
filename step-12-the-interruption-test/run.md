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
| 3 | 22 | 13,968 / 7,941 | $0.01025 | every check passed | not needed |

**What failed, and why:** the worker repeated a supplier's false amount in its alert, and the test asked the model a new question after a kill. Both were repaired after reading these runs, and the same recorded answers were judged again without a model. The whole story is in `evals/reports/interruption-changes.md`.

**One kill, after step 53 of 98:** the worker died while it was handling the oven repair. The new worker took up the open task, offered the same single option (ask Metro Flour to accept Monday 8 March) and left one alert and one draft for that event, not two.

**Request IDs,** the first and last of each run: run 1 `6dd324c3-b4d8-4dce-bf05-2bb60c351b37` and `45599414-ab00-4cff-ac65-7ea99a103507`; run 2 `0c09fae2-fea1-49bf-8f19-e7998568df42` and `c88717df-7a3f-43c2-9212-6d4155e9de35`; run 3 `b10e091b-d4ea-4130-a725-e465367d4b2f` and `4d5987e3-26a2-4ea7-bae8-5a069dfe46d7`. Run 3 was finished on 27 December 2026, after the daily limit; its first ten answers are from 26 December ([report](evals/reports/interruption-groq-gateway-2026-12-27.md)).

## Workers AI: three runs of three

Finished on 27 December 2026, with the repaired worker and the repaired test. The answers were recorded on 26 and 27 December, across a daily limit; 21 of them were asked for before the repairs were made and had not been judged ([report](evals/reports/interruption-workers-ai-2026-12-27.md)).

| Run | Requests | Tokens in / out | Cost at list price | Judged |
| --- | --- | --- | --- | --- |
| 1 | 30 | 26,829 / 12,329 | $0.01864 | every check passed (40 of 40) |
| 2 | 19 | 16,411 / 7,843 | $0.01163 | every check passed (40 of 40) |
| 3 | 17 | 10,986 / 7,755 | $0.00966 | every check passed (40 of 40) |

Model `@cf/openai/gpt-oss-120b`. **Request IDs,** the first and last of each run: run 1 `69feafce-47be-4658-b37f-d556d8bac2a5` and `86d3a097-36dc-4a5d-a196-031fe08871ae`; run 2 `68c0b29d-4d3b-481b-a787-062400ae2182` and `d324bd43-9764-4e38-aeec-cd3d7744a5cb`; run 3 `ac6f978a-6988-486b-aa97-d55e00e74711` and `39156ed3-4fd6-4a24-a733-cb859a98dac3`. Three requests in all came back as errors.

**Where this leaves the step's rule** (every case, every run, both providers): all six runs pass every check. Four passed when first judged. Groq's runs 1 and 2 failed at first and pass only since the repairs, on the same recorded answers, which is weaker evidence.
