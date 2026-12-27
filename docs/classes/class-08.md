# Class 8: The day, end to end

**Steps:** [Step 09](../../step-09-the-reference-day-end-to-end/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Everything built so far meets on one Wednesday morning: the brief, the 08:00 email, the duplicate at 08:01, the restart and the oven repair that makes the morning's options wrong. You replay the whole day on both providers until the answer key passes, add corrections that stick without ever overriding the payroll rule, and put a first matched run of the reference product beside your own. Milestone 2 ends here, with a defence.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/), because class 8 adds memory, and this lesson is the rule that memory never overrides policy.

- Step 09: The Reference Day, End to End: [26.6 Memory outside the window, scoped per person and company](https://agentfactory.panaversity.org/building-ai-workers/context-engineering/memory-outside-the-window/); [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/); [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/); [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/); [26.2 Reading context use in a trace](https://agentfactory.panaversity.org/building-ai-workers/context-engineering/reading-context-use-in-a-trace/); [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/); [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/)

**New words:** **decision log**, per event: deduped or not, classified how, what was proposed, what code withdrew and why; **confirmed correction**, a change Nadia confirms, stored with its scope, its owner and a way to delete it; **provenance**, where a remembered fact came from, so it can be checked or removed; **matched run**, a run of the reference product on the same inputs, recorded with its label.

**By the end of this class, you can:**

- run Sunrise Bakery's whole day end to end on both providers and pass its answer key
- keep corrections that change later options as Nadia meant, and nothing else, and never override policy
- reconcile the day's token bill with AI Gateway, record a first matched reference-product run, and defend the milestone

**Your design calls:** step 09, what may the worker remember, and for how long. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md` and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): Every `reference-day` case on, `scripts/replay.ts` and decision logs on both providers, `src/memory/` and the `memory` suite, the token bill, the matched-run record, a defence video link, `PROMPTS.md`, tagged `step-09-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Make your design call and commit it | Step 09, work item 1 |
| 1:15 | Turn on every pending case in the `reference-day` suite | Step 09, work item 2 |
| 2:15 | 🧠 AI-free challenge, every AI app closed | Below |
| 2:35 | 🎙️ Defence rehearsal in pairs | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 09: The Reference Day, End to End

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 7 at home. The [step itself](../../step-09-the-reference-day-end-to-end/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, this is the demo a shop owner would believe: the email arrives, the worker finds the problem, survives a restart, changes its advice when the oven repair lands, and Nadia decides in a minute. When she says "never suggest paying Metro Flour late, find the money elsewhere", the worker asks whether she means always, and remembers only what she confirms.

> 🏁 **Meet or beat Duet and Dots:** This is your first full meet-or-beat run: the same day, a restart in the middle, nothing lost and nothing sent twice. How the vendors handle a restart is not published. Yours is tested, and anyone can rerun the test.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-09-the-reference-day-end-to-end/`. Copy step 8's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-09-<part>`, branch Neon `ambient-step-09` from `ambient-step-08`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

Sunrise Bakery's day passes its answer key end to end on both providers: two notifications on one task, one task, no invented figure, the stale options withdrawn at 08:30 with the reason, no unapproved send. A correction Nadia confirms changes later options as she meant and nothing else. You know what the day cost, to the token, and how it compares with the reference product's run.

#### The architecture

- The replay harness drives the sources Worker's simulated clock; nothing in the worker knows it is a replay.
- Corrections live in Neon under row-level security, per tenant and per person, and reach the model only as constraints the code also checks.
- The decision log is generated from the records, not from the model's account of itself.

#### The rails

- **Memory never overrides policy,** and no correction can make an option that breaks the payroll rule acceptable.
- **A message is never an approval, and outside text is data:** an email can't create a correction.
- **Only matched runs support a comparison.**

#### Your design call: what may the worker remember, and for how long?

Yours: which kinds of correction the worker may keep (about suppliers? about timing? about wording?), the default expiry, and what the worker asks before keeping one. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-09: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which correction, kept forever, would hurt Nadia most a year from now, and whether my rule would keep it.

#### The work, in order

1. Make your design call and commit it.
2. Turn on every pending case in the `reference-day` suite. Replay the day on both providers and fix what fails between the parts.
3. The `memory` suite, then `src/memory/`, with the replay of earlier cases before a correction is used.
4. The day's token bill, reconciled with AI Gateway.
5. The matched run with the reference product, recorded with its permissions and evidence label.
6. Verify at four levels ([how](../agentic-app-verification.md)): write your own oracle cases first, then have Claude replay the day on staging, drive a real browser to the inbox at 07:30, 08:30 and after a restart as your test user (you sign in), compare it and the records with the answer key and your cases, and stop at the mismatches before changing code. Write `VERIFICATION.md`.
7. Record your defence.

#### Evidence to commit

`scripts/replay.ts`, decision logs for the day on both providers, `src/memory/`, the `memory` suite and report, the token bill, the matched-run record, the defence video link, and `PROMPTS.md`.

### 🧠 AI-free challenge (20 minutes)

With every AI app closed, read a decision log for the day and mark every point where the worker should have stayed silent, withdrawn an option, or stopped and asked. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### 🎙️ Defence rehearsal

In pairs, take turns with defence 2 in your own words ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)): show the worker doing the milestone's job, walk one event or action end to end through the record, explain one rail and the test that proves it, and one design call you made and what would change it. Your partner asks one question a grader would. You record the real defence at home, in one take.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 09: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 09 (what may the worker remember, and for how long) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Your AI-free challenge line is in `NOTES.md`
- [ ] You rehearsed your defence, and your partner asked you a grader's question
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 8

Plan about 8 to 12 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 09: work items 3 to 7, then tag `step-09-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README. Record defence 2 in one take ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)) and put its link in `NOTES.md`.

**2. Practice questions,** on their own page: [step 9](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-09.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 8.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 9.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 9 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 9](class-09.md)'s page.

**6. Submit milestone 2,** last, once everything above is committed, tagged and pushed: update the form with your fork's URL, `9` as the last step you completed, and defence 2's video link ([SUBMITTING, section 8](../../SUBMITTING.md#8-submit-your-work)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; access to the reference product if you have it (otherwise record unavailable with the reason)

---

← [Class 7](class-07.md) · [All classes](README.md) · [Class 9](class-09.md) →
