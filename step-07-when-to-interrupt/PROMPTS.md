# Step 07 prompts

## Work items 1, 3, 4 and 5: labels, the alerts suite, the rules, the classifier, the scoring, maturity records

```text
Copy step 6 into step-07-when-to-interrupt by the copy rules. Label every message and bank row of every scenario
before looking at any output: a v3 of each answer key with a label per item (payment-could-bounce,
supplier-could-stop, deadline-could-be-missed, for-the-brief, never-mention), from Nadia's definition of urgent. Build
the alerts suite: the five scenarios, at least 20 quiet days generated from templates I can check, and five hidden
material days built at run time from a seed so nobody sees them first. Then the interruption rules as data on the duty
(notify now, wait for the brief, never mention, may break quiet hours), applied by code after the model classifies; the
model's class is a proposal the books can overrule, and URGENT in a message is never evidence. A task, its first
revision and its alert in one transaction, a later revision and its update in another. The scorer reports precision,
recall, quiet-day interruptions, quiet-hours breaches and time to alert with their counts. Draft a maturity record per
duty. Leave the interruption rule and the pass rule to my design call: until I decide, use a safe default. Recorded
answers only; the live recording is mine to run.
```

Claude drafted this brief from the step's work items after I said "step 3 start kro ... step 19 tak jitna bhi kaam hai sub complete kro" (22 Dec).

## After my design call: when to interrupt, and my pass rule

```text
Compare the Decisions table of NOTES.md with src/interrupt/rules.ts and build what differs. Only the three real risks
notify at once; the word URGENT is no evidence; at night only what can't wait until morning. My pass rule: no critical
alert missed, no false urgent alert, nothing on a quiet day. Judge every system by it, and let the report say where each
one falls short. Don't change the labels or the code-only baseline to make a number pass.
```

Claude drafted this brief from my design call (commit bcf17cc).

## After the first live answers to the alerts suite

```text
A reminder of a bill alerts only when the balance on its due date doesn't cover it, or when it is overdue or due within
two days and no approved run pays it. Keep the labels, my pass rule and the prompt as they are, and keep the 20 answers
already recorded.
```

Claude found the false alert in the recorded answers and proposed the two days. I said "haan laga do" (25 Dec). The reasons are in `evals/reports/alerts-changes.md`.

```text
har tareeqe se check karlo k ab tests fail na hon
```

My words, the same evening. Claude then ran the live scripts with a stand-in for the model and found two faults of ours:

- A bank warning about payroll that named no bill went to the brief, so even a model that is always right would have failed the suite.
- A worker killed after a bank row had changed a task, and before that row was marked done, opened a second task and a second alert for the same row. The next try now reads what the event already changed.
