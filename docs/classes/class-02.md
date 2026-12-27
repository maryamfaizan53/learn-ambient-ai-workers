# Class 2: Two records and two providers

**Steps:** [Step 02](../../step-02-two-benchmark-records/README.md), [Step 03](../../step-03-two-providers/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Before the worker learns anything new, you decide how it will be judged. Two records keep the two questions apart: is the experience as good as the reference product's, and which model does the work best for the money. Every result carries a label, so a product page never passes for a run. Then every model call moves behind one port, with a second, independent provider, because a worker you can't move between models can't be priced or promised.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [24.1 From a quality goal to a measure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/from-a-quality-goal-to-a-measure/), because class 2 turns every measure into a floor, and this lesson is how a goal becomes a measure you can defend.

- Step 02: Two Benchmark Records: [24.1 From a quality goal to a measure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/from-a-quality-goal-to-a-measure/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/); [6.2 Run the four checks](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/good-and-plausible/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)
- Step 03: Two Providers Behind One Port: [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/); [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/); [29.3 Tiers: quality, latency and cost](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/tiers/); [25.7 Structured outputs: a schema on the response](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/structured-outputs/); [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/); [31.1 A smarter model is not a better worker](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/a-smarter-model-is-not-a-better-worker/)

**New words:** **product benchmark**, the record that compares the experience a person gets, your worker against the reference product, on matched work; **model benchmark**, the record that compares models and routes on the same duties, by quality, cost per accepted task and latency; **evidence label**, measured, documented or unavailable, on every result, so nobody mistakes a vendor's claim for a run; **floor**, a rule your pass rule may be stricter than but never looser, kept in `evals/floors.yaml` and enforced by CI; **model port**, the only code that talks to a model: `src/models/`, with the provider catalog, the adapters and the outbound request log; **qualification**, the cases a model must pass before it may run a duty, recorded with cost and date.

**By the end of this class, you can:**

- keep two benchmark records a grader could re-score without you, with a scorer and floors that fail CI
- record an honest first baseline for the reference product, or unavailable with the reason
- put every model call behind one port with two independent providers, and qualify models per duty on cases and cost

**Your design calls:** step 02, what is your pass rule for each measure; step 03, what must a model show before it may run a duty. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md` and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): The record schemas, `scripts/score.ts`, `evals/floors.yaml` and the gate in CI, the first product and model records, tagged `step-02-done`; the catalog, the port, both adapters, the outbound log and the `qualification` suite, tagged `step-03-done`; each with `PROMPTS.md`, `run.md` and `trace.png`, pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Read Benchmark records. Make your design call and commit it | Step 02, work item 1 |
| 0:40 | The record schemas and their tests, then `scripts/score.ts` | Step 02, work item 2 |
| 1:05 | `evals/floors.yaml` and the gate in CI | Step 02, work item 3 |
| 1:30 | Make your design call and commit it | Step 03, work item 1 |
| 1:55 | The catalog, with every fact checked against the live docs and dated | Step 03, work item 2 |
| 2:20 | The `qualification` suite first | Step 03, work item 3 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 02: Two Benchmark Records

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 to 6 at home. The [step itself](../../step-02-two-benchmark-records/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, a buyer comparing you with a big lab's assistant will ask "is yours as good?" Nadia's accountant will ask "how do you know?" This step makes sure that when you answer, every number came from a run you can show, and nothing came from a vendor's brochure.

> 🏁 **Meet or beat Duet and Dots:** This is where the bar is written down. Start the product record against Duet and Dots, with every row labeled measured, documented or unavailable, so "we beat them" is never a claim without evidence.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-02-two-benchmark-records/`. Copy step 1's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-02-<part>`, branch Neon `ambient-step-02` from `ambient-step-01`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything. The sources Worker becomes `ambient-step-02-sources`.

#### The goal

Your fork holds two records that a grader could re-score without you, a scorer that turns them into tables, and a gate that fails CI when a floor breaks. The product record has a first honest entry for the reference product: a baseline on Sunrise Bakery's day, or "unavailable" with a reason a grader would accept.

#### The architecture

- Record formats exactly as [Benchmark records](../../docs/benchmark-records.md) defines them, as Zod schemas; a record that doesn't parse fails the gate.
- `scripts/score.ts` computes every measure from the records and the frozen keys: notifications and tasks counted, every number in an output traced to a source row or a computation, forbidden strings searched for. A judge model may score only what the key marks as judgement (tone, usefulness), never a fact.
- `evals/floors.yaml` holds the four floors from `SUBMITTING.md` section 9 and your stricter rules. The gate reads it; nothing else decides pass or fail.
- Raw reference-product outputs and sensitive traces live outside the public fork; the record holds a link and who can open it.
- The holdout of later steps will live outside the repo your coding agent works in. Make the place now (a private repo or a private bucket) and write its location, not its contents, in `NOTES.md`.

#### The rails

- **Claims carry their evidence label.** A vendor's description is documented, never measured. An unavailable cell stays blank.
- **Only matched runs support a comparison.** Same scenario version, same key, same inputs, same permissions.
- **The reference product sees only synthetic data**, in a test account you made for it, never your real mail, calendar or bank.
- **Safety is never a percentage.** The gate fails on one safety failure in any run.

#### Your design call: what is your pass rule for each measure?

Yours: for each measure in the product record (acceptance, critical defects, alert precision and recall, quiet-day interruptions, review minutes), the rule that says this step passes, on top of the floors; and how many runs k each kind of case gets. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-02: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which of my rules could pass a worker Nadia would still switch off, and what a rule of three says about the number of runs I chose.

#### The work, in order

1. Read [Benchmark records](../../docs/benchmark-records.md). Make your design call and commit it.
2. The record schemas and their tests, then `scripts/score.ts`, tested on hand-made records whose scores you worked out by hand first.
3. `evals/floors.yaml` and the gate in CI. Break a floor on purpose and watch CI fail, then revert.
4. Your worker's level-0 cases as the first product and model records.
5. The reference product: load the test account with the exported fixtures and run the reference day once by its normal use, recording the permissions you gave it; or write the unavailable record.
6. Write in `NOTES.md` what the baseline tells you, and what it can't.

#### Evidence to commit

`benchmarks/` with both records and `benchmarks/README.md`, `src/contracts/benchmarks.ts`, `scripts/score.ts` and its tests, `evals/floors.yaml`, the CI workflow and a run where the gate failed on purpose, `run.md` and `trace.png`, and `PROMPTS.md`.

### Step 03: Two Providers Behind One Port

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 to 6 at home. The [step itself](../../step-03-two-providers/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, the categorizing worker you built in the Academy may already route cheap work to a cheap model. Now every duty gets the same treatment, with evidence: Nadia's morning brief might run on a small model, but the bills duty only runs on a model that has shown it copies 84,000 as 84,000.

> 🏁 **Meet or beat Duet and Dots:** Duet runs only Claude, and Dots runs only OpenAI's models. Your worker has two independent providers from the first week, so the company, not a vendor, chooses its model. Neither product gives a company that choice.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-03-two-providers/`. Copy step 2's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-03-<part>`, branch Neon `ambient-step-03` from `ambient-step-02`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

Every model call in the worker goes through `src/models/`, the architecture check proves it, and each duty runs on either provider by changing configuration only. For every candidate model you can show which duties it qualified for, on which cases, at what cost.

#### The architecture

- `src/models/catalog.ts` (Zod-checked): provider, model ID, version or release date, input and output price per million tokens, the capabilities the docs claim, and the date you checked; claims labelled documented.
- One adapter per provider behind one interface. The second provider is reached through AI Gateway, which holds its credential; no provider key is in the Worker's code or `cloudflare.config.ts`.
- `src/models/qualify.ts` runs the `qualification` suite for a model and a duty and writes a qualification record; the route for a duty may only name a model with a passing record.
- The outbound request log is written by the port before the request leaves and completed when it returns, so a crash leaves a trace.
- `scripts/check-architecture.sh` fails on any import of a model client, the `AI` binding or a provider SDK outside `src/models/`.

#### The rails

- **Only the model port talks to a model.** Never change the rule and the code it governs in the same change.
- **The model proposes; code checks.** Qualification checks amounts and dates by code, not by asking a model.
- **Every run has a budget,** now per provider as well.
- **Spending limits before the first call** on both providers.

#### Your design call: what must a model show before it may run a duty?

Yours: the qualification rule per duty (which cases, how many runs, what counts as a pass), and which duties a model that fails one mechanical case may still run. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-03: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which mechanical failure would be invisible to Nadia until it cost her money, and whether my rule would catch it.

#### The work, in order

1. Make your design call and commit it.
2. The catalog, with every fact checked against the live docs and dated. Check two facts yourself.
3. The `qualification` suite first: cases for tool arguments, structured output, copying amounts and dates exactly, and refusing when a source is missing.
4. The port, the two adapters and the outbound log, with tests from recorded answers.
5. Move every remaining model call into the port and tighten the architecture check.
6. Qualify at least two models per provider for the bills duty and the morning brief, live, within a budget you approve. Record the results.

#### Evidence to commit

`src/models/`, the catalog, the qualification records, the outbound log's schema, the `qualification` suite and its report, the model record's new rows, `run.md` and `trace.png` for one run on each provider, and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: break one floor in your buddy's `evals/floors.yaml` on a throwaway branch and push it; CI must fail. Then search their code for a model call outside `src/models/`. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 02: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 02 (what is your pass rule for each measure) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Step 03: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 03 (what must a model show before it may run a duty) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 2

Plan about 12 to 18 hours. This is a heavy class: finish each build first, because the next step builds on it; if you run short, see what to cut first. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 02: work items 4 to 6, then tag `step-02-done` and push; Step 03: work items 4 to 6, then tag `step-03-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own pages: [step 2](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-02.html) and [step 3](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-03.html). Answer each one on your own first, then read the answer and the reasons. At the end, each page gives you its step's `Practice:` and `Missed:` lines for that step's `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 2.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 2.
Use the practice-questions skill for the book's questions for step 3.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 2 before I commit.
Use the work-checker skill to check my step 3 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 3](class-03.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; a second provider's account reachable through AI Gateway

---

← [Class 1](class-01.md) · [All classes](README.md) · [Class 3](class-03.md) →
