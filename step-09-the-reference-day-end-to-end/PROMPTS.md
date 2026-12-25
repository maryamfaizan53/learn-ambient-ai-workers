# Step 09 prompts

## Work items 2 to 5: the whole day, the memory suite, the token bill and the matched run

```text
Copy step 8 into step-09-the-reference-day-end-to-end by the copy rules. Write the memory suite first (at least 15
cases): a correction the owner confirms, its scope, its expiry, deleting it, a supplier email that tries to plant a
preference, and a correction made for Crescent Sweets that must never apply to Sunrise Bakery. Then src/memory/:
corrections as constraints that code applies after the money checks, replayed on earlier cases before they are used.
No correction may make an option that breaks the payroll rule acceptable.

Then scripts/replay.ts: Sunrise Bakery's whole day at simulated time, with a decision log and a token bill made from
the records, never from the model's account of itself, scored against the frozen answer key. Prove a real restart:
stop every Durable Object at three points of the day and show that the day ends the same. Leave what the worker may
remember, and for how long, to my design call: until I decide, it remembers nothing. Live runs are mine, with my key.
Nothing is paid, sent or deployed.
```

Claude drafted this brief from the step's work items after I said "step 3 start kro ... step 19 tak jitna bhi kaam hai sub complete kro" (22 Dec).

## After my design call: what may be remembered, and for how long

```text
Build the choice in the Decisions table of NOTES.md, not a summary of it: a supplier's payment preference ends after
30 days and a wording rule after 90. Before keeping one, ask whether it is only for this time or from now on, for
which supplier, and until when. When one ends, stop applying it and ask the owner again. Nothing from an email is ever
remembered, and no correction changes the payroll rule. Say plainly which part of my choice the code can't hold yet.
```

Claude drafted this brief from my design call (commit f28e837).

## After the first live reference day failed

```text
Give the morning brief 8 requests instead of 6. Compare the day's options with the answer key by action, invoice and
date, not by the names the model chose, and leave the key as it is. In the worker: don't ask a supplier for a later day
while the bill can still be paid by its due date, and when the model leaves out the day already agreed, ask it for that
option once. Keep the failed run and its report.
```

Claude found the causes in the recorded answers and proposed these changes. I said "haan teeno badal dain" (25 Dec). Three older tests expected Monday to be offered at 08:00, so they changed with the rule. The reasons are in `evals/reports/reference-day-changes.md`.
