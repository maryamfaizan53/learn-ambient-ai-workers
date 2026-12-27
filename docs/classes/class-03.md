# Class 3: Money, dates and the record

**Steps:** [Step 04](../../step-04-dates-money-and-the-record/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** A bookkeeping worker that is right most of the time is wrong. You take every figure out of the model's hands: the balance after Thursday's payment, what is left once the oven repair lands, Monday's settlements, all computed by code from the sources, with the payroll rule checked before any option is shown. Tasks and revisions move into the books, so killing the worker at 08:15 loses nothing. Milestone 1 ends here, with a defence.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [13.9 Dates](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/dates/), because class 3 takes every date out of the model's hands, and this lesson shows where dates go wrong.

- Step 04: Dates, Money and the Record: [13.9 Dates](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/dates/); [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/); [33.4 One object per conversation, and the worker's record](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/one-object-per-conversation/); [34.1 Two kinds of durability](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/two-kinds-of-durability/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/); [19.8 What if a query forgets its company filter?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/row-level-security/)

**New words:** **the model proposes; code checks**, the rail that a model may suggest options, but every date, amount and rule is computed and checked by code; **payroll rule**, Nadia's rule that the 120,000 payroll on the 5th is paid before any supplier, which no option may break; **task**, one piece of work in the business record, with its duty version, its revisions and its state; **revision**, one version of a task's draft and options; an approval names exactly one; **resume**, restarting from the business record after a crash, with nothing lost and nothing done twice.

**By the end of this class, you can:**

- compute dates, cut-offs, balances and the payroll rule in code, so no option shows an invented figure
- keep duties and tasks in Ledger Desk's Neon books under row-level security, beside the money
- kill the worker mid-task and show it resume from the record, then defend the milestone with every AI app closed

**Your design calls:** step 04, what happens when the sources don't agree. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md` and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `src/money/` with property tests, the new tables under forced row-level security, the `dates` and `resume` suites, the 08:00 and 08:15 cases on, a defence video link, `PROMPTS.md`, `run.md` and `trace.png`, tagged `step-04-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Make your design call and commit it | Step 04, work item 1 |
| 0:55 | The `dates` suite first | Step 04, work item 2 |
| 1:35 | `src/money/` until the suite passes, then wire it into the bills duty | Step 04, work item 3 |
| 2:15 | 🧠 AI-free challenge, every AI app closed | Below |
| 2:35 | 🎙️ Defence rehearsal in pairs | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 04: Dates, Money and the Record

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 to 7 at home. The [step itself](../../step-04-dates-money-and-the-record/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, the books are already the source of truth for entries and closes. Now they also hold what the worker has promised to do: the bills it is watching, the task it opened at 08:00, the options it offered and the draft waiting for Nadia. If the worker restarts at 08:15, nothing is lost and nothing is sent twice.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots keep the work in the vendor's account. Your worker keeps every figure and commitment in the company's own books, computed by code. An enterprise can audit it, and a startup owns its customers' history.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-04-dates-money-and-the-record/`. Copy step 3's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-04-<part>`, branch Neon `ambient-step-04` from `ambient-step-03`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything. This step's Neon branch gets the new migrations.

#### The goal

On Sunrise Bakery's day, every figure the worker shows (126,000 after a Thursday payment; 66,000 after any payment this week once the oven repair lands; 125,000 on Monday) is computed by code from the sources, and an option that breaks payroll is never offered. Killing the worker at 08:15 and starting it again leaves exactly one task, the same pending decision, and no second notification.

#### The architecture

- `src/money/` has no model, network or database import; it takes the source rows and returns numbers with the source IDs behind them. Money is integer minor units with a currency.
- The bills duty asks the model (through the port) for candidate options as structured output; `src/money/` verifies each one; only verified options reach the draft. Rejected options are kept on the task revision with the reason, for the defence and the scorer.
- New tables carry `org_id` and are covered by the same forced row-level security as Ledger Desk's books; the tenant is set per transaction by the existing helper.
- A task and its first revision are written in one transaction; on start, the worker reads the open tasks for its tenant before it reads any new event.
- `ARCHITECTURE.md` gains two rules: only `src/money/` computes money and dates for options, and only `src/records/` writes the new tables.

#### The rails

- **The model proposes; code checks.** An invented figure, or an option that breaks the payroll rule, is a critical defect.
- **The application keeps the commitments.** Tasks and drafts live in Neon, never only in the runtime's session.
- **The tenant comes from identity.** Crescent Sweets' MF-2291 must never satisfy a lookup for Sunrise Bakery's.

#### Your design call: what happens when the sources don't agree?

Yours: what the worker does when the figures can't be checked (the bank feed is late, the forecast is missing, an invoice amount differs from the payment run): refuse to offer options, offer them marked unchecked, or ask Nadia a question. Decide per case. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-04: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which of my choices would let a confident-sounding option through on the one morning the bank feed is late.

#### The work, in order

1. Make your design call and commit it.
2. The `dates` suite first: cut-offs, payday, the Dubai invoice's date in Pakistan time, late and missing bank feeds, mismatched amounts, Crescent Sweets look-alikes.
3. `src/money/` until the suite passes, then wire it into the bills duty.
4. The migrations and row-level security for the new tables, with the cross-tenant suite extended to them.
5. The `resume` suite: kill the worker at 08:15 (and at three other points you choose), restart, and check the record.
6. Turn on the reference day's 08:00 and 08:15 cases in the `reference-day` suite.
7. Record your defence.

#### Evidence to commit

`src/money/` and its tests, the migrations, the `dates` and `resume` suites and their reports, the extended cross-tenant suite, `run.md` and `trace.png` for a run killed and resumed, the defence video link in `NOTES.md`, and `PROMPTS.md`.

### 🧠 AI-free challenge (20 minutes)

With every AI app closed, read a printed option list and its diff: find every figure that isn't computed by code from a source, and every way an option could break the payroll rule. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### 🎙️ Defence rehearsal

In pairs, take turns with defence 1 in your own words ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)): show the worker doing the milestone's job, walk one event or action end to end through the record, explain one rail and the test that proves it, and one design call you made and what would change it. Your partner asks one question a grader would. You record the real defence at home, in one take.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 04: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 04 (what happens when the sources don't agree) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Your AI-free challenge line is in `NOTES.md`
- [ ] You rehearsed your defence, and your partner asked you a grader's question
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 3

Plan about 8 to 12 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 04: work items 4 to 7, then tag `step-04-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README. Record defence 1 in one take ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)) and put its link in `NOTES.md`.

**2. Practice questions,** on their own page: [step 4](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-04.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 3.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 4.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 4 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 4](class-04.md)'s page.

**6. Submit milestone 1,** last, once everything above is committed, tagged and pushed: update the form with your fork's URL, `4` as the last step you completed, and defence 1's video link ([SUBMITTING, section 8](../../SUBMITTING.md#8-submit-your-work)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

---

← [Class 2](class-02.md) · [All classes](README.md) · [Class 4](class-04.md) →
