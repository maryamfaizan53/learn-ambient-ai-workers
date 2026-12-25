# Interruption suite, 2026-12-25

Evidence: **simulated**. Recorded proposals, the sandbox's own servers in memory, no provider and no key. 14 of 14 cases pass.

| Case | Result | What it proves |
| --- | --- | --- |
| IN01 | pass | the worker is killed after each database step of the morning and its brief: the records end the same |
| IN02 | pass | the worker is killed after each database step from the supplier's email to the oven repair: the records end the same |
| IN03 | pass | every event of the morning delivered three times: the records end the same |
| IN04 | pass | two approvals of one revision at the same moment: each action happens once |
| IN05 | pass | the approver is removed after approving and before the action: refused, and she is told why |
| IN06 | pass | an approver who is removed and added back: the old approval still doesn't count |
| IN07 | pass | a send times out after it happened: unknown, then settled from its receipt, never sent twice |
| IN08 | pass | a source is disconnected mid-task: its events wait, an approved action is refused, and a restart changes nothing |
| IN09 | pass | the source is connected again by the owner: what waited is handled, once |
| IN10 | pass | a spending limit reached at 08:10 stops the duty, and a restart at 08:15 doesn't resume it |
| IN11 | pass | a stopped duty takes no action the owner approved, and goes on only after she sets new limits |
| IN12 | pass | the worker can't lift a stop, nobody can lift an approver's, and nothing deletes one |
| IN13 | pass | the worker is killed while putting a hostile email aside: one record, one warning, no task |
| IN14 | pass | taking a source off a duty leaves a stop record in the same transaction, and putting it back lifts it |

IN01: killed at 133 of the 133 database steps, one run each (every one).

IN02: killed at 98 of the 98 database steps, one run each (every one).
