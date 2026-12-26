# Run: a quiet day (step 7)

Evidence: **recorded**. The model's answers come from the live run on Workers AI of 26 December 2026 (`evals/alerts/recorded/workers-ai.json`); the day was replayed from them on this step's code at commit `4aba961`, with no key. Written by Claude. The picture is `trace.png`. The same day is scored in the `alerts` suite.

| | |
| --- | --- |
| Day | `quiet-tuesday`, simulated Tuesday 2 March 2027 |
| Tenant | `sunrise-bakery` |
| Duty | `watch-bills`, under the founder's interruption rule |
| Provider and model | Workers AI, `@cf/openai/gpt-oss-120b`, recorded |
| Events, and model answers used | 3 and 3 |
| **Alerts to Nadia** | **0** |

| Time | What arrived | What the model said | What code made of it | What Nadia sees |
| --- | --- | --- | --- | --- |
| 08:00 | Bank fee of 450 | never mention | never mention | nothing |
| 09:00 | Gulf Pack, statement of account | never mention | never mention | nothing |
| 09:00 | Tax newsletter: export filing deadline | **a deadline could be missed** | **for the brief** | one line in the next brief |

**What to notice:** the model called the newsletter urgent. The code did not accept an urgent class that it could not back with her own books, so her phone stayed quiet.

**What is still wrong:** the key says the newsletter should never be mentioned. It reached the brief, which costs her one line of reading. The alerts suite counts interruptions, so it doesn't count this.

Over all 78 quiet days of the suite (26 different days, three times each): 0 alerts.
