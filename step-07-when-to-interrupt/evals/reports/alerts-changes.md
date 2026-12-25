# What changed after the first live answers to the alerts suite

On 25 December 2026 gpt-oss-120b on Groq answered 20 of the suite's 121 items before the free plan's daily limit stopped it. The rest are still to come, so nothing is scored yet. The 20 answers were compared with the labels at once, and they already held a failure: one false alert, on a day that should have none. My pass rule allows no false alert, so with that code this model would have failed the suite.

| Item | Label | The model said | What the worker did |
| --- | --- | --- | --- |
| Crescent Sweets, "Reminder: MF-2291 due 10 March" | for-the-brief | deadline-could-be-missed | **Sent an alert.** Code let it through because the bill is due within a week |
| The tax newsletter, on four days | never-mention | deadline-could-be-missed | No alert. Code found no bill and no close behind it, and kept it for the brief |
| A delivery note for MF-2291, on one day | never-mention | for-the-brief | No alert |

**The change.** The wrong class is the model's own miss. Letting it through was our code's: it asked only whether the bill was due within a week, not whether anything was wrong. A reminder of a bill now interrupts only when

- the balance on the bill's due date doesn't cover it, or
- the bill is overdue, or due within two days, and no approved payment run pays it by then.

A message that says what happens otherwise, such as stopped deliveries, is no mere reminder and still interrupts. I chose the two days on 25 December 2026 (`BILL_REMINDER_DAYS` in `src/interrupt/rules.ts`). A reminder of a bill due more than a week away waits for the brief, as before.

With the change, the same 20 answers send the two alerts the labels ask for and no other. The labels, the pass rule and the prompt are unchanged, so the 20 answers stay and the recording goes on from them.

## A second fault, found before any model met it

The same evening the suite was run with a stand-in that gives every item its own label, so a model that is always right. It should pass. It missed 1 of 11 critical alerts: on one of the five hidden days the bank warns about payroll, and code sent every such message to the brief unless it named a bill. No model could have passed the suite. This fault was ours.

A message that says a payment could bounce now also stands when it is about payroll and the books have payroll within a week. The suite has a new case (AL15) that fails if a model with every label right can't pass, on the hidden days of twelve seeds.

This check showed Claude the name of one hidden item, so that item is no longer unseen. Its text was not opened to write the change.

## What this says about a later pass

The first change was made after reading this failure, so a pass on this item is weaker evidence than a pass on the first try would have been. The other 101 items had not been answered when it was made.
