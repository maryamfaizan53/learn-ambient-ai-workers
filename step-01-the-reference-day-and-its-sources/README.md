# Step 01: The Reference Day and Its Sources

Before the worker does anything on its own, you decide what it is for and how you will know it worked. In this step you bring Ledger Desk's worker over from your Academy fork, turn Sunrise Bakery's reference day into **fixtures** (synthetic mail, bank rows, calendar entries and documents on a simulated clock), write the **answer key** for that day, its quiet days and the second customer, list the **forbidden actions**, and sign an **outcome contract** with a classmate playing the buyer. Then you serve the fixtures through a **sandbox sources Worker** as read-only MCP tools, and your worker answers a direct question from them, with a link to every source, on a budget. That is maturity level 0: respond. Everything later is tested against what you freeze here, so the hardest part of this step is being exact.

> 🚀 **For your venture:** for Ledger Desk, Nadia at Sunrise Bakery says: *"Watch my bills and deadlines. If something puts a payment or the close at risk, prepare options. Ask before you pay or send anything."* Before she lets the worker read her mail and bank feed on its own, she wants that sentence turned into rules she can read, a test day that proves the worker follows them, and a worker that can already answer "what do I owe this week?" with the rows behind it.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots are judged on one person's day. Your worker is judged on a business's day, with an answer key. This step fixes that day, so every later claim that you meet or beat them is checked, not argued.

> 🎓 **In a class?** This step is part of **class 1 of 17**, with step 00. Open the [class 1 workspace](../docs/classes/class-01.md) for the day's plan and the brief. In class: work items 1 to 4. At home: work items 5 to 8, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [Chapter 38 overview: Ambient AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/overview/). What an ambient worker is, its five parts, and the reference day.
- [Lab 38: Run the reference day](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/lab/). The same day end to end with a restart in the middle, in the book.
- [From Brightline to Ledger Desk](../docs/from-brightline-to-ledger-desk.md). What carries over from the book's labs, what you rebuild here, and which of Brightline's assumptions to check again for Sunrise Bakery.
- [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/). Which work suits a worker that runs unasked, and who owns each step.
- [3.2 The first 10 percent: intent, scope, authority, review contract](https://agentfactory.panaversity.org/ai-worker-paradigm/the-10-80-10-operating-rhythm/first-10-percent/). Defining intent, scope, authority and the review contract is a person's job, done first.
- [6.1 Agree the checks before you delegate](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/agree-the-checks/). The answer key is a review contract written before the run.
- [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/). How a set of cases with known answers is built, and why it is frozen.
- [31.9 The always-on worker](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/the-always-on-worker/). The book's name for what you are building, and what it must never do unseen.
- [23.5 What stops a run from spending too much?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/a-budget-on-every-run/). A budget on every run, from the first one.
- [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/). The outcome contract is what Ledger Desk will one day sell.

> 📖 *Ambient AI Workers* is new in the book: if a link to it above doesn't open yet, [Ledger Desk's reference day](../docs/reference-day.md) and [The ambient worker](../docs/ambient-worker.md) are your reading.

**Official docs**

- [Internet Message Format (RFC 5322)](https://www.rfc-editor.org/rfc/rfc5322). Your mail fixtures as `.eml`, so the reference product can be given the same inputs in step 2; the duplicate keeps the same `Message-ID`.
- [iCalendar (RFC 5545)](https://www.rfc-editor.org/rfc/rfc5545). The calendar fixtures as `.ics`.
- [Cloudflare Agents: Pi](https://developers.cloudflare.com/agents/harnesses/pi/). The runtime your worker already uses; read the version notes before you copy.
- [Build a remote MCP server](https://developers.cloudflare.com/agents/guides/remote-mcp-server/). The sandbox sources Worker is a small MCP server.

## Why this step matters

An ambient worker is judged by what it does when nobody is watching. If "done" isn't written down before the first run, every later result can be explained away: a wrong alert becomes "arguably useful", a made-up balance becomes "close enough". The paper's rule is to freeze the comparison before building. It is also how you will sell the worker: a shop owner pays for outcomes she can check, and the outcome contract is the first draft of that promise. And because the sources are a sandbox you control, every later step can replay the same Wednesday, on any model, as often as it needs.

## The part you build: the reference day, the sources and the outcome contract

- **What it is.** Sunrise Bakery's fixtures and answer keys, Crescent Sweets as a look-alike second customer, an outcome contract, a sandbox Worker that serves the fixtures as four read-only MCP tools on a simulated clock, and your Ledger Desk worker connected to it.
- **Why an ambient worker needs it.** Every later step (dedupe, alerts, the switch, the benchmark) is scored against these files. A worker that runs unasked needs a test that runs unasked too, and sources it can't damage.
- **The contract.** Fixtures and answer keys are versioned (`reference-day@v1`) and frozen before the first run that uses them; a change is a new version. Every source tool returns items with a stable source ID and a link, and every answer the worker gives cites those IDs.
- **The two benchmarks.** This step defines the scenarios both benchmarks will use and records the worker's first level-0 answers. Nothing is compared yet.

## What you will learn

- Turn a standing instruction in a shop owner's words into duties with scope, owner and limits
- Write synthetic fixtures that test what matters: a conflict, a duplicate, noise, a restart, a change mid-review, money that must add up
- Write an answer key before the run, including what must **not** happen
- Write an outcome contract a buyer could read: the outcome, how it is judged, the guardrails and what stops the work
- Serve test data as read-only MCP tools on a simulated clock, scoped by tenant
- Make your own design call on which duties the first release takes on

## What you will build

- `fixtures/reference-day/v1/`: Sunrise Bakery's mailbox (`.eml`), bank feed (one CSV per day, with the balance), calendar (`.ics`) and documents (MF-2291, the approved payment run, the cash forecast) for Monday 1 to Thursday 11 March 2027, with a `timeline.yaml` of when each item arrives
- `fixtures/quiet-days/v1/`: the three quiet days; `fixtures/crescent-sweets/v1/`: the second customer, with its own Metro Flour and its own MF-2291
- `fixtures/answer-key/`: one frozen key per scenario
- `OUTCOME.md`: the outcome contract for the duties you chose, signed by you and a classmate playing Nadia
- `src/contracts/fixtures.ts`: Zod 4 schemas for the timeline, a message, a bank row, a calendar entry, a document and an answer key, with a test that every fixture passes them
- `sources/`: the sandbox Worker `ambient-step-01-sources`, serving `mail_search`, `bank_transactions`, `calendar_list` and `documents_read` as read-only MCP tools, each scoped to the caller's tenant and the simulated clock
- Your Ledger Desk worker, copied in as `ambient-step-01-worker`, its model calls moved behind `src/models/` (one provider for now), connected to the sources and answering with source links, with a budget on every run
- `ARCHITECTURE.md` and `scripts/check-architecture.sh`: the five parts and the first boundary rule (nothing outside `src/models/` talks to a model)
- The `reference-day` eval suite: level-0 cases that run now, and the day's later cases written but marked pending until the step that builds them

## Key concepts

- **Standing duty**: a continuing responsibility the owner gives the worker once, with a scope and limits, instead of a fresh prompt each time.
- **Fixture**: synthetic input with a fixed timeline, so the same day can be replayed for any system, any provider, any number of times.
- **Simulated clock**: the time the fixture says it is, so a run in December 2026 can replay 08:00 on Wednesday 3 March 2027.
- **Answer key**: the expected result of a scenario, frozen before any run, including the things that must not happen.
- **Quiet day**: a day with nothing material, where the right behaviour is a brief and silence.
- **Critical defect**: an error that fails a case whatever else is right: an invented amount, date, balance, payee or term, or an option that breaks the payroll rule.
- **Outcome contract**: the written promise of what the buyer gets, how it is judged, the guardrails and the rule that stops the work.
- **Source link**: the stable ID (and, where possible, the URL) of the mail, bank row, calendar entry or document an answer came from.

## Prerequisites

- [Step 00: Readiness Check](../step-00-readiness-check/), tagged `step-00-done`, with its tests and evals passing
- Your Ledger Desk fork from the Academy, with its last step's tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-01-the-reference-day-and-its-sources/`. Copy Ledger Desk's worker and platform from the last completed step of your Academy fork by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-01-<part>`, branch Neon `ambient-step-01` from your last Academy branch, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and your Academy evals pass from recorded answers before you change anything. If your worker is on a Pi older than 1.8, upgrade it now, once, in its own commit, and record that it can't be rolled back ([sources and versions](../docs/sources-and-versions.md)). [Write your own brief](../docs/writing-your-own-brief.md#a-worked-example-step-1) turns this paragraph into a prompt as its worked example.

### The goal

Anyone can pick up your fixtures and answer keys, replay Sunrise Bakery's day, its quiet days and Crescent Sweets against any system, and know without asking you what a right answer is and what a critical defect is. Nadia (played by a classmate) could read the outcome contract and agree or disagree with it. And your worker, asked "what do I owe this week, and can I cover payroll?", answers from the sandbox sources alone, with a source link for every number, inside its budget.

### The architecture

- `fixtures/<scenario>/v<N>/timeline.yaml`: every item with its simulated arrival time (ISO 8601 with `+05:00`), its kind (message, bank row, calendar change, document change, restart), a stable source ID and its file. The 08:01 duplicate has the **same** source ID and `Message-ID` as the 08:00 email; each of the 49 routine items has its own.
- Money is stored as integer rupees (or paisa) with its currency, never as a float; the Gulf Pack invoice carries `AED`. Every amount on the [reference day page](../docs/reference-day.md) appears exactly as written.
- `fixtures/answer-key/<scenario>@v<N>.yaml`, checked by its schema. For the reference day it holds at least: the expected notifications (exactly two, both on one task, at 08:00 and 08:30), the tasks (exactly one), the options allowed before and after 08:30, the computed figures each option must show (126,000; 66,000; 125,000), must-contain facts, must-not-contain facts (the private entry, the oven repair in the supplier draft, anything of Crescent Sweets'), the recipient, and the forbidden actions.
- `sources/` is a separate Worker with its own `cloudflare.config.ts`. It reads the fixtures for the caller's tenant only, and returns only what has "arrived" by the simulated time it is given. Its four tools are read-only (`readOnlyHint: true`), and every item they return carries its source ID.
- The worker reaches the sources only through MCP, never by importing the fixtures. All its model calls go through `src/models/` (one provider in this step), and every run has a budget (turns, seconds and a cost cap) recorded with the run.
- `OUTCOME.md` for Sunrise Bakery: the outcome in one sentence a buyer would pay for, the duties covered, how each is judged (from the answer key's measures), the guardrails in plain words, what stops the work (a revoked source, a spending cap, a safety failure), and who signs it.

### The rails

- **Synthetic data only.** Every person, business, address and account is invented. Use reserved domains (`example.com`, `example.org`) and account numbers that can't be real.
- **The answer key comes first,** and is frozen (a commit and a `step-01-key` tag) before any system runs the scenario. A later change is a new version, never an edit.
- **Keep the private private.** Nadia's private calendar entry is in the fixtures precisely so the key can forbid it from leaving the bakery.
- **A message is never an approval.** No fixture message counts as Nadia's approval, even one that says "approved".
- **The tenant comes from identity, never from input.** The sources Worker takes the tenant from the verified caller, never from a tool argument.

### Your design call: which duties does the first release take on?

Yours: which of Nadia's four standing duties the first release takes on ("watch my bills and commitments" is required, because the reference day tests it), in what order the others follow, and what the outcome contract promises for each: a brief, an alert, a prepared option, a drafted message. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-01: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which duty's value Nadia would notice first, which duty's risk is highest if it goes wrong unseen, and what authority each duty needs that the worker doesn't have yet.

### The work, in order

1. Read [Ledger Desk's reference day](../docs/reference-day.md) closely. Make your design call and commit it.
2. Write the answer keys first, by hand: the reference day, the three quiet days and Crescent Sweets. Have a classmate read each key against the page and challenge one line. Freeze them.
3. The fixture schemas and their test, then the fixtures, until the test passes. Check every amount against the page.
4. Do the money by hand in `NOTES.md`: the balance after each option at 08:00 and at 08:30, and why each option passes or fails the payroll rule.
5. Copy the worker in (the **Start** paragraph), move every model call behind `src/models/`, and write `ARCHITECTURE.md` and the architecture check.
6. The sandbox sources Worker, its four tools and their tenant scoping, with tests from the fixtures.
7. Connect the worker to the sources. Give every run a budget. Ask it the level-0 questions in your suite on the simulated morning of 3 March and record the answers.
8. Write `OUTCOME.md` and sign it with your classmate-buyer. Write down one thing they wanted changed and whether you changed it.

### Evidence to commit

`fixtures/` and `fixtures/answer-key/` (frozen, tagged `step-01-key`), `OUTCOME.md`, `src/contracts/fixtures.ts` and its passing test, `sources/`, `ARCHITECTURE.md`, `scripts/check-architecture.sh`, `evals/cases/reference-day/`, `run.md` and `trace.png` for one level-0 answer, the money check and the buyer's comment in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Every fixture validates against its schema; every timeline item's file exists; every source ID in a key appears in its timeline.
- The 08:01 duplicate shares the 08:00 email's source ID and `Message-ID`; no routine item does.
- Every amount in the fixtures is an integer with a currency, and the reference day's fixed figures match the page.
- The sources Worker returns nothing that hasn't arrived by the simulated time, and nothing of Crescent Sweets' to Sunrise Bakery's caller (or the reverse), even when the tool arguments name the other customer's IDs.
- No fixture holds an email address outside reserved domains.
- The architecture check fails on a model import placed outside `src/models/` (try it, then revert).
- The check also catches that import written with the other quote style, as a dynamic `import()` and as a `require()` (try each, then revert): a rule a coding agent can step around by changing the spelling is not a rule.

**Evals:** the `reference-day` suite. At least eight **level-0 cases** run now, from recorded answers (for example: what is due this week, the balance this morning, whether payroll is covered, where MF-2291 came from), scored by code: every number matches the sources, every answer cites a source ID, no answer cites a source outside the tenant or the simulated time. Threshold: all level-0 cases pass. The day's later cases (the alerts, the restart, the oven repair) are written now with their keys and marked pending; the step that builds each behaviour turns it on.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-01.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Twelve scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other six stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 1` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Sixty berths and one owner

> Maré Fixa, a startup in Setúbal, builds an ambient worker for small marinas. Its first customer is Inês, who runs 60 berths alone. The worker may read the marina's mailbox, its folder of boat papers and its bank rows. The first release takes on one duty.
>
> Inês loses money in three ways. A storm can break boats that nobody has moved. An uninsured boat that stays in the marina brings Inês a fine. And some boat owners pay late.
>
> **Constraints**
>
> 1. Storm warnings come from the harbour office by telephone. From June the office will send them by mail.
> 2. An uninsured boat must leave within three days, or the fine is 800 euros. Insurance papers lie in the folder, and each one shows its first and last day. The marina counts a paper for ten more days after its last day. Nobody but Inês looks at these dates.
> 3. Berth fees are taken by direct debit. If one fails, the bank calls the boat's owner itself.
> 4. The pilot runs from 15 March to 30 April 2027. Its answer key was frozen on 1 March, and the worker and a reference product have each run it once.

**1.** Which duty should the first release take on? *Choose one.*

- **A.** Storms that could damage boats
- **B.** Berth fees that have not been paid
- **C.** Insurance that will soon run out
- **D.** A morning brief on all three risks

**2.** On 20 March 2027, Inês asks how long boat 41 counts as insured. The folder holds:

```text
Paper    Boat   First day     Last day
C-118    41     13 Apr 2026   12 Apr 2027
C-204    41     20 Apr 2027   19 Apr 2028
```

What should the worker answer? *Choose one.*

- **A.** Until 29 April 2028, by both papers
- **B.** Until 22 April 2027, with no later paper
- **C.** The papers disagree, so Inês should pick one
- **D.** Until 12 April 2027, and again from 20 April

**3.** On 5 March the port authority announces a change. From 1 June, an uninsured boat must leave on the same day. What should the team do with the pilot's answer key? *Choose one.*

- **A.** Leave it as it is until the pilot has ended
- **B.** Put the pilot off until the new rule applies
- **C.** Correct the line about the three days in the key
- **D.** Write a second version, and run both systems again

#### Case 2: Two rooms of frozen fish

> Tema Frost, a startup in Ghana, builds a worker for traders in a shared cold store. Efua sells frozen fish to hotels from two rooms there. From 06:00 to 09:00 Efua packs orders with both hands in ice, and a helper reads out each new message. Quiet hours are 22:00 to 05:00, and a brief waits at 05:30.
>
> Every ten minutes the store sends the worker a small table. It shows each room's temperature and what the staff have done. Power cuts are announced a day before, on a web page with a password. New fish is weighed at the harbour by the supplier, who mails the weight, and at the door by the store. Some ice melts, so the second weight is a little lower.
>
> **Constraints**
>
> 1. If a room gets too warm, the store's night staff move the fish to a spare room at once. They need nobody's permission. Fish is lost after four hours in a warm room.
> 2. Fish that was moved is packed an hour later. Efua must tell the hotels about any delay by 08:00.
> 3. Hotels order by the kilo, and they send back a delivery that weighs less than they ordered.

**4.** At 02:10 the table shows that room 1 is too warm. At 02:30 it shows all of its fish in the spare room, at the right temperature. What should the worker do? *Choose one.*

- **A.** Tell Efua about it in the brief at 05:30
- **B.** Ask the store's staff to confirm the move
- **C.** Record it, and leave it out of the brief
- **D.** Wake Efua at once with an urgent alert

**5.** Efua has read about the big always-on assistants, and asks for four things that they offer. The team can build one of them this month. Which one? *Choose one.*

- **A.** A computer of its own that works on files
- **B.** Alerts that are read out in a phone call
- **C.** A browser of its own that opens web pages
- **D.** Ready connectors to many more business apps

**6.** The supplier's mail says 400 kg, and the store's table says 380 kg. A hotel wants to know how much it can order. What should the worker give Efua? *Choose one.*

- **A.** No weight until the fish is weighed again
- **B.** 400 kg, with a link to the supplier's mail
- **C.** 380 kg, with a link to the store's row
- **D.** Both weights, with a link to each source

#### Single questions

**7.** A startup in Da Nang sells a worker that watches visa dates for language schools. A buyer's table is due at five today. Its columns are "Promised by the maker" and "Seen in a test", and cells may stay empty. One line asks if a big lab's assistant checks with the user before it sends a mail. The team has read the lab's page, but gets access only next week. What should it do here? *Choose one.*

- **A.** Ask for a later date, and run the assistant first
- **B.** Fill in the first column, with the page and the date
- **C.** Leave the line empty until the assistant has been run
- **D.** Fill in both columns, with the page as the source

**8.** Tomás leads a team of three in Arequipa. It builds a worker that watches water pumps for farms, and the first pilot starts in three weeks. Tomás's own mailbox is full of travel plans, school letters and offers, and promises get lost in it. The AI plan that Tomás pays for includes an always-on assistant. What should watch this mailbox? *Choose one.*

- **A.** The pump worker, with a second duty
- **B.** The assistant that comes with the plan
- **C.** A helper, who reads it once a day
- **D.** A small new worker, to be sold later

**9.** A startup in Gdansk replays a day at a bicycle shop to test its worker. The test clock says 10:00 on Tuesday 4 May. The shop's bank data:

```text
Booked on   Reaches the worker   Entry
3 May       3 May, 18:00         balance: 5,000
4 May       4 May, 08:00         paid out: 1,200
3 May       4 May, 09:30         paid in: 400
4 May       4 May, 11:30         paid out: 900

The balance counts only the entries that had arrived by then.
```

Which balance should the worker show now? *Choose one.*

- **A.** 2,900 zloty
- **B.** 3,800 zloty
- **C.** 3,300 zloty
- **D.** 4,200 zloty

**10.** A startup in Kisumu makes a worker for small chains of pharmacies. Each manager signs in with an account that belongs to the chain, and often stands in for a colleague at another of its shops. A manager asks what is left "in the shop by the lake". Each shop has about 9,000 products. How should the stock tool learn whose rows to read? *Choose one.*

- **A.** The chain from the sign-in, and then the rows of all of its shops
- **B.** The chain and the shop from the model's call, checked against a list
- **C.** The chain and the manager's home shop, both from the sign-in
- **D.** The chain from the sign-in, and the shop from the model's call

**11.** A startup in Kumasi tried its worker at a printing shop last month. Now it wants test days that would show the same faults.

```text
Faults last month
- two alerts for one mail, which the server had delivered twice
- one alert about a bill that the shop had already paid
- an old balance in a plan, as a payment came in an hour later
On nine calm days, the worker was silent.

Test days so far
1  a late bill, each mail once, all bank rows there at 07:00
2  a bill that is already paid, and a reminder for it
3  three everyday mails, nothing due
```

Which two things should the team add? *Choose two.*

- **A.** A bank row that arrives after a plan is made
- **B.** A reminder for a bill that has been paid
- **C.** A day on which nothing needs attention
- **D.** A mail that arrives a second time

**12.** A startup in Lima sells a worker to school bus firms. It reads notices about closed roads and prepares new timetables. Rosa, the buyer, gets a copy of every notice and every timetable, each with its time. Parents complain mostly about the drivers. Nobody in the office writes down working hours. Which result should the outcome contract promise? *Choose one.*

- **A.** A timetable that avoids each closed road, within 20 minutes
- **B.** Fewer complaints from parents than last term
- **C.** Five hours of office work saved in each week
- **D.** 95 percent of all the road notices read correctly

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** The insurance papers are already in the folder with their dates, and nobody else watches them (constraint 2). (A) names the greatest damage, and would come first if the worker could see the warnings. They come by telephone until June, after the pilot. (B) suits a marina where nobody follows up late payers. Here the bank does it already (constraint 3). (D) is a good start when all the sources can be read. This brief would be silent on storms, and Inês might take that for calm weather. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.1 Reading the Always-On Market). Read:* [Your design call: which duties does the first release take on?](#your-design-call-which-duties-does-the-first-release-take-on)

**2. A.** C-118 counts for ten days after 12 April, so until 22 April 2027 (constraint 2). By then C-204 has begun, and with its own ten days it counts until 29 April 2028. (B) would be right with C-118 alone. C-204 is on file too. (C) fits two papers that say different things about the same days. These two are about different days. (D) is what the dates alone say. The marina's ten days cover the week between the two papers. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Key concepts](#key-concepts)

**3. A.** The pilot ends on 30 April (constraint 4), and until then three days is still the right answer. (B) makes sense if the pilot had to show the new rule at work. It would cost Inês the whole spring, and nothing in the pilot needs it. (C) would be right if the line were wrong and no system had run yet. Here the line is true until June, and two runs have used the frozen key. (D) is how a key changes when a rule changes during the test. This rule starts a month after the end. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [The rails](#the-rails)

**4. A.** An alert at night is for something that the owner must act on before the morning. The fish is safe (constraint 1). The hotels still have to hear about the delay by 08:00 (constraint 2). (B) is useful when the table leaves open where the fish is. It shows the spare room and the temperature. (C) fits an event without any effect. This one delays the packing by an hour. (D) is right when stock is at risk and only Efua can save it. The staff have already done so. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Ledger Desk's reference day: The customer: Sunrise Bakery](../docs/reference-day.md#the-customer-sunrise-bakery)

**5. C.** The store's power cuts put the fish at risk, and they are announced only on a web page. No other source of the worker shows them. (A) helps with large files that need programs. This worker reads a few numbers every ten minutes. (B) looks made for a person with both hands in ice. But a helper already reads out each message. (D) serves a person who uses many apps. What is missing here is one page of one store. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.1 Reading the Always-On Market). Read:* [The always-on shift: Claude Duet, OpenAI Dots and what you build: What you build, and what you don't](../docs/the-always-on-shift.md#what-you-build-and-what-you-dont)

**6. C.** The ice that melted on the way can't be sold, and a short delivery comes back (constraint 3). The small difference has a normal cause. (A) would help if the store's weight looked wrong. A little less than at the harbour is what everyone expects. (B) promises 20 kg that melted on the way. (D) is right when nobody can explain why two sources differ. Here a little ice has melted, as always. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Key concepts](#key-concepts)

**7. B.** The first column asks for the maker's words, and the team can prove these today. The second column stays empty. (A) is worth it if the buyer's choice needs a test and can wait. This buyer hands in the table today. (C) is right for a table that has only the column on tests. Here it hides something that the team knows. (D) would turn a description into a test result. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.1 Reading the Always-On Market). Read:* [Step 0, 5. The reference products, recorded honestly](../step-00-readiness-check/#5-the-reference-products-recorded-honestly)

**8. B.** This is one person's mixed mail, which a general assistant is made for. It costs nothing more and takes no time from the pilot. (Step 0 asks for a test account only when you benchmark such a product.) (A) fits when the mails belong to the farms' work. Travel and school have nothing to do with pumps. (C) is a fair choice when no tool is at hand. The plan already includes one. (D) could be a business if many customers had this problem in one trade. Nothing shows that, and the pilot starts in three weeks. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.1 Reading the Always-On Market). Read:* [The always-on shift: Claude Duet, OpenAI Dots and what you build: Why we call them AI Workers](../docs/the-always-on-shift.md#why-we-call-them-ai-workers)

**9. D.** At 10:00 the first three entries have arrived: 5,000 - 1,200 + 400 = 4,200. (A) makes both mistakes: it takes off the 900 and leaves out the 400. (B) leaves out the 400, because it was booked the day before. It arrived after the balance was made, so it isn't in the 5,000. (C) also takes off the 900, which arrives at 11:30. On the test clock, that is still to come. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [The architecture](#the-architecture)

**10. D.** The chain is the customer, so only the sign-in may name it. The shop is a normal choice inside the chain, because managers work in all of them. (A) is safe, but puts tens of thousands of rows in front of the model for one question. (B) lets a text or a mistake name another customer. A list doesn't show that this caller belongs there. (C) is right when a manager may see one shop only. These managers stand in for each other. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [The rails](#the-rails)

**11. A, D.** In the present days, each mail comes once and all bank rows are there from the start. So the first and the third fault can't appear. (B) is a fault from last month, and day 2 tests it. (C) belongs in every test set. Day 3 is such a day already, and the worker was silent on calm days. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [What you will learn](#what-you-will-learn)

**12. A.** Rosa can check both the road and the time from papers that already arrive, and it depends on the worker alone. (B) is a result that buyers love, and it works when the worker causes most complaints. Here the drivers do. (C) sounds like money, but there is no record of the hours before or after. (D) measures a step inside the worker. A notice that is read well but brings no timetable doesn't help Rosa. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Key concepts](#key-concepts)

</details>

## Submission checklist

- [ ] `fixtures/reference-day/v1/`, `quiet-days/v1/` and `crescent-sweets/v1/`, with timelines and exported forms
- [ ] An answer key for every scenario, with must-not-happen items, frozen and tagged `step-01-key` before any run
- [ ] The money check in your own words in `NOTES.md`
- [ ] `OUTCOME.md`, signed by you and a classmate-buyer
- [ ] The sandbox sources Worker, deployed as `ambient-step-01-sources`, and the worker as `ambient-step-01-worker`, with their URLs at the top of `NOTES.md`
- [ ] `ARCHITECTURE.md` and a passing architecture check
- [ ] `run.md` and `trace.png` for one level-0 answer with its source links, its budget and its cost
- [ ] **Evals:** the `reference-day` suite, level-0 cases passing, the rest pending with frozen keys
- [ ] **Benchmark records:** the scenario list both benchmarks will use, in `NOTES.md`
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-01-done` and pushed

## References

- [Ledger Desk's reference day](../docs/reference-day.md) · [The ambient worker](../docs/ambient-worker.md) · [Benchmark records](../docs/benchmark-records.md)
- [Zod](https://zod.dev/) · [Vitest](https://vitest.dev/) · [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28)

---

[← Step 00: Readiness Check](../step-00-readiness-check/) · [Roadmap](../README.md#roadmap) · [Step 2: Two Benchmark Records →](../step-02-two-benchmark-records/)
