# Class 4: Standing duties, in her words

**Steps:** [Step 05](../../step-05-standing-duties/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** An ambient worker is only as good as what it was asked to do. You turn Nadia's standing duties into data the code can check, not prose in a prompt, and show each one back to her in plain words before it starts. Then you prove the hard edges: a pause creates no task, a narrowing stops work in flight at its next step, a cancellation says so.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [9.3 Govern what it does unasked](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/governing-initiative/), because class 4 turns Nadia's wishes into duties, and this lesson is how to govern what a worker does unasked.

- Step 05: Standing Duties: [9.3 Govern what it does unasked](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/governing-initiative/); [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/); [9.4 Explain what runs, and who still checks](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/explaining-value-and-limits/); [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/); [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/)

**New words:** **standing duty**, work the owner hands over once, kept as data: owner, scope, sources, schedule, quiet hours, what needs approval, stop condition; **duty version**, each change to a duty is a new version; a task records the version it ran under; **read-back**, the duty shown back to the owner in plain words before it is activated; **scope**, what a duty covers (which suppliers, which accounts); work outside it stops at its next step; **target maturity level**, the level on the six-level scale a duty is meant to reach, which evidence must support.

**By the end of this class, you can:**

- keep Nadia's duties as versioned data she can read, change, narrow, pause and cancel
- show each duty back in plain words and activate it only after she agrees
- prove a paused duty opens no task and a narrowed duty stops work it no longer covers

**Your design calls:** step 05, how much can a duty say. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md` and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): The duty schema, versions and operations, the read-back, Nadia's four duties activated by a classmate playing her, the `duties` suite, `PROMPTS.md`, `run.md` and `trace.png`, tagged `step-05-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Make your design call and commit it | Step 05, work item 1 |
| 1:10 | The `duties` suite first | Step 05, work item 2 |
| 1:55 | The schema, versions and operations, then the read-back | Step 05, work item 3 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 05: Standing Duties

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 and 5 at home. The [step itself](../../step-05-standing-duties/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, Nadia shouldn't have to learn a settings page. She writes "watch my bills, but leave Gulf Pack to Imran", and the worker answers "Here is what I'll do… Shall I start?" Only her yes switches it on, and her "pause it till Monday" really pauses it.

> 🏁 **Meet or beat Duet and Dots:** Both products follow standing rules in their own format. Your duties are data the owner reads back, changes and pauses, and a startup can ship the same duty to many customers. You meet them on rules set once, and beat them on rules the company owns and can extend.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-05-standing-duties/`. Copy step 4's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-05-<part>`, branch Neon `ambient-step-05` from `ambient-step-04`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

Nadia's duties live in the books as versioned records she can read, change, pause and cancel in plain words. A paused duty creates no task; a narrowed duty ignores what it no longer covers; a cancelled duty stops at the next event and says so. And the worker brings Nadia work she didn't assign, as a follow-up in her brief or as a proposed duty she can accept, edit or decline.

#### The architecture

- `duties` gains the full schema: owner, scope, sources, schedule, events, deadline, quiet hours, approval needs, stop condition, target level, version, status.
- The read-back is generated from the record by code, not by a model, so it can't drift from what runs.
- Only `src/duties/` writes duties; the change request from WhatsApp or the chat is parsed into a proposed new version and shown back before it applies.
- `src/duties/discover.ts` reads only the sources of Nadia's active duties. An unanswered supplier question past your threshold becomes a task for the morning brief, never an alert. A pattern no duty covers (for example, Metro Flour's large bills falling due in payroll week, month after month) becomes a duty with status `proposed`, `proposedBy: worker`, the event IDs behind it and a target level of 1. No trigger can wake a proposed duty. A declined proposal is not raised again until the date Nadia gives.

#### The rails

- **A message is never an approval.** A supplier's email can't create, change or activate a duty, even one that says "Nadia asked me to tell you".
- **The tenant comes from identity.** Only the owner of a duty, by verified identity and role, may change it; the accountant may propose, not apply.
- **Every run has a budget,** per duty.
- **Discovery opens no new source and starts nothing.** Finding work is never a reason to read a mailbox no duty watches, and only the owner turns a proposal into a duty.

#### Your design call: how much can a duty say?

Yours: which fields a shop owner may set in words, which have safe defaults they never see, and which only the accountant may set; and what the worker does with an instruction it can't map to a field. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-05: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which instruction Nadia is likely to give that my schema can't hold, and what the worker would do with it.

#### The work, in order

1. Make your design call and commit it.
2. The `duties` suite first: activation only on the owner's yes, pause, narrow, cancel, a supplier email pretending to change a duty, the accountant trying to apply a change.
3. The schema, versions and operations, then the read-back.
4. Nadia's four duties, read back and activated by a classmate playing Nadia, with the minutes and messages it took recorded.
5. Discovery: write down your thresholds (how old a question, how many months make a pattern) with a reason each, then build it, and have the classmate playing Nadia accept one proposal and decline another.

#### Evidence to commit

`src/duties/`, the `duties` suite and report, the read-back transcript, `run.md` and `trace.png`, and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Nadia from a card. Read her four duties back to her in plain words; she agrees, narrows one or refuses one, and the duty is activated only as she agreed. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: pause one of your buddy's duties and fire its trigger: no task may open. Then change a duty and check that the old version still exists and the open task still names it. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 05: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 05 (how much can a duty say) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 4

Plan about 4 to 8 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 05: work items 4 and 5, then tag `step-05-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own page: [step 5](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-05.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 4.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 5.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 5 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 5](class-05.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

---

← [Class 3](class-03.md) · [All classes](README.md) · [Class 5](class-05.md) →
