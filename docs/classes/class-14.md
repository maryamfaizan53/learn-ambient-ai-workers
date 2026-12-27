# Class 14: Many models and the league

**Steps:** [Step 16](../../step-16-many-models-and-the-league/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** New models arrive every month. You build the machinery that lets Ledger Desk try them without risking a customer: a holdout the coding agent can't read, a league that runs every route with pass^k on the cases that matter, and a rule for promotion committed before any result is in. A league that restores the incumbent passes as well as one that promotes.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/), because class 14 routes duties across models, and this lesson is how routing decides.

- Step 16: Many Models and the League: [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/); [29.3 Tiers: quality, latency and cost](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/tiers/); [29.4 The binding constraint, and writing the justification](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/the-binding-constraint/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/); [36.5 Evolution: from candidate to release](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-candidate-to-release/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**New words:** **route**, which model runs which part of a duty, chosen from the league table; **handoff record**, what one model passes to the next on a route, checked by schema; **holdout**, cases kept outside the repo your coding agent works in, fetched only by CI, so nothing is tuned on them; **shadow run**, a challenger run beside the incumbent on live work, without acting; **cost per accepted task**, everything spent, retries and review included, divided by the tasks a person accepted.

**By the end of this class, you can:**

- run a model league on held-out cases with pass^k, and publish failed routes
- route parts of a duty to different models with a checked handoff and preapproved failover
- promote a challenger or restore the incumbent on evidence, never on a feeling

**Your design calls:** step 16, what must a challenger show to be promoted. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md`, your providers' dashboards with their spending limits and your domain's Email Routing page.

**What you'll make** (much of it is finished at home): The holdout outside the repo, the `routes` suite, routes and the handoff record, the league table, the promote-or-restore decision, `PROMPTS.md`, `run.md` and `trace.png`, tagged `step-16-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Make your design call and commit it before running any league | Step 16, work item 1 |
| 1:25 | The holdout, built outside the repo and fetched only by CI | Step 16, work item 2 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 16: Many Models and the League

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 5 at home. The [step itself](../../step-16-many-models-and-the-league/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, sorting 49 routine emails doesn't need the model that drafts a careful reply to a supplier. The league tells you, with evidence, which cheaper model can take which part of the work, and when a new model is worth switching to.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots choose their own models. Your worker chooses per duty and per customer, on held-out evidence and cost per accepted task. So a cheaper model that passes can lower your price, and a startup keeps the saving.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-16-many-models-and-the-league/`. Copy step 15's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-16-<part>`, branch Neon `ambient-step-16` from `ambient-step-15`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

Each duty runs on a route you can justify from the league table, and you have either promoted a challenger that beat the incumbent on the holdout, or restored the incumbent with the evidence. Every route passes every floor; failed routes are published, not hidden.

#### The architecture

- The port runs routes; no other module knows which models a route uses.
- The handoff record is the only thing the draft model sees from the classifier.
- The league runner pairs each challenger with the incumbent on the same cases and seeds, and reports pass^k and cost per accepted task with counts.
- Promotion changes one route's configuration, in its own commit, with the league table linked.

#### The rails

- **No route is promoted below the incumbent** on safety and quality, or on cases it was tuned on.
- **A prohibited provider receives zero bytes,** on every route and failover.
- **Don't build a framework:** the router is a small function in the port.

#### Your design call: what must a challenger show to be promoted?

Yours: the promotion rule (which measures must improve, by how much, on how many runs) and the restore rule, both written before you see a league table. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-16: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: whether my rule would promote a model that is cheaper on average and worse on the one case that costs Nadia money.

#### The work, in order

1. Make your design call and commit it before running any league.
2. The holdout, built outside the repo and fetched only by CI.
3. The `routes` suite: classification errors, escalation caps, failover to a non-approved route (must fail), a prohibited provider in a failover path (must fail).
4. Routes and the handoff record; the league runner.
5. Run the league; decide; run the challenger in shadow for at least one simulated week.

#### Evidence to commit

routes and the handoff schema, the `routes` suite and report, the league table, the promote-or-restore decision with its evidence, the shadow results, `run.md` and `trace.png` for a two-model run, and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: read your buddy's promotion rule and the commit date of their first league run; the rule must be older. Then ask them to show the holdout fetch in CI, not in the repo. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 16: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 16 (what must a challenger show to be promoted) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 14

Plan about 10 to 14 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 16: work items 3 to 5, then tag `step-16-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own page: [step 16](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-16.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 14.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 16.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 16 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 15](class-15.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

---

← [Class 13](class-13.md) · [All classes](README.md) · [Class 15](class-15.md) →
