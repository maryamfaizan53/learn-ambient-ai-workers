# Class 17: Run it anywhere, then decide

**Steps:** [Step 19](../../step-19-run-it-anywhere-then-decide/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** The last question is whether this worker should be released, and the bootcamp makes someone else able to answer it. A classmate deploys the worker from the fork and reproduces the day; a customer leaves with an export that carries no key; drills show the team can run it on a bad day. The release review is graded on honesty: a review that says stop, with the evidence, passes.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/), because class 17 hands the worker to others, and this lesson covers tenants, connectors and deletion.

- Step 19: Run It Anywhere, Then Decide: [37.7 Build or rent, once more](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/build-or-rent-once-more/); [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/); [11.2 Where a failure lives: five causes, cheapest first](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/where-a-failure-lives/); [11.3 Fix one thing, and make the fix last](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/three-levers/); [36.5 Evolution: from candidate to release](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-candidate-to-release/); [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/)

**New words:** **independent deployment**, someone who isn't you deploying the worker from your fork and reproducing your result; **export**, a customer's data taken out with no keys and with old approvals void, restorable elsewhere; **preregistration**, the pilot's rules, written and committed before the pilot starts; **fix forward**, shipping a new version instead of rolling back, when an upgrade has changed what is stored.

**By the end of this class, you can:**

- run the worker three ways (hosted, in a customer's account, with the customer's own key) and have a classmate reproduce it
- drill a broken connector, a Pi upgrade and model drift, each with a short incident note
- preregister a pilot and write a release review the evidence supports, even if it says stop, then defend the bootcamp

**Your design calls:** step 19, what would make you stop. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md`, your providers' dashboards with their spending limits and your domain's Email Routing page.

**What you'll make** (much of it is finished at home): `PILOT.md` and the design call committed first, the `portability` suite, `RUN-IT.md`, the drills and incident notes, `RELEASE-REVIEW.md`, `DOES-IT-PAY.md` (the final report), a defence video link, tagged `step-19-done` and pushed; the two Domain 9 mocks, the two full PCSF-F mocks and the booking decision in `NOTES.md`

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Make your design call and commit it, then `PILOT.md` | Step 19, work item 1 |
| 1:15 | The `portability` suite | Step 19, work item 2 |
| 2:15 | 🧠 AI-free challenge, every AI app closed | Below |
| 2:35 | 🎙️ Defence rehearsal in pairs | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 19: Run It Anywhere, Then Decide

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 5 at home. The [step itself](../../step-19-run-it-anywhere-then-decide/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, this is the decision before real shops: is the worker safe, useful and affordable enough to watch twenty bakeries' bills for a month, and if not, what exactly is missing? A review that says "not yet", with evidence, is a pass.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots run only on their vendor's cloud. Your worker runs hosted, on the customer's own key or in the customer's own account, so an enterprise is never locked in and a startup can sell it either way.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-19-run-it-anywhere-then-decide/`. Copy step 18's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-19-<part>`, branch Neon `ambient-step-19` from `ambient-step-18`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything. You also need a second Cloudflare account and Neon project for the independent deployment, with their own spending limits.

#### The goal

Someone who isn't you can deploy the worker from your fork and reproduce your reference-day result; a customer can leave with an export and restore it elsewhere without carrying a key or an old approval; your drills show you can operate it; and your release review makes a decision the evidence supports, including stop.

#### The architecture

- The export is a versioned, Zod-checked file with no secrets and every approval marked void.
- The independent deployment uses only the fork, its docs and its own accounts.
- The pilot protocol and the release review cite records, not impressions.

#### The rails

- **Synthetic data until the pilot.** Real shops need the consent and safety rehearsal in `PILOT.md`, and the pilot itself comes after the bootcamp.
- **Claims carry their evidence label.**
- **Every run has a budget,** in every mode.

#### Your design call: what would make you stop?

Yours: the pilot's success and stop rules (which measures, which thresholds, who decides), and the release decision you make from today's evidence. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-19: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: the result in week two of the pilot that I would be most tempted to explain away, and whether my stop rule would catch it.

#### The work, in order

1. Make your design call and commit it, then `PILOT.md`, before anything else in the step.
2. The `portability` suite: export with no keys and void approvals, restore in the second account, the hosted and bring-your-own-key modes passing the same day.
3. The three modes and `RUN-IT.md`; the classmate's reproduction.
4. The drills, each with a short incident note: what broke, how you knew, what you changed, what you checked after.
5. `RELEASE-REVIEW.md`, then `DOES-IT-PAY.md`, [the final report](../../docs/does-it-pay.md): answer its eight questions from your records, double the model prices and rerun the margin, work out break-even, and end with the verdict the numbers support. "It doesn't pay yet", with evidence, passes. Record your defence.

#### Evidence to commit

`RUN-IT.md`, the export and restore, the reproduction record, the drill notes, `PILOT.md` (committed before `RELEASE-REVIEW.md`), `RELEASE-REVIEW.md`, `DOES-IT-PAY.md`, the `portability` suite and report, the defence video link, and `PROMPTS.md`.

### 🧠 AI-free challenge (20 minutes)

With every AI app closed, read a pilot's preregistered rules and its results, and decide: launch, extend or stop, with the line in the rules that decides it. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### 🎙️ Defence rehearsal

In pairs, take turns with defence 4 in your own words ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)): show the worker doing the milestone's job, walk one event or action end to end through the record, explain one rail and the test that proves it, and one design call you made and what would change it. Your partner asks one question a grader would. You record the real defence at home, in one take.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 19: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 19 (what would make you stop) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Your AI-free challenge line is in `NOTES.md`
- [ ] You rehearsed your defence, and your partner asked you a grader's question
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 17

Plan about 12 to 18 hours, plus the four mocks (about 8 hours of timed sittings). Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 19: work items 3 to 5, then tag `step-19-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README. Record defence 4 in one take ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)) and put its link in `NOTES.md`.

**2. Practice questions,** on their own page: [step 19](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-19.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 17.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 19.
```

**3. The four mocks** (step 19's readiness gate): the Domain 9 Mock A (20 questions, 35 minutes) and, at least two days later, Mock B; then Full Mock A (125 questions, 210 minutes) and, at least two days later, Full Mock B, against the gate in [step 19](../../step-19-run-it-anywhere-then-decide/README.md#the-readiness-gate-and-booking). Sit each one timed, in one sitting: in a new session with the practice-questions skill, which shows one question at a time, records your answer and gives no verdict and no help until you finish, then marks the sitting and goes through what you missed; or with every AI app closed, on its own page ([Mock A](https://panaversity.github.io/learn-ambient-ai-workers/practice/mock-a.html), [Mock B](https://panaversity.github.io/learn-ambient-ai-workers/practice/mock-b.html), [Full Mock A](https://panaversity.github.io/learn-ambient-ai-workers/practice/full-a.html), [Full Mock B](https://panaversity.github.io/learn-ambient-ai-workers/practice/full-b.html)), which keeps the time and shows no answer before the end, or on paper. Never paste a mock question into a chat yourself.

```text
Mock A
```

```text
Full Mock A
```

**4. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**5. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 19 before I commit.
```

**6. Submit milestone 4,** last, once everything above is committed, tagged and pushed: update the form with your fork's URL, `19` as the last step you completed, and defence 4's video link ([SUBMITTING, section 8](../../SUBMITTING.md#8-submit-your-work)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

---

← [Class 16](class-16.md) · [All classes](README.md)
