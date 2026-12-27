# Class 5: Triggers that fire once, and a worker that sleeps

**Steps:** [Step 06](../../step-06-triggers-once-per-event/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Ambient work is mostly waking at the right time and doing nothing twice. Queues deliver at least once, mail servers resend and people press approve twice, so you dedupe before any model is called and key every intended action. They also see the serverless promise for themselves: between events nothing runs, and a worker without `onWake` quietly stays in memory and on the bill.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [34.3 How work arrives: web events and schedules](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/how-work-arrives/), because class 5 wakes the worker on events and schedules, and this lesson shows how work arrives.

- Step 06: Triggers, Once per Event: [9.2 Give every run what it needs](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/scheduled-and-event-triggered/); [34.3 How work arrives: web events and schedules](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/how-work-arrives/); [23.15 How does work start and report with nobody there?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/schedules-and-webhooks/); [34.5 The handoff that can go wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/the-handoff-that-can-go-wrong/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/); [33.7 Deploy and read the bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/deploy-and-read-the-bill/)

**New words:** **trigger**, what starts a duty run: a schedule, a source event, or a resume after a reply or an approval; **event key**, tenant + duty + source event ID; the record that an event has been handled; **dedupe before inference**, checking the event key before any model call, so a duplicate costs nothing; **missed wakeup**, a scheduled run missed while the worker was down, recovered once on return; **sleeping while it waits**, the Durable Object leaving memory while a task waits, brought back by Pi's `onWake`; without it, the worker is always on and billed.

**By the end of this class, you can:**

- start work from schedules and queue events with nobody there, and recover a missed wakeup once
- deduplicate every event before any model call, and give every intended action its own key
- measure what the worker costs while it waits, and show that it really sleeps

**Your design calls:** step 06, schedule or event for each duty, and what counts as the same event. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md` and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `src/triggers/`, the `triggers` and `dedupe` suites, an `onWake` handler, the idle-cost note in `NOTES.md`, `run.md` and `trace.png` showing a duplicate stopped before any model call, `PROMPTS.md`, tagged `step-06-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Make your design call and commit it | Step 06, work item 1 |
| 1:05 | The `dedupe` suite first | Step 06, work item 2 |
| 1:55 | The queue intake, dedupe and action keys, then the atomic draft-and-entry write | Step 06, work item 3 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 06: Triggers, Once per Event

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 to 6 at home. The [step itself](../../step-06-triggers-once-per-event/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, the monthly close already starts on a schedule. Now the worker also notices the Metro Flour email at 08:00 without anyone asking, and when the same email arrives again at 08:01, it knows it has already seen it and spends nothing on it.

> 🏁 **Meet or beat Duet and Dots:** A computer that waits is kept ready all day. Your worker wakes only for an event and handles each event once, so a quiet day costs almost nothing. This is how you beat them on cost, for a small shop and for a startup's margins.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-06-triggers-once-per-event/`. Copy step 5's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-06-<part>`, branch Neon `ambient-step-06` from `ambient-step-05`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

On Sunrise Bakery's day the brief arrives at 07:30, the 08:00 email opens one task, the 08:01 duplicate and the 49 routine items cost no model call for the duplicate and create no task for the routine ones that don't need one, and a worker that was down from 07:00 to 09:00 catches up once. You know what the worker costs on a day when nothing happens.

#### The architecture

- The sources Worker replays the timeline onto a queue at simulated times; the worker's consumer is the only entry for events.
- `src/triggers/dedupe.ts` runs first in every handler and is the only reader of `event_keys`.
- Schedules are per tenant and computed in the tenant's time zone; quiet hours are read from the duty.
- Long waits (for a reply or an approval) are a Workflow step or a Durable Object alarm, never a running process; the Pi harness has an `onWake` handler, so the object sleeps while it waits.

#### The rails

- **Once per event, once per action.**
- **The tenant comes from identity:** the queue message carries the tenant envelope, and the handler re-checks it before touching data.
- **Every run has a budget,** and a catch-up run gets one budget, not one per missed tick.

#### Your design call: schedule or event for each duty, and what counts as the same event?

Yours: which of Nadia's duties run on a schedule, which on events and which on both; and what makes two events "the same" (the same `Message-ID`? the same invoice number from the same supplier? the same bank row ID?) for each source. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-06: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: one pair of events Ledger Desk will see that my rule calls the same but Nadia would call different, and one pair the other way round.

#### The work, in order

1. Make your design call and commit it.
2. The `dedupe` suite first: the 08:01 duplicate, redelivery from the queue, the same invoice in two emails, two bank rows with the same amount and payee on the same day (different events), and Crescent Sweets' identical-looking email.
3. The queue intake, dedupe and action keys, then the atomic draft-and-entry write.
4. The `triggers` suite: the brief at 07:30 Pakistan time, an event during quiet hours, a resume after a reply, and a two-hour outage.
5. Measure the idle cost for one tenant for one simulated week and write it in `NOTES.md` with how you measured it, including whether the Durable Object slept while it waited (no warning in the logs that it stays in memory).
6. Turn on the reference day's 07:30 and 08:01 cases.

#### Evidence to commit

`src/triggers/`, the `triggers` and `dedupe` suites and reports, the idle-cost note, `run.md` and `trace.png` showing a duplicate stopped before any model call, and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: replay the 08:00 event three times against your buddy's worker and read the outbound log: one task, one model call, no second alert. Then read their idle-cost measurement and ask how they measured it. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 06: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 06 (schedule or event for each duty, and what counts as the same event) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 5

Plan about 8 to 12 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 06: work items 4 to 6, then tag `step-06-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own page: [step 6](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-06.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 5.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 6.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 6 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 6](class-06.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

---

← [Class 4](class-04.md) · [All classes](README.md) · [Class 6](class-06.md) →
