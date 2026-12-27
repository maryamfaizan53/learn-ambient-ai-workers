# Class 15: The matched benchmark

**Steps:** [Step 17](../../step-17-the-matched-reference-benchmark/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** The comparison every buyer will ask about. You freeze the protocol first, then run Duet (and Dots, if you can) and your own worker on the same synthetic day: once on identical inputs, once as each would normally be used. Names are masked before scoring, coverage gaps are listed, and a cell you could not run stays blank with its reason, because a filled-in guess fails the step.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/), because class 15 scores blind with a judge, and this lesson is how to calibrate one.

- Step 17: The Matched Reference Benchmark: [6.2 Run the four checks](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/good-and-plausible/); [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/); [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/)

**New words:** **identical inputs**, the same files, permissions and deadlines for both systems, from test accounts loaded with the reference day; **normal integrations**, each system with its own usual connectors and channels, the view a buyer sees; **blind scoring**, scoring outputs without knowing which system produced them; **coverage gap**, something one system can do and the other can't, recorded beside the comparison, never as a failure.

**By the end of this class, you can:**

- freeze a comparison protocol with the reference product before any run
- score blind, with a judge calibrated against your own labels and a classmate's sample
- publish both records so a grader could re-score them, with unavailable cells left blank and explained

**Your design calls:** step 17, what counts as the same work. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md`, your providers' dashboards with their spending limits and your domain's Email Routing page.

**What you'll make** (much of it is finished at home): `PROTOCOL.md` committed before the runs, both records and `benchmarks/README.md`, the judge's calibration, the classmate's blind sample, the summary, `PROMPTS.md`, tagged `step-17-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Make your design call and commit it, then the protocol | Step 17, work item 1 |
| 1:25 | Run the identical-inputs comparison, then the normal-integrations runs | Step 17, work item 2 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 17: The Matched Reference Benchmark

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 and 4 at home. The [step itself](../../step-17-the-matched-reference-benchmark/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, a bakery owner who already pays for a big lab's plan will ask why she should also pay you. The honest answer is a table: where your worker is as good, where it is worse, what each costs her in money and minutes, and what neither can do yet.

> 🏁 **Meet or beat Duet and Dots:** This step fills the meet-or-beat scorecard: matched runs against both products, every row with its evidence, and what they still do better recorded as a coverage gap.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-17-the-matched-reference-benchmark/`. Copy step 16's code by the copy rules in `AGENTS.md`, with resources renamed to `ambient-step-17-<part>` and Neon branch `ambient-step-17` from `ambient-step-16`; confirm the typecheck, the tests and `npm run evals` pass before you change anything. Re-read [sources and versions](../../docs/sources-and-versions.md) and check the reference product's page again: plans, countries and features change, and your record needs today's date.

#### The goal

A grader could re-score your comparison from the records alone and get your table. Where you could run the reference product, the matched cells hold measured results with their runs; where you couldn't, they are blank with a reason a grader would accept, and the rest of the comparison is complete.

#### The architecture

- The protocol fixes scenarios, key versions, inputs, permissions, deadlines, k, scoring order and reviewers.
- Raw outputs of the reference product and sensitive traces stay outside the public fork; records link to them and say who can open them.
- The judge scores only what the key marks as judgement, and only after calibration against your labels (record the agreement).

#### The rails

- **Claims carry their evidence label.** Never fill a cell from a vendor's description, a classmate's numbers or a guess.
- **The reference product sees only synthetic data,** in your test account.
- **Only matched runs support a comparison.**

#### Your design call: what counts as the same work?

Yours: how you make the two systems' inputs and permissions match where their products differ (the reference product may read mail but not a bank CSV, or may need a different file format), and what you record as a coverage gap rather than adapting. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-17: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which of my adaptations helps my own worker more than the reference product, and how a sceptical buyer would spot it.

#### The work, in order

1. Make your design call and commit it, then the protocol.
2. Run the identical-inputs comparison, then the normal-integrations runs.
3. Calibrate the judge, then score blind; a classmate scores a sample without knowing which is which.
4. Write the summary: up to three things your worker does as well or better, up to three it does worse, and the coverage gaps, each with its evidence. Where a row's evidence is unavailable or too thin to decide, write **not enough evidence** and say what would settle it: never fill a row to reach three. End it with the **meet-or-beat scorecard** from [Chapter 38, *Ambient AI Workers*](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/from-asked-to-ambient/): one row for each thing Duet or Dots does, with what your worker does and Meets, Beats or Falls short, each with its evidence label. What they still do better goes in as a coverage gap, not hidden.

#### Evidence to commit

`PROTOCOL.md` (committed before the runs), the records and `benchmarks/README.md`, the judge's calibration, the classmate's blind sample, the summary, and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: read your buddy's protocol and its commit date; it must be older than every run. Then pick one masked pair and guess which product it is; if you can tell every time, the masking isn't working. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 17: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 17 (what counts as the same work) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 15

Plan about 8 to 14 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 17: work items 3 and 4, then tag `step-17-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own page: [step 17](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-17.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 15.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 17.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 17 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 16](class-16.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; access to the reference product if you have it

---

← [Class 14](class-14.md) · [All classes](README.md) · [Class 16](class-16.md) →
