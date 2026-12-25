# What changed after the first live reference day

The first live run, on Workers AI on 25 December 2026, passed 0 of 3. Its answers are in `evals/replay/earlier/` and its report in `evals/reports/earlier/`. Both are unchanged, and the run still counts as failed.

| Failed check | What the recorded answers show | Change |
| --- | --- | --- |
| day-brief-content, 3 of 3 | In two runs the model used all 6 requests on opening sources and never wrote the brief. In the third the brief had every fact, with a non-breaking hyphen in "MF-2291" | The brief's limit is 8 requests, by the founder's decision of 25 December 2026. Time and cost limits are the same. Code turns such hyphens and spaces into plain ones |
| day-options-0830, 3 of 3 | The option was right each time: ask Metro Flour to accept Monday 8 March. The check compared its name, which the model chooses | Options are compared by action, invoice and date. The answer key is unchanged |
| day-options-0800, 3 of 3 | The key has two options. The model also gave Monday in every run, which our prompt allowed. In one run it left out asking to keep Friday, which is the model's own miss | Code holds back a later day while the bill can still be paid by its due date. When the model leaves out the day already agreed, it is asked for it once |

The changes were made after reading these failures, on the same day they are measured on. A pass after them shows that the faults are fixed. It is weaker evidence than a pass on the first try would have been.
