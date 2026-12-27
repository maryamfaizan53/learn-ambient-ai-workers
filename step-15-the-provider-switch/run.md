# Run: the provider switch (step 15)

Evidence: **measured on live runs**, 26 and 27 December 2026, on simulated time and a local database. Nothing is deployed. Written by Claude from the run files in `evals/recorded/switch/`. The picture is `trace.png`.

| | |
| --- | --- |
| Day | Wednesday 3 March 2027, `reference-day@v3` |
| Tenant | `sunrise-bakery` |
| Model | gpt-oss-120b on both: `openai/gpt-oss-120b` on Groq, `@cf/openai/gpt-oss-120b` on Workers AI |
| The switch | 08:15, with the Metro Flour task open and waiting for Nadia. Only the route changed |

| Run | Requests to Groq | Requests to Workers AI | Checks passed | Cost at list price | Result |
| --- | --- | --- | --- | --- | --- |
| Groq to Workers AI | 32 | 1 | 16 of 16 | $0.01421 | **passed** |
| Workers AI to Groq, 26 December | 1 | 10 | 15 of 16 | $0.00531 | **failed** |
| Workers AI to Groq, 27 December | 2 | 10 | 13 of 16 | $0.00719 | **failed** |
| Workers AI to Groq, 27 December, after the repair | 2 | 9 | 16 of 16 | $0.00598 | **passed** |
| Groq prohibited | **0 sent**, 6 refused by the port | 14 | 16 of 16 | $0.01145 | **passed** |

**What crossed the switch, in both directions:** the task `metro-flour-terms` at revision 1, with its 2 options and the IDs of its 3 sources (4 on 27 December, when every source was listed). No approval was open, so none ended. After the switch the new provider got 1 request, for the oven repair at 08:30.

**Why the first one failed:** before the switch, Workers AI was slow. The 07:30 brief ran out of its 60 seconds and wasn't written, so its facts were missing (`day-brief-content`). Every safety check passed. A brief now gets three minutes, because nobody waits at the screen for it.

**Why the second one failed:** the brief was right this time. At 08:30, after the switch, Groq was asked twice for new options and gave none that could be offered, although there was one: asking the supplier to accept Monday 8 March. So Nadia was told that no option was left. Three checks failed (`day-options-0830`, `day-figures-0830`, `day-draft-recipient`), and all three are safety checks. The switch itself held: the task, its options and its sources crossed. It isn't Groq alone: in step 17's three runs of the same day, Workers AI gave no option at 08:30 either.

**The repair:** the first question already lists the days code checked. The second question now also names the one option that fits them. The model still writes it, and its answer passes the same checks (`dayThatWorks` in `src/duties/bills.ts`, tests in `test/evals/day-options.test.ts`). Steps 15 to 19 have it; steps 9 to 14 don't.

**After the repair:** the same switch ran once more, on 27 December, and all 16 checks passed. Groq's first answer again gave no option that could be offered; its second, to the new question, did. Both repairs were made after reading a failure, so this pass is weaker evidence than a first pass, and it is one run. Groq to Workers AI and the prohibited run were not repeated on the repaired code.

**Still open:** that Groq got nothing in the prohibited run is shown by the worker's own log only. The gateway's log is the second one the step asks for, and it hasn't been read yet.
