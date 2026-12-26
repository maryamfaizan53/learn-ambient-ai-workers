# Step 03 prompts

## Work items 2 to 5: the catalog, the qualification suite, the port, the adapters, the outbound log

```text
Copy step 2 into step-03-two-providers by the copy rules. Then build the model port in src/models/: a Zod-checked
catalog of pinned model IDs with prices and documented claims, each dated and checked against the live docs; two
adapters behind one interface, Workers AI and a second provider reached through AI Gateway, which holds that
provider's key so no key is in the Worker's code or config; an outbound request log in Neon written by the port
before each request leaves and completed when it returns, including a timeout. Write the qualification suite first:
at least 20 cases per duty (bills and morning brief) for tool arguments, structured output, copying amounts and dates
exactly, and refusing when a source is missing, scored by code, with amount and date cases as safety cases. Leave my
qualification rule empty until I make the design call; nothing may qualify before it. A route that names an
unqualified model must refuse. Move every model call into the port, remove the Groq key everywhere, and tighten the
architecture check, with tests from recorded answers only.
```

Claude drafted this brief from the step's work items after I said "step 3 start kro ... step 19 tak jitna bhi kaam hai sub complete kro" (22 Dec).

## After my design call: the qualification rule

```text
Write evals/qualification/rule.yaml from the Decisions table of NOTES.md, not from a summary: each duty is judged on
its own cases, three runs of every case, no invented amount or date, a missing source refused, and one format failure
stops that duty until it passes again without stopping the other duty. Test the rule file itself with made-up runs.
```

Claude drafted this brief from my design call (commit 28bd1ea).

## Version 2 of the morning-brief cases (24 December 2026)

```text
add kardain "invoice is the invoice number only, without the supplier's name"
```

My yes, after Claude read the 23 failed runs of three models. In 19 of them the amounts, dates and order were right and the supplier's name stood with the invoice number, because the question never said what "invoice" meant. The sentence is now in the six brief-structured cases. The expected answers, the scoring and my rule didn't change. This was a change to a test after seeing results, so version 1's answers and records stay in the history, no old run counts for version 2, and every model is asked all 60 again.

## A second look at the smaller model (24 and 25 December 2026)

```text
haan gpt-oss-20b ko dobara naapein
```

Measured again on version 2 of the cases, on both providers. It qualifies for the bills on both, and for the morning brief on Groq only: on Workers AI 9 of its 60 brief runs failed. The rows are in `benchmarks/models/2026-12-26-qualification.yaml`.
