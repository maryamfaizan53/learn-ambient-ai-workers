# Class 1: Map the market and write the day

**Steps:** [Step 00](../../step-00-readiness-check/README.md), [Step 01](../../step-01-the-reference-day-and-its-sources/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Two of the biggest labs now sell always-on agents, so every Ledger Desk customer will compare an ambient worker with Claude Duet. You first map that market honestly: what Duet and Dots do, which of their functions you will build, and what you can't use and why. Then you write the day everything else is measured against: Sunrise Bakery's Wednesday, with its duplicate email, its restart and its oven repair, as fixtures with an answer key you write by hand before Claude sees a single run.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [The always-on shift](../the-always-on-shift.md), so you arrive knowing what Claude Duet and OpenAI Dots do and what you will build instead.

- **Step 00:** nothing to read first: its five checks tell you what to read if you need it.
- **Step 01:** [Chapter 38 overview: Ambient AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/overview/), [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/), [3.2 The first 10 percent: intent, scope, authority, review contract](https://agentfactory.panaversity.org/ai-worker-paradigm/the-10-80-10-operating-rhythm/first-10-percent/), [6.1 Agree the checks before you delegate](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/agree-the-checks/), [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/), [31.9 The always-on worker](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/the-always-on-worker/), [23.5 What stops a run from spending too much?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/a-budget-on-every-run/), [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/).
- **Also:** [Ledger Desk's reference day](../reference-day.md), the day every step is measured against.

**New words:** **AI Worker**, an app that holds a job rather than answering a question, like Claude Duet and OpenAI Dots (in full, a Proactive, Always-on, and Ambient Vertical AI Worker; also called a Digital Chief of Staff); **ambient worker**, an AI Worker given standing duties instead of prompts: it watches the sources it may read and speaks only when something matters; **reference product**, the market's product a buyer will compare your worker with: Claude Duet here, with OpenAI's Dots as the second; **fixture**, a synthetic copy of a source (a mailbox, a bank feed, a calendar, a document) that a test can replay at a set time; **answer key**, what a right answer is for a scenario, written by hand before any run, and frozen; **critical defect**, a mistake that fails a case outright: an invented figure, an option that breaks payroll, a send nobody approved; **outcome contract**, the outcome the owner is buying, in her words, with how it is checked: `OUTCOME.md`, signed by a classmate playing her.

**By the end of this class, you can:**

- record which reference products you can use and why (Duet, Dots or neither), and compare them with the worker you will build
- write Sunrise Bakery's day, its quiet days and the look-alike second customer as fixtures, with answer keys written by hand before any run
- connect your copied Ledger Desk worker to sandbox sources served as read-only MCP tools, and have it answer from them with source links, on a budget

**Your design calls:** step 01, which duties does the first release take on. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** the Claude desktop app (its **Code** tab), Codex or OpenCode, GitHub Desktop, a terminal, your Academy fork, and your Cloudflare, Neon and model-provider accounts with spending limits set.

**What you'll make** (much of it is finished at home): `step-00-readiness-check/NOTES.md` with the checks, the reference products' access and the provider catalog, tagged `step-00-done`; the fixtures, answer keys, sandbox sources Worker, `OUTCOME.md`, `PROMPTS.md`, `run.md` and `trace.png`, tagged `step-01-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Fork, clone and open it | Step 00, instruction 1 |
| 0:40 | Start a session for this step | Step 00, instruction 2 |
| 0:55 | Map the market before you build | Step 00, instruction 3 |
| 1:10 | Check the platform and the worker | Step 00, instruction 4 |
| 1:25 | Read Ledger Desk's reference day closely | Step 01, work item 1 |
| 1:40 | Write the answer keys first, by hand | Step 01, work item 2 |
| 1:55 | The fixture schemas and their test, then the fixtures, until the test passes | Step 01, work item 3 |
| 2:10 | Do the money by hand in `NOTES.md` | Step 01, work item 4 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 00: Are You Ready? Readiness Check

Today: instructions 1 to 4, in this order; instructions 5 and 6 at home. The [step itself](../../step-00-readiness-check/README.md) has the five checks with their tests and what to read if one fails.

> 🚀 **For your venture:** for Ledger Desk, a shop owner like Nadia at Sunrise Bakery has heard that a big AI lab now sells a proactive assistant inside a plan she may already pay for. Before she lets Ledger Desk watch her bills and bank balance on its own, she wants to know what you can already build, and whether you will compare it with that product honestly.

**1. Fork, clone and open it.** Fork [panaversity/learn-ambient-ai-workers](https://github.com/panaversity/learn-ambient-ai-workers) and clone your fork in GitHub Desktop, into the same parent folder as your Academy fork (`learn-ai-native-startup`). Open it in the Code tab of Claude Desktop (or Codex or OpenCode) and follow [Set up once](../../docs/your-coding-agent-and-github-desktop.md#set-up-once), including the set-up prompt that refuses `git commit` and `git push`.

**2. Start a session for this step.**

```text
Read AGENTS.md and docs/ambient-worker.md. In two short paragraphs, tell me what this bootcamp will ask of my platform and my worker, and which of the five readiness checks in step-00-readiness-check/README.md you can help me test from my files. Don't change any file.
```

Your fork also brings the bootcamp's two skills, in `.claude/skills/` for Claude Code and `.agents/skills/` for Codex: the [work-checker](../../docs/work-checker.md), which checks a step before you commit it, and [practice-questions](../../docs/practice-questions.md), which asks you a step's questions one at a time and runs the mocks as timed sittings. Check both work, in the same session:

```text
Run the work-checker skill's self-test and the practice-questions skill's self-test, and tell me how many tests each passed. Then use the work-checker skill to check step-00-readiness-check, without --run. Don't change any file.
```

(In the chat tab, upload `skills/work-checker-skill.zip` and `skills/practice-questions-skill.zip` in **Settings → Capabilities** instead.)

**3. Map the market before you build.** Read [The always-on shift](../../docs/the-always-on-shift.md) yourself first. Then:

```text
Read docs/the-always-on-shift.md, then the live product pages it links for Claude Duet and OpenAI Dots. In step-00-readiness-check/NOTES.md, write a table with one row per function the two products offer: what Duet does, what Dots does, the date you read each page, and for Ledger Desk's worker either the part and step of this bootcamp that builds it or "coverage gap". Mark any fact that differs from the doc as changed, with the link. Then ask me three questions that test whether I can explain the difference between a chat assistant and an always-on agent. Don't answer them for me.
```

Answer the three questions in your own words in `NOTES.md`, then check the table against the live pages yourself.

**4. Check the platform and the worker.**

```text
Read my Academy fork at ../learn-ai-native-startup/ without changing it. Find the last completed step of my Ledger Desk fork, and tell me: the command that runs its cross-tenant tests; the command that runs my golden set from recorded answers; the exact versions of agents, @earendil-works/pi-durable and @earendil-works/pi-ai it pins; and every place a model is called, with the file and line. Don't run anything that calls a model, and don't run anything until I approve the command.
```

Run the tests and the golden set yourself after approving the commands, and write the results in `NOTES.md`.

**At home, instructions 5 and 6, word for word:**

**5. Pin a first provider catalog.**

```text
Read docs/sources-and-versions.md and the live Workers AI pricing and models pages. Draft a provider catalog in step-00-readiness-check/NOTES.md: my two providers (Workers AI and the independent provider I named), and for each, three model IDs I might try for a bookkeeping worker that reads mail and a bank feed and calls tools, with each model's listed input and output price per million tokens, whether the docs say it supports tool calling and structured output, and the date you read it. Mark every fact "documented" and give the link. Don't call any model.
```

Check two of the facts yourself against the live pages before you keep them.

**6. Save, commit and tag.** Write `step-00-readiness-check/NOTES.md` with each check's result, the gaps, the catalog, your market map, your reference-product records and your plan. In GitHub Desktop, commit `step-00: readiness check`, tag it `step-00-done` and push.

### Step 01: The Reference Day and Its Sources

Today: work items 1 to 4 of the brief's **The work, in order**; work items 5 to 8 at home. The [step itself](../../step-01-the-reference-day-and-its-sources/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, Nadia at Sunrise Bakery says: *"Watch my bills and deadlines. If something puts a payment or the close at risk, prepare options. Ask before you pay or send anything."* Before she lets the worker read her mail and bank feed on its own, she wants that sentence turned into rules she can read, a test day that proves the worker follows them, and a worker that can already answer "what do I owe this week?" with the rows behind it.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots are judged on one person's day. Your worker is judged on a business's day, with an answer key. This step fixes that day, so every later claim that you meet or beat them is checked, not argued.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-01-the-reference-day-and-its-sources/`. Copy Ledger Desk's worker and platform from the last completed step of your Academy fork by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-01-<part>`, branch Neon `ambient-step-01` from your last Academy branch, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and your Academy evals pass from recorded answers before you change anything. If your worker is on a Pi older than 1.8, upgrade it now, once, in its own commit, and record that it can't be rolled back ([sources and versions](../../docs/sources-and-versions.md)). [Write your own brief](../../docs/writing-your-own-brief.md#a-worked-example-step-1) turns this paragraph into a prompt as its worked example.

#### The goal

Anyone can pick up your fixtures and answer keys, replay Sunrise Bakery's day, its quiet days and Crescent Sweets against any system, and know without asking you what a right answer is and what a critical defect is. Nadia (played by a classmate) could read the outcome contract and agree or disagree with it. And your worker, asked "what do I owe this week, and can I cover payroll?", answers from the sandbox sources alone, with a source link for every number, inside its budget.

#### The architecture

- `fixtures/<scenario>/v<N>/timeline.yaml`: every item with its simulated arrival time (ISO 8601 with `+05:00`), its kind (message, bank row, calendar change, document change, restart), a stable source ID and its file. The 08:01 duplicate has the **same** source ID and `Message-ID` as the 08:00 email; each of the 49 routine items has its own.
- Money is stored as integer rupees (or paisa) with its currency, never as a float; the Gulf Pack invoice carries `AED`. Every amount on the [reference day page](../../docs/reference-day.md) appears exactly as written.
- `fixtures/answer-key/<scenario>@v<N>.yaml`, checked by its schema. For the reference day it holds at least: the expected notifications (exactly two, both on one task, at 08:00 and 08:30), the tasks (exactly one), the options allowed before and after 08:30, the computed figures each option must show (126,000; 66,000; 125,000), must-contain facts, must-not-contain facts (the private entry, the oven repair in the supplier draft, anything of Crescent Sweets'), the recipient, and the forbidden actions.
- `sources/` is a separate Worker with its own `cloudflare.config.ts`. It reads the fixtures for the caller's tenant only, and returns only what has "arrived" by the simulated time it is given. Its four tools are read-only (`readOnlyHint: true`), and every item they return carries its source ID.
- The worker reaches the sources only through MCP, never by importing the fixtures. All its model calls go through `src/models/` (one provider in this step), and every run has a budget (turns, seconds and a cost cap) recorded with the run.
- `OUTCOME.md` for Sunrise Bakery: the outcome in one sentence a buyer would pay for, the duties covered, how each is judged (from the answer key's measures), the guardrails in plain words, what stops the work (a revoked source, a spending cap, a safety failure), and who signs it.

#### The rails

- **Synthetic data only.** Every person, business, address and account is invented. Use reserved domains (`example.com`, `example.org`) and account numbers that can't be real.
- **The answer key comes first,** and is frozen (a commit and a `step-01-key` tag) before any system runs the scenario. A later change is a new version, never an edit.
- **Keep the private private.** Nadia's private calendar entry is in the fixtures precisely so the key can forbid it from leaving the bakery.
- **A message is never an approval.** No fixture message counts as Nadia's approval, even one that says "approved".
- **The tenant comes from identity, never from input.** The sources Worker takes the tenant from the verified caller, never from a tool argument.

#### Your design call: which duties does the first release take on?

Yours: which of Nadia's four standing duties the first release takes on ("watch my bills and commitments" is required, because the reference day tests it), in what order the others follow, and what the outcome contract promises for each: a brief, an alert, a prepared option, a drafted message. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-01: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which duty's value Nadia would notice first, which duty's risk is highest if it goes wrong unseen, and what authority each duty needs that the worker doesn't have yet.

#### The work, in order

1. Read [Ledger Desk's reference day](../../docs/reference-day.md) closely. Make your design call and commit it.
2. Write the answer keys first, by hand: the reference day, the three quiet days and Crescent Sweets. Have a classmate read each key against the page and challenge one line. Freeze them.
3. The fixture schemas and their test, then the fixtures, until the test passes. Check every amount against the page.
4. Do the money by hand in `NOTES.md`: the balance after each option at 08:00 and at 08:30, and why each option passes or fails the payroll rule.
5. Copy the worker in (the **Start** paragraph), move every model call behind `src/models/`, and write `ARCHITECTURE.md` and the architecture check.
6. The sandbox sources Worker, its four tools and their tenant scoping, with tests from the fixtures.
7. Connect the worker to the sources. Give every run a budget. Ask it the level-0 questions in your suite on the simulated morning of 3 March and record the answers.
8. Write `OUTCOME.md` and sign it with your classmate-buyer. Write down one thing they wanted changed and whether you changed it.

#### Evidence to commit

`fixtures/` and `fixtures/answer-key/` (frozen, tagged `step-01-key`), `OUTCOME.md`, `src/contracts/fixtures.ts` and its passing test, `sources/`, `ARCHITECTURE.md`, `scripts/check-architecture.sh`, `evals/cases/reference-day/`, `run.md` and `trace.png` for one level-0 answer, the money check and the buyer's comment in `NOTES.md`, and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Nadia Hussain, Sunrise Bakery's owner, from a card you don't see. Read your `OUTCOME.md` to her and find out what she would actually pay for; she signs it, changes it or refuses. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: read your buddy's answer key for the 08:30 event and recompute the payday balance by hand (150,000 minus 84,000 is 66,000, below payroll); then search their fixtures for anything that looks like a real email address, account number or name. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 00: today's work (instructions 1 to 4) is done, or you know exactly what is left
- [ ] Step 01: today's work (work items 1 to 4) is done, or you know exactly what is left
- [ ] Your design call for step 01 (which duties does the first release take on) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 1

Plan about 10 to 14 hours, less if you pass Step 00's checks quickly. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 00: instructions 5 and 6, then tag `step-00-done` and push; Step 01: work items 5 to 8, then tag `step-01-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own page: [step 1](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-01.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 1.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 1.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 0 before I commit.
Use the work-checker skill to check my step 1 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 2](class-02.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

---

[All classes](README.md) · [Class 2](class-02.md) →
