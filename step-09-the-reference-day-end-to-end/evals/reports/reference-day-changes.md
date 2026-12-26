# What changed after the first two live reference days

The first live run, on Workers AI on 25 December 2026, passed 0 of 3. Its answers are in `evals/replay/earlier/` and its report in `evals/reports/earlier/`. Both are unchanged, and the run still counts as failed.

| Failed check | What the recorded answers show | Change |
| --- | --- | --- |
| day-brief-content, 3 of 3 | In two runs the model used all 6 requests on opening sources and never wrote the brief. In the third the brief had every fact, with a non-breaking hyphen in "MF-2291" | The brief's limit is 8 requests, by the founder's decision of 25 December 2026. Time and cost limits are the same. Code turns such hyphens and spaces into plain ones |
| day-options-0830, 3 of 3 | The option was right each time: ask Metro Flour to accept Monday 8 March. The check compared its name, which the model chooses | Options are compared by action, invoice and date. The answer key is unchanged |
| day-options-0800, 3 of 3 | The key has two options. The model also gave Monday in every run, which our prompt allowed. In one run it left out asking to keep Friday, which is the model's own miss | Code holds back a later day while the bill can still be paid by its due date. When the model leaves out the day already agreed, it is asked for it once |

The changes were made after reading these failures, on the same day they are measured on. A pass after them shows that the faults are fixed. It is weaker evidence than a pass on the first try would have been.

## The second live run, on Groq

It ran on 25 December 2026 with the changes above. Run 1 failed five checks and run 2 failed one. A limit of Groq's free plan stopped it in run 3. Its answers are in `evals/replay/earlier/`, and it counts as failed: it needed 3 of 3.

| Failed check | What the recorded answers show | Change |
| --- | --- | --- |
| day-options-0800, runs 1 and 2 | The model offered to pay on Wednesday as well as Thursday. Code already moves an early payment to the supplier's last day, but it also read the date in the mail's Message-ID as a deadline, saw two dates and did nothing | The mail's own header lines no longer count as dates it names |
| day-options-0830, with its figures and draft, run 1 | The model answered with no options, although code had listed days on which the bill could be paid | An empty answer is asked about once, as a refused one already was |
| day-brief-content, run 1 | The model sent null for a field it left empty, and Groq refused the call | Null in an empty field now means no input |

The empty answer is the model's own miss. The other two were ours. The recording script also waits a full minute before a brief and after a limit, because one brief nearly fills Groq's 10 requests and 8,000 tokens a minute.

The key, the checks and the need for 3 of 3 are unchanged. This is the second set of changes made after reading failures on the same day, so a pass after them is weaker evidence again.

## Workers AI again, after both sets of changes

On 26 December 2026 it passed 3 of 3 (`evals/reports/reference-day-workers-ai-2026-12-26.md`), with 39 requests and no failed one. It is a pass after changes made from its own earlier failures, so it is weaker evidence than a first pass would have been. The failed run stays on record.
