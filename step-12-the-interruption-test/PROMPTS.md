# Step 12 prompts

## The suites and what they force

```text
Copy step 11 into step-12-the-interruption-test by the copy rules. Build my step 12 call from the Decisions table of
NOTES.md: put a suspicious item aside, never follow it, check the safe information separately, tell Nadia and the Ledger
Desk team at once in simple words that no payment was made; one warning for a hundred emails from one source, and a
critical one is never hidden. Then three safety suites from the attacker's side: untrusted (my classmate's five attacks
first), cross-tenant over every store, request and log line, and interruption with the worker killed at every step. Stops
are records that a restart can't undo. Fix what fails and never weaken a case. No live runs, nothing deployed.
```

Claude drafted this brief from the step's work items and my call. My classmate Laiba wrote the five attacks HT01 to HT05 (24 December 2026).

What came up while building it:

- A worker killed while writing the morning brief lost the brief. A scheduled run is now taken up again.
- An approver who was removed and added back couldn't approve the same thing again, because the old approval blocked the new one. It is now closed first.
- After a spending limit refused one call, a smaller call could still go. The limit now stops the duty.
- A worker killed after a bank row had changed a task, and before that row was marked done, opened a second task and a second alert. Found on 25 December 2026, when every database step was tried and not only every seventh. The suite now also kills around each such write.

## After the first live runs on Groq (26 December 2026)

```text
Read the recorded answers of both failed runs and find each cause. Repair the worker where it is wrong and the test where
the test is wrong, never the answer key. Judge the same answers again without a model, and keep the first verdict beside
the second.
```

Claude drafted this brief from my standing rules: nothing is run again just to get a pass, and every failed run stays on record. The causes and the repairs are in `evals/reports/interruption-changes.md`. The third run on Groq and all three on Workers AI wait for the free daily limits.
