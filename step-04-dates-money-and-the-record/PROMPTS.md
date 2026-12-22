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
