# Step 04 prompts

## Work items 2 to 6: the dates suite, src/money/, the record, the resume suite, the reference day's events

```text
Copy step 3 into step-04-dates-money-and-the-record by the copy rules. Write the dates suite first: cut-offs, payday,
the Dubai invoice's date in Pakistan time, late and missing bank feeds, mismatched amounts, Crescent Sweets look-alikes,
and refusals at the boundary for a date that doesn't exist or a fraction of a rupee. Then src/money/ as pure functions
(no model, network or database import), money as integer minor units with a currency, every figure with its source IDs,
until the suite passes. Wire it into the bills duty: the model proposes options as structured output through the port,
code checks each and keeps the rejected ones with the reason on the task revision. Add migrations for duties,
event_keys, tasks, task_revisions and drafts with org_id under forced row-level security, written only by src/records/,
a task and its first revision in one transaction. On start, load the open tasks before any model call. Write the resume
suite (kill at 08:15 and at other points, restart, one task, the same pending decision, no second notification), extend
the cross-tenant tests to the new tables, and turn on the reference day's 08:00 and 08:15 cases. Leave what the worker
does when sources disagree to my design call: until I decide, it refuses to offer options. Tests from recorded answers only.
```

Claude drafted this brief from the step's work items after I said "step 3 start kro ... step 19 tak jitna bhi kaam hai sub complete kro" (22 Dec).

## After the first live day (24 December 2026)

```text
The live day offered nothing at 08:30, and the answer key expects "ask the supplier to accept Monday 8 March". Find the cause
in our code, not in the key. Fix it without putting the answer in the prompt, keep the first recording, and let run.md compare
the day with the answer key.
```

Claude wrote this brief from the review of my run.

- The prompt never said when money is expected or that a date for the supplier must be a bank day too. Code knew both and only used them to refuse.
- When nothing passed, the model was never told why. Now it hears the code's reasons and answers once more, and the same checks decide.
- Every test had a good answer written in, so none could see this. The live model's own three proposals are a test now.
- A draft with a wrong date written as 2027-03-06 would have passed the draft check. It is refused now.
- `run.md` checked the restart and not the options. It has four checks against the answer key now, and the first day fails two of them.

The rehearsal against the live model (`npm run bills-day -- --rehearse --k 3`) then failed 0 of 3, and showed three more gaps in our code:

- Monday was already on offer at 08:00 and still passed at 08:30, but the model didn't name it again, so the code withdrew it. An option that still passes now stays, with new figures.
- "The bill this event concerns" was an oven repair, so the model invented an invoice for it. The prompt now names the bill the task is about.
- At 08:00 the model left out paying by the supplier's date in two runs. The instructions now give the order to think in: the date the supplier asks for, the date already approved, then a later one.

The second rehearsal passed 2 of 3 and the third 1 of 3. Each showed one more gap:

- In one run the model asked the supplier to accept Thursday, before the bill is due on Friday. Nobody has to ask that, so code now makes it a payment on Thursday.
- In two runs it asked for Tuesday, not Monday. It couldn't know which days code accepts, and was careful about money due on Monday. Dates and balances are code's work in this step, so the prompt now lists the days on which each bill can be paid, up to five, from the same check an option gets. The rule for choosing among them is general: ask for the earliest, so the supplier waits no longer than it must.

The fourth passed 2 of 3 and showed a real defect: for a bill due on Friday, the worker offered "pay on Monday" as if nobody had to agree. Code refuses that now, and an ask for a later day than the first that works, and tells the model why. The rehearsal has a check for it. A test now tries every day and both kinds at 08:30, so this doesn't depend on what one run happens to show.

The fifth passed 2 of 3, with every 08:30 check passed in all three runs. In one run the 08:00 answer paid on Wednesday, though the supplier wanted its money by Thursday: safe, but a day too soon. The answer key wants Thursday and wasn't changed. When a supplier's message names one earlier date, code now moves a payment to the last day that meets it. The 08:00 answers are tried day by day in a test as well. The sixth, on 25 December, passed 3 of 3.

Then came the recorded run 2, on its own empty database (`ledger_desk_run_2`). The first try at preparing that database lost its connection before any migration had run; the same command was run again. Run 2 was made once and passed every check in `run.md`. Run 1, with its two failed checks, stays there above it.

This makes the model's part smaller: it reads the message, chooses between paying and asking, and writes the draft. The code no longer hopes that it works out a date.
