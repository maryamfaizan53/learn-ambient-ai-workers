# Class 13: Keep the worker, change the model

**Steps:** [Step 15](../../step-15-the-provider-switch/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** This is the bootcamp's title, proved. The day pauses after the 08:00 draft on one provider and finishes on another from the record alone, still passing its answer key. Then a customer prohibits a provider, and you prove from two independent logs that nothing reached it, not even a tenant ID. Milestone 3 ends here, with a defence.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [23.13 What keeps a leaked key from working forever?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/keys-that-expire-and-no-keys-at-all/), because class 13 handles keys per customer, and this lesson is why a leaked key must stop working.

- Step 15: The Provider Switch: [23.13 What keeps a leaked key from working forever?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/keys-that-expire-and-no-keys-at-all/); [23.10 Where is each person's token kept?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/a-vault-per-person-and-company/); [10.2 Can this data go in, and by which route?](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/can-this-data-go-in/); [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/); [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

**New words:** **provider policy**, a customer's allowed providers, and any it prohibits, read by the port before anything else; **bring your own key**, a customer's own provider credential, used only for that customer; **checkpoint**, the saved task record and revision a run can resume from on any allowed provider; **zero bytes**, no request, prompt, attachment or metadata for that customer reached the prohibited provider.

**By the end of this class, you can:**

- keep provider keys out of code, prompts and the database, and rotate or revoke one without downtime
- switch a live task from provider A to B at a checkpoint with no edit to the duty, permissions or approval rules
- prove from two logs that a prohibited provider received zero bytes, and defend the milestone

**Your design calls:** step 15, what does a checkpoint hold, and what if no allowed provider qualifies. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md`, your providers' dashboards with their spending limits and your domain's Email Routing page.

**What you'll make** (much of it is finished at home): Provider policy and key references, rotation and revocation drills, the checkpoint-and-resume path, the zero-bytes check, the `keys` and `switch` suites, a defence video link, `PROMPTS.md`, `run.md` and `trace.png`, tagged `step-15-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Make your design call and commit it | Step 15, work item 1 |
| 1:15 | The `keys` suite first | Step 15, work item 2 |
| 2:15 | 🧠 AI-free challenge, every AI app closed | Below |
| 2:35 | 🎙️ Defence rehearsal in pairs | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 15: The Provider Switch

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 6 at home. The [step itself](../../step-15-the-provider-switch/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, a bakery's data terms may say "this provider only", and a bigger customer may bring its own key. Next month a cheaper model will arrive. The promise you can now make to both is the bootcamp's title: keep the worker, change the model.

> 🏁 **Meet or beat Duet and Dots:** With Duet or Dots, the vendor picks the model. Your worker switches providers at a checkpoint in the middle of a task, with no duty, permission or approval changed. It can also send zero bytes to a provider a customer bans.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-15-the-provider-switch/`. Copy step 14's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-15-<part>`, branch Neon `ambient-step-15` from `ambient-step-14`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

The day pauses after the 08:00 draft on provider A, finishes on provider B from the record with no edit to the duty, the permissions or the approval rules, and passes its key, the oven repair and no duplicate alert included. With B prohibited, the same day completes on an allowed route (or stops with a clear reason if none qualifies), and the logs show zero bytes to B.

#### The architecture

- The port's first check is the customer's provider policy; capability (step 3's qualification) comes second and cost last.
- Keys never enter Neon, a duty, a prompt, a trace or an export; Neon holds references. Rotation swaps the reference; revocation makes the port refuse with a reason.
- The switch is configuration on the duty's route, applied at a checkpoint; the next request is rebuilt from the task record, not from the previous provider's conversation.
- The zero-bytes check reads two independent logs (yours and the gateway's) and fails on any request for the tenant to the prohibited provider.

#### The rails

- **A prohibited provider receives zero bytes.**
- **The application keeps the commitments:** only the task record crosses a switch.
- **Only the model port talks to a model,** and a switch that needed an edit anywhere else fails the step.

#### Your design call: what does a checkpoint hold, and what if no allowed provider qualifies?

Yours: exactly what the checkpoint carries to the next provider (the revision, the verified options, the sources' IDs, the draft?), and what the worker does when the customer's policy leaves no qualified model for a duty: stop, fall back to a weaker duty, or ask the owner. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-15: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: what my checkpoint carries that a new provider could misread, and what Nadia sees if her duty stops for lack of a provider.

#### The work, in order

1. Make your design call and commit it.
2. The `keys` suite first: a key in a prompt or trace (must fail), rotation mid-day, revocation, bring your own key used only for its customer.
3. Provider policy and key references; the rotation and revocation drills.
4. The `switch` suite: A to B at the checkpoint for every pair you can run, and the prohibited run with the zero-bytes check.
5. Run the switch live once in each direction and the prohibited run once, within a budget you approve.
6. Record your defence.

#### Evidence to commit

the policy and key code, the `keys` and `switch` suites and reports, the outbound log and gateway log extracts for the prohibited run (redacted), the switch results in the model record, the defence video link, and `PROMPTS.md`.

### 🧠 AI-free challenge (20 minutes)

With every AI app closed, read an outbound log and a gateway log for a prohibited run and decide whether any byte reached the prohibited provider; then list what the checkpoint carried across the switch. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### 🎙️ Defence rehearsal

In pairs, take turns with defence 3 in your own words ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)): show the worker doing the milestone's job, walk one event or action end to end through the record, explain one rail and the test that proves it, and one design call you made and what would change it. Your partner asks one question a grader would. You record the real defence at home, in one take.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 15: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 15 (what does a checkpoint hold, and what if no allowed provider qualifies) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Your AI-free challenge line is in `NOTES.md`
- [ ] You rehearsed your defence, and your partner asked you a grader's question
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 13

Plan about 10 to 14 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 15: work items 3 to 6, then tag `step-15-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README. Record defence 3 in one take ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)) and put its link in `NOTES.md`.

**2. Practice questions,** on their own page: [step 15](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-15.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 13.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 15.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 15 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 14](class-14.md)'s page.

**6. Submit milestone 3,** last, once everything above is committed, tagged and pushed: update the form with your fork's URL, `15` as the last step you completed, and defence 3's video link ([SUBMITTING, section 8](../../SUBMITTING.md#8-submit-your-work)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

---

← [Class 12](class-12.md) · [All classes](README.md) · [Class 14](class-14.md) →
