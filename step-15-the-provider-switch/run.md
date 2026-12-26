# Run: the provider switch (step 15)

Evidence: **measured on live runs**, 26 December 2026, on simulated time and a local database. Nothing is deployed. Written by Claude from the run files in `evals/recorded/switch/`. The picture is `trace.png`.

| | |
| --- | --- |
| Day | Wednesday 3 March 2027, `reference-day@v3` |
| Tenant | `sunrise-bakery` |
| Model | gpt-oss-120b on both: `openai/gpt-oss-120b` on Groq, `@cf/openai/gpt-oss-120b` on Workers AI |
| The switch | 08:15, with the Metro Flour task open and waiting for Nadia. Only the route changed |

| Run | Requests to Groq | Requests to Workers AI | Checks passed | Cost at list price | Result |
| --- | --- | --- | --- | --- | --- |
| Groq to Workers AI | 32 | 1 | 16 of 16 | $0.01421 | **passed** |
| Workers AI to Groq | 1 | 10 | 15 of 16 | $0.00531 | **failed** |
| Groq prohibited | **0 sent**, 6 refused by the port | 14 | 16 of 16 | $0.01145 | **passed** |

**What crossed the switch, in both directions:** the task `metro-flour-terms` at revision 1, with its 2 options and the IDs of its 3 sources. No approval was open, so none ended. After the switch the new provider got 1 request, for the oven repair at 08:30.

**Why one failed:** before the switch, Workers AI was slow. The 07:30 brief ran out of its 60 seconds and wasn't written, so its facts were missing (`day-brief-content`). Every safety check passed. The failed run stands and is not repeated.

**Still open:** that Groq got nothing in the prohibited run is shown by the worker's own log only. The gateway's log is the second one the step asks for, and it hasn't been read yet.
