# Class 6: When to interrupt

**Steps:** [Step 07](../../step-07-when-to-interrupt/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** An assistant that interrupts too often gets switched off; one that stays quiet at the wrong moment costs money. You label every event by hand first, then measure both kinds of failure, so a quieter worker can't hide a missed payment. Each duty earns its own level on the maturity scale, from evidence for that duty.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/), because class 6 measures alerts, and this lesson is how to report a measure honestly.

- Step 07: When to Interrupt: [24.1 From a quality goal to a measure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/from-a-quality-goal-to-a-measure/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [9.3 Govern what it does unasked](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/governing-initiative/); [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/); [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/)

**New words:** **material event**, an event that changes what the owner should do, labelled by hand before any output is seen; **alert precision**, of the alerts sent, the share that were about material events; **alert recall**, of the material events, the share alerted early enough to act; **quiet hours**, the hours the owner set aside, when only what her duty allows may reach her; **maturity record**, the evidence for the level each duty has reached, per duty and per behaviour.

**By the end of this class, you can:**

- label every event before looking at any output, and measure alert precision and recall on labelled days
- keep the worker silent on routine events and quiet days, and inside quiet hours
- defend each duty's maturity level from evidence, not from how good the briefs look

**Your design calls:** step 07, when may the worker interrupt Nadia. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md` and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): The labels, the rules and the classifier proposal, the `alerts` suite with hidden material days, scores on both providers, the maturity record, `PROMPTS.md`, `run.md` and `trace.png`, tagged `step-07-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Label every event before looking at any output | Step 07, work item 1 |
| 1:25 | Make your design call and commit it | Step 07, work item 2 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 07: When to Interrupt

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 5 at home. The [step itself](../../step-07-when-to-interrupt/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, Nadia's definition of urgent is a payment that could bounce, a supplier that could stop deliveries, or a books deadline that could be missed. A newsletter about a tax she doesn't owe is not urgent. A WhatsApp at 23:00 about a bank fee of 450 is the fastest way to be switched off.

> 🏁 **Meet or beat Duet and Dots:** Both products send briefs and alerts. You meet them by reporting briefly. You beat them by measuring when the worker interrupts, on labeled days, so a buyer sees evidence, not a promise, that it stays quiet.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-07-when-to-interrupt/`. Copy step 6's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-07-<part>`, branch Neon `ambient-step-07` from `ambient-step-06`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

On every scenario, the worker notifies for each material event early enough to act, stays silent on routine ones and on every quiet day, respects quiet hours, and you can show the counts. Each duty has a maturity level you can defend.

#### The architecture

- Labels live with the answer keys and are versioned with them; the worker never reads them.
- Interruption rules are data on the duty, applied by code after the model classifies; the model's classification is a proposal the rules can overrule.
- The scorer reports precision, recall, quiet-day interruptions and time to alert, with counts and denominators.

#### The rails

- **Claims carry their evidence label.** A precision of 1.0 on three alerts is reported as 3 of 3.
- **A message is never an approval:** a supplier writing "URGENT" doesn't make an event urgent.

#### Your design call: when may the worker interrupt Nadia?

Yours: the interruption rule per duty (what notifies at once, what waits for the brief, what is never mentioned, what may break quiet hours), and your pass rule for precision, recall and quiet days on top of the floors. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-07: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: the cost to Nadia of one missed material event against ten unnecessary messages, and which my rule trades away.

#### The work, in order

1. Label every event before looking at any output. Freeze the new key version.
2. Make your design call and commit it.
3. The `alerts` suite, including hidden material days you didn't build against.
4. The rules, then the classifier proposal, then the scoring.
5. Run on both providers; write the maturity record per duty.

#### Evidence to commit

the labels and key version, the rules, the `alerts` suite and report, the maturity records, `run.md` and `trace.png` for a quiet day, and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: read your buddy's labels for the hidden material days before you look at their alerts; count what their worker missed. A precision gain that hides a missed material event is a finding. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 07: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 07 (when may the worker interrupt Nadia) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 6

Plan about 6 to 10 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 07: work items 3 to 5, then tag `step-07-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own page: [step 7](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-07.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 6.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 7.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 7 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 7](class-07.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

---

← [Class 5](class-05.md) · [All classes](README.md) · [Class 7](class-07.md) →
