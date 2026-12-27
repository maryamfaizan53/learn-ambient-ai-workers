# Class 16: Price the workload

**Steps:** [Step 18](../../step-18-price-the-workload/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** A price list makes a model look cheap and a quiet month makes an ambient worker look free; neither is the cost. You price the workload from your own records, with the serverless runtime close to zero and model calls and review minutes counted honestly, then add an allowance so one crisis month can't eat the margin, and defend the price to the owner.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [37.1 Contribution, not profit](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/contribution-not-profit/), because class 16 prices the workload, and this lesson is the number a price must protect.

- Step 18: Price the Workload: [37.1 Contribution, not profit](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/contribution-not-profit/); [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/); [32.4 Price your own worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/); [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/); [29.9 Token budgets, and quantifying a saving](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/token-budgets-and-a-saving/)

**New words:** **workload**, what one customer's month asks of the worker: events, runs, model calls, retries, storage and review minutes; **contribution**, price minus the variable cost of serving that customer; **allowance**, a customer's monthly budget of ambient work, enforced by code; **deferral**, non-urgent work moved to the next period once the allowance is reached, and said so to the owner.

**By the end of this class, you can:**

- build one shop's workload from your own records at 1x, 3x and 10x, with review time counted
- compute contribution at five prices and choose one that covers the work with a margin you defend
- enforce an allowance that warns once at 80 percent, defers non-urgent work and never defers an urgent event silently

**Your design calls:** step 18, how is watching priced. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md`, your providers' dashboards with their spending limits and your domain's Email Routing page.

**What you'll make** (much of it is finished at home): The workload model, the `budget` suite, the allowance in code, the price in Ledger Desk's plans, `PRICE.md` with the buyer's calculation challenged by a classmate playing Nadia, `PROMPTS.md`, tagged `step-18-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Build the workload model from your records first; label every estimate | Step 18, work item 1 |
| 1:10 | Make your design call and commit it | Step 18, work item 2 |
| 1:55 | The `budget` suite | Step 18, work item 3 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 18: Price the Workload

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 and 5 at home. The [step itself](../../step-18-price-the-workload/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, the Academy priced a closed month by volume band. Now some of the value is a problem caught on a Wednesday morning. You decide whether watching is part of the monthly fee, an add-on, or priced by duty, from what it costs you to run and what it is worth to her.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots are priced per person, inside one person's plan and its usage limits. You price per job: cost per accepted task and cost on a quiet day, labeled as estimates. That is the economics a buyer, and your own startup, can check.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-18-price-the-workload/`. Copy step 17's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-18-<part>`, branch Neon `ambient-step-18` from `ambient-step-17`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

You can show what one Ledger Desk shop's ambient month costs at 1x, 3x and 10x, which price covers it with a margin you chose, and what happens on the day a shop hits its allowance: a warning once, non-urgent work deferred and said so, urgent events still handled.

#### The architecture

- The allowance is read by the trigger handler and the port; a run that would exceed it is deferred (non-urgent) or allowed and flagged (urgent), never silently dropped.
- Every cost figure links to the record it came from; every price is dated.
- The price lives in Ledger Desk's existing plans, not in a new billing system.

#### The rails

- **Every run has a budget, and a stop can't be bypassed.**
- **Claims carry their evidence label:** an estimated volume is labelled as an estimate, with its source.
- **Don't build a framework:** use the billing you built in the Academy.

#### Your design call: how is watching priced?

Yours: whether ambient duties are inside the monthly fee, an add-on, or priced per duty; the price; the allowance; and what you tell the owner when non-urgent work is deferred. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-18: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: what a busy shop at 10x costs me under my price, and whether Nadia would still feel the price was fair on a quiet month.

#### The work, in order

1. Build the workload model from your records first; label every estimate.
2. Make your design call and commit it.
3. The `budget` suite: the 80 percent warning once, deferral at 100, an urgent event at 100 percent (handled and flagged), a restart that tries to reset the count.
4. The allowance in code, then the price in the plans.
5. Write `PRICE.md` with the buyer's calculation; have a classmate playing Nadia challenge it.

#### Evidence to commit

`benchmarks/workload.md`, the cost and contribution tables, `PRICE.md`, the allowance code, the `budget` suite and report, and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Nadia from a card, with her own budget. Walk her through `PRICE.md`; she pushes back on the price, and you answer from your records, not from a feeling. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: read your buddy's `PRICE.md` and find the line that comes from their own records; then ask what the price is if review minutes double. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 18: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 18 (how is watching priced) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 16

Plan about 6 to 10 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 18: work items 4 and 5, then tag `step-18-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own page: [step 18](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-18.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 16.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 18.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 18 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 17](class-17.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

---

← [Class 15](class-15.md) · [All classes](README.md) · [Class 17](class-17.md) →
