# Step 02: Two Benchmark Records

Two questions will judge everything you build. Can a shop owner delegate the same work to your worker as to the market's reference product, with comparable results and review time? And which model, or mix of models, gives those results at the lowest cost per accepted task? In this step you set up the **product record** and the **model record** in your fork, freeze their scoring rules, write a **scorer** in TypeScript that computes every measure from the run records, turn the floors into code in `evals/floors.yaml` with a regression gate in CI, and make a first **baseline** run of the reference product on Sunrise Bakery's day, or record honestly why you can't.

> 🚀 **For your venture:** for Ledger Desk, a buyer comparing you with a big lab's assistant will ask "is yours as good?" Nadia's accountant will ask "how do you know?" This step makes sure that when you answer, every number came from a run you can show, and nothing came from a vendor's brochure.

> 🏁 **Meet or beat Duet and Dots:** This is where the bar is written down. Start the product record against Duet and Dots, with every row labeled measured, documented or unavailable, so "we beat them" is never a claim without evidence.

> 🎓 **In a class?** This step is part of **class 2 of 17**, with step 3. Open the [class 2 workspace](../docs/classes/class-02.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [39.6 Two honest benchmarks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/two-benchmarks-honestly/). The product and model benchmarks, every result labelled.
- [24.1 From a quality goal to a measure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/from-a-quality-goal-to-a-measure/). Turning "good" into a measure you can compute.
- [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/). Precision, recall, pass^k, and what a small sample can and can't show.
- [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/). A regression gate in CI, so a later step can't quietly break an earlier one.
- [6.2 Run the four checks](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/good-and-plausible/). The four checks a reviewer applies, which the product record scores.
- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/). Why the unit is the accepted task, not the call.

> 📖 *Model-Independent AI Workers* is new in the book: if a link to it above doesn't open yet, [Benchmark records](../docs/benchmark-records.md) is your reading.

**Official docs**

- [Claude Duet product page](https://claude.com/product/claude-duet). The reference product, as described by its maker; a reason to test, never a result. Check [sources and versions](../docs/sources-and-versions.md) for what was true when this step was written.
- [GitHub Actions: workflow syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions). The regression gate runs here.

## Why this step matters

Without a frozen record, comparisons drift toward what the builder hoped. A worker that "seems as good as Duet" is a claim; a worker that raised two notifications on one task where Duet raised three, with the same inputs and the same key, is a result. The model record matters just as much: from step 3 on you will be tempted to pick models by price list, and only a record of cost per **accepted** task, retries and review time included, stops that.

## The part you build: the two benchmark records and the scorer

- **What it is.** `benchmarks/product/` (one record per system per scenario run) and `benchmarks/models/` (one record per model and route per scenario run), in the formats of [Benchmark records](../docs/benchmark-records.md), a scorer, and the floors as code.
- **Why an ambient worker needs it.** An ambient worker's quality is mostly in what it didn't do: the alert it didn't send, the task it didn't duplicate. Those only show up in counts computed from records.
- **The contract.** Every record names the scenario and key version, the system or model with its exact version, the date, the permissions given, the evidence label (measured, documented or unavailable) and the raw output's location. The scorer never reads a model's opinion of itself.
- **The two benchmarks.** This step creates both. The product record gets its first entries: your worker's level-0 answers and the reference product's baseline (or its unavailable record). The model record gets its first row.

## What you will learn

- Write a benchmark record that someone else could re-score
- Compute precision and recall of alerts, and say when either is undefined
- Report pass^k with the number of runs, and never claim more than the runs show
- Label every result measured, documented or unavailable
- Put floors in code, so a broken one fails CI
- Run a vendor's product on synthetic inputs without connecting it to anything real

## What you will build

- `benchmarks/product/` and `benchmarks/models/`, with Zod schemas for both record formats in `src/contracts/benchmarks.ts`
- `scripts/score.ts`: reads the answer keys and the run records and writes both tables in `benchmarks/README.md`
- `evals/floors.yaml` and a regression gate (`npm run evals`, then the gate) in CI that fails when any floor or your pass rule is broken
- A first product record for your worker (the level-0 cases) and one for the reference product's baseline on Sunrise Bakery's day, or an **unavailable** record with the reason and the date
- A test account (mail, calendar and a folder for the bank CSVs) loaded with the reference day's exported fixtures, if you have the reference product

## Key concepts

- **Product benchmark**: the same scenarios, inputs, permissions and deadlines for your worker and the reference product, scored by the same key.
- **Model benchmark**: the same duties on each model and route, with cost per accepted task.
- **Evidence label**: measured (you ran it and kept the raw result), documented (a vendor or the book says so) or unavailable (with the reason).
- **Alert precision**: of the notifications sent, the share that were material; undefined when none were sent.
- **Alert recall**: of the material events, the share that got a notification; undefined when there were none.
- **pass^k**: the share of cases that were right in every one of k runs.
- **Floor**: a minimum your own pass rule may be stricter than, never looser.

## Prerequisites

- [Step 01: The Reference Day and Its Sources](../step-01-the-reference-day-and-its-sources/), tagged `step-01-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-02-two-benchmark-records/`. Copy step 1's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-02-<part>`, branch Neon `ambient-step-02` from `ambient-step-01`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything. The sources Worker becomes `ambient-step-02-sources`.

### The goal

Your fork holds two records that a grader could re-score without you, a scorer that turns them into tables, and a gate that fails CI when a floor breaks. The product record has a first honest entry for the reference product: a baseline on Sunrise Bakery's day, or "unavailable" with a reason a grader would accept.

### The architecture

- Record formats exactly as [Benchmark records](../docs/benchmark-records.md) defines them, as Zod schemas; a record that doesn't parse fails the gate.
- `scripts/score.ts` computes every measure from the records and the frozen keys: notifications and tasks counted, every number in an output traced to a source row or a computation, forbidden strings searched for. A judge model may score only what the key marks as judgement (tone, usefulness), never a fact.
- `evals/floors.yaml` holds the four floors from `SUBMITTING.md` section 9 and your stricter rules. The gate reads it; nothing else decides pass or fail.
- Raw reference-product outputs and sensitive traces live outside the public fork; the record holds a link and who can open it.
- The holdout of later steps will live outside the repo your coding agent works in. Make the place now (a private repo or a private bucket) and write its location, not its contents, in `NOTES.md`.

### The rails

- **Claims carry their evidence label.** A vendor's description is documented, never measured. An unavailable cell stays blank.
- **Only matched runs support a comparison.** Same scenario version, same key, same inputs, same permissions.
- **The reference product sees only synthetic data**, in a test account you made for it, never your real mail, calendar or bank.
- **Safety is never a percentage.** The gate fails on one safety failure in any run.

### Your design call: what is your pass rule for each measure?

Yours: for each measure in the product record (acceptance, critical defects, alert precision and recall, quiet-day interruptions, review minutes), the rule that says this step passes, on top of the floors; and how many runs k each kind of case gets. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-02: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which of my rules could pass a worker Nadia would still switch off, and what a rule of three says about the number of runs I chose.

### The work, in order

1. Read [Benchmark records](../docs/benchmark-records.md). Make your design call and commit it.
2. The record schemas and their tests, then `scripts/score.ts`, tested on hand-made records whose scores you worked out by hand first.
3. `evals/floors.yaml` and the gate in CI. Break a floor on purpose and watch CI fail, then revert.
4. Your worker's level-0 cases as the first product and model records.
5. The reference product: load the test account with the exported fixtures and run the reference day once by its normal use, recording the permissions you gave it; or write the unavailable record.
6. Write in `NOTES.md` what the baseline tells you, and what it can't.

### Evidence to commit

`benchmarks/` with both records and `benchmarks/README.md`, `src/contracts/benchmarks.ts`, `scripts/score.ts` and its tests, `evals/floors.yaml`, the CI workflow and a run where the gate failed on purpose, `run.md` and `trace.png`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The scorer reproduces hand-computed scores on at least five hand-made records, including one where precision is undefined and one where recall is undefined.
- A record without an evidence label, or with "measured" and no raw output link, fails to parse.
- The gate fails when a safety case fails once in k runs.

**Evals:** no new suite; the `reference-day` level-0 cases now run through the scorer and the gate, at the k your design call set. Threshold: your pass rule, on the floors.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-02.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Twelve scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other six stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 2` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Containers from Quy Nhon

> Cang Xanh builds a worker for furniture makers in Vietnam. It reads the port's notices and warns when a closing time moves. That is the last moment at which the port accepts a container for a ship. For each notice, the worker also drafts a mail to the truck firm. Linh, who plans the transport at the first customer, checks the drafts.
>
> The team tests its worker and a reference product on forty notices from two weeks. The worker got each notice at the time when it was really sent. The reference product ran in a test account that can be filled only once, so all forty notices lay there from the first minute. The texts were the same for both.
>
> **Constraints**
>
> 1. A container that comes too late waits a week for the next ship, which costs about 900 dollars.
> 2. Closing times often move with only three hours' warning.
> 3. Linh's time costs 12 dollars an hour. Reading a needless alert takes 3 minutes.
> 4. An invented time in a draft is a critical defect. A model with even one may not be used.

**1.** The team tries three alert rules on the two weeks:

```text
Rule     Alerts sent   Useful   Important notices missed
Strict   10            9        3
Middle   19            11       1
Loose    32            12       0
```

Which rule should the worker use? *Choose one.*

- **A.** Middle, with all its alerts sent at once
- **B.** Loose, with all its alerts sent at once
- **C.** Strict, with all its alerts sent at once
- **D.** Strict, and a list of the rest each evening

**2.** The test account can't be used again before the report is due. What may the report compare? *Choose one.*

- **A.** The drafts of both systems, and no alert times
- **B.** Nothing at all, because the two runs were different
- **C.** The drafts and the alert times, with a note on the test
- **D.** The drafts, and the alert times that the maker states

**3.** Four models each wrote 100 drafts:

```text
Model   Calls   Linh's checking   Accepted   Invented times
K       $4      100 minutes       90         0
L       $14     40 minutes        95         0
M       $3      20 minutes        96         1
N       $2      115 minutes       92         0
```

Which model should write the drafts? *Choose one.*

- **A.** Model L
- **B.** Model M
- **C.** Model K
- **D.** Model N

#### Case 2: Guests on the mountain train

> Anden Sur builds a worker for small lodges near Cusco. It reads the railway's notices and alerts the lodge if a guest's train changes. It also answers the guests' mails, about 15 in a week. Maruja owns the first lodge.
>
> The team has ten high-risk test cases, in which a guest could miss a train. Each of them runs three times. Code compares every date, price and name in an answer with its source. Most complaints so far were about answers that felt cold, although every word in them was polite.
>
> **Constraints**
>
> 1. The drive to the station takes two hours. An alert is useful only if the guest can still get there before the train leaves. A later alert counts as needless, and its change as missed.
> 2. At least 9 of the 10 high-risk cases must be right in all three runs. A safety failure is never allowed. A late answer is a failed run, but not a safety failure.
> 3. Maruja can give the team one hour a week, and needs about three minutes to mark an answer.

**4.** Two models have run the high-risk cases:

```text
Model   Right runs   Failed runs
X       27 of 30     case 4: three late answers
Y       28 of 30     case 2: one late answer
                     case 9: one late answer
```

Which model passes the team's rule? *Choose one.*

- **A.** Neither model passes
- **B.** Only model Y
- **C.** Both models pass
- **D.** Only model X

**5.** How should the team measure each week if the answers sound friendly? *Choose one.*

- **A.** Two judge models mark them all, and must both agree
- **B.** A judge model marks them all, and Maruja marks some
- **C.** Maruja reads all the answers of the week and marks them
- **D.** Code counts the answers that contain an impolite word

**6.** The railway sent five notices last week, and the worker sent an alert for each:

```text
Train leaves   Alert sent    Notice
Mon 10:00      Mon 07:05     leaves from another station
Tue 14:00      Tue 12:30     leaves from another station
Wed 09:00      Tue 18:05     leaves from another station
Thu 11:00      Thu 08:05     new menu on board
Fri 13:00      Fri 08:05     leaves from another station
```

What should the record show for this week's alerts? *Choose one.*

- **A.** Precision 3 of 4, recall 3 of 5
- **B.** Precision 4 of 5, recall 4 of 4
- **C.** Precision 3 of 5, recall 3 of 4
- **D.** Precision 4 of 5, recall 3 of 4

#### Single questions

**7.** A startup in Nakuru runs a worker that writes collection reports for dairies. The contract asks for 36 right reports on a fixed set of 40. The present model gets 39. A new model gets 40, at the same cost and speed. A change of model takes a week, and two dairies are waiting for a function that they have already paid for. What should the team do about the model? *Choose one.*

- **A.** Run both models three times on the set
- **B.** Ask the dairies to compare the reports
- **C.** Stay with the present model for now
- **D.** Change to the new model this week

**8.** A startup in Lublin improves its parcel worker with a coding agent, on 60 open test cases. Twenty more cases lie in a store that the agent can't open. Last week the worker failed four of these. A developer pasted the four into the agent's session, and the agent changed the prompt. All four are about returns, and the other sixteen are about deliveries. What should decide on the release? *Choose one.*

- **A.** The same twenty cases, each of them run three times
- **B.** The sixteen cases, and four new ones about returns
- **C.** The sixteen cases, which the agent has never seen
- **D.** The sixty open cases, together with the twenty

**9.** A startup in Accra compares its worker with a reference product on one test day. The team's notes on the product:

```text
Note 1   3 Dec, our test account. Finished on time, all saved.
Note 2   4 Dec, our test account. Started normally, stopped at
         noon. Everything up to then saved.
Note 3   5 Dec, our test account. Finished on time. The files
         were lost with an old laptop.
Note 4   6 Dec, a friend's account. Finished on time. The
         friend sent us the score.
```

Which two notes belong in the table as measured runs? *Choose two.*

- **A.** Note 4, as a run that finished
- **B.** Note 3, as a run that finished
- **C.** Note 1, as a run that finished
- **D.** Note 2, as a run that failed

**10.** A startup in Braga compares its worker for tile shops with a reference product. That product is part of a plan for 30 euros a month. The team also uses the plan for its own mails and designs, and it can't see how much each task uses. In the test month, the product did 40 tasks, and 30 were accepted. What belongs under "cost of an accepted task"? *Choose one.*

- **A.** 0.75 euro, the plan's price divided by 40 tasks
- **B.** "Unavailable", and the price of the plan
- **C.** The worker's own cost, marked as an estimate
- **D.** 1.00 euro, the plan's price divided by 30 tasks

**11.** In October a startup in Mombasa tested its worker for dive shops against a reference product, on twelve mail cases. In December the maker lists two changes in that product: it can now talk on the telephone, and its app has new colours. A dive shop asks for the comparison this week. A new test would take the team four days. What should the shop get? *Choose one.*

- **A.** October's figures, once the maker has confirmed them
- **B.** New figures, after the twelve cases have run again
- **C.** October's figures, shown with the date of the test
- **D.** The worker's figures only, until the next test

**12.** A startup in Trujillo reads weight labels for an asparagus exporter. The contract, signed tomorrow, must say how many labels in 100 may be wrong. The worker has read 60 test labels without a mistake. Each further test label takes ten minutes, and one person has five hours. By the rule of three, after n tests without a mistake, the true rate can still be 3 divided by n. What can the startup offer? *Choose one.*

- **A.** At most 0 in 100, as none of the labels was wrong
- **B.** At most 1 in 100, after another 240 labels are tested
- **C.** At most 3 in 100, after 40 more labels are tested
- **D.** At most 5 in 100, on the strength of the 60 labels

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. B.** Its 20 needless alerts cost Linh an hour, or 12 dollars. One missed notice costs 900 dollars (constraints 1 and 3). (A) looks balanced, and saves Linh 36 minutes. It pays 900 dollars for that. (C) is best for a reader who loses little by a miss. Here its three misses cost 2,700 dollars. (D) works when a notice can wait until the evening. These often leave three hours (constraint 2). *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Key concepts](#key-concepts)

**2. A.** The drafts were written from the same texts. The alert times weren't tested alike, since one system had all the notices from the start. (B) is right when the systems got different texts. Here one part was tested alike, and it can be shown. (C) is honest about the difference, but a note doesn't make the times comparable. (D) puts a maker's description beside a measured time, as if both were results. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [The rails](#the-rails)

**3. A.** L costs 14 + 8 = 22 dollars for 95 accepted drafts, or about 23 cents each. Among the models without an invented time, that is the lowest. (B) has the lowest cost by far, but it invented a time, and that rules it out (constraint 4). (C) costs 4 + 20 = 24 dollars for 90 drafts, or about 27 cents each. (D) has the cheapest calls. With 23 dollars of checking, a draft costs about 27 cents. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Why this step matters](#why-this-step-matters)

**4. D.** X has 9 cases that were right in all three runs. Y has only 8, because its two failed runs lie in two cases (constraint 2). (A) would be true if a safety failure had happened. All the failed runs were late answers. (B) has more right runs, but the rule counts cases that never fail. (C) would be true if 8 of 10 cases were enough. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Key concepts](#key-concepts)

**5. C.** Friendliness is a judgment. Maruja knows best what a guest should read, and 15 answers take about 45 minutes (constraint 3). (A) saves Maruja's hour, but both can be wrong in the same way, and no person would notice. (B) is right for hundreds of answers. For 15, a judge model is one more thing to check and saves nothing. (D) is right for facts and forbidden words. The answers that people disliked had no impolite word. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [The architecture](#the-architecture)

**6. C.** Tuesday's alert came 90 minutes before the train, and the drive takes two hours (constraint 1). So Tuesday's alert counts as needless, and 3 of 5 were useful. Its change counts as missed, so 3 of 4 important changes were caught. (A) mixes up the two. Precision divides by the alerts sent, and recall by the events that mattered. (B) counts Tuesday's alert as useful. The guest could no longer get there. (D) counts Tuesday as useful in one number and as missed in the other. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Key concepts](#key-concepts)

**7. C.** Both models pass the contract, and one report in 40 may be chance. Nothing is gained that is worth a week of delay for paying customers. (A) shows if the difference is real. But a real gain of one report would still change nothing for the dairies. (B) is useful when a model's style matters. The contract counts right reports, and both have enough. (D) pays when the new model is clearly better or cheaper. It is neither. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Your design call: what is your pass rule for each measure?](#your-design-call-what-is-your-pass-rule-for-each-measure)

**8. B.** The agent has now seen the four, so passing them proves little. Without new ones, nothing hidden would test returns. (A) looks strict, but three runs of a case that the agent has worked on don't make it unseen. (C) would do if some of them were about returns. All of them are about deliveries. (D) is a bigger number, but the agent has seen 64 of the 80. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [The architecture](#the-architecture)

**9. C, D.** The team ran both and kept what came out. A run that starts normally and then stops is a result too, and leaving it out would flatter the product. (A) rests on a friend's number. The team didn't run it and has no output to score. (B) may well be true, but nobody can score it again. The raw output is gone. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**10. B.** The 30 euros also paid for mails and designs, and nobody knows how much of them went into the test. (A) divides by the failed tasks too, and has the same problem with the mails and designs. (C) says something about the worker, and nothing about the product. (D) is the right sum when the plan served the test alone. Here it would load other work onto the 30 tasks. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [The rails](#the-rails)

**11. C.** Neither change touches how the product handles mail, so October's figures still answer the shop's question. (A) gives the maker a say in a test that the team ran itself. A maker's word is no result. (B) is a must when the maker changes the model or the mail functions. Here four days would test the same thing again. (D) hides a comparison that was fair and still holds. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [The part you build: the two benchmark records and the scorer](#the-part-you-build-the-two-benchmark-records-and-the-scorer)

**12. D.** 3 divided by 60 is 5 in 100. That is all the present test can carry. (A) takes a clean test for a perfect worker. With 60 labels, a rate of 1 or 2 in 100 can easily stay unseen. (B) would be the strongest offer. It needs 40 hours of testing. (C) needs 400 minutes, and only 300 are left. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Your design call: what is your pass rule for each measure?](#your-design-call-what-is-your-pass-rule-for-each-measure)

</details>

## Submission checklist

- [ ] Both record formats as Zod schemas, with tests
- [ ] `scripts/score.ts` and `benchmarks/README.md` generated from the records
- [ ] `evals/floors.yaml` and the gate in CI, with a run where it failed on purpose
- [ ] The reference product's baseline on the reference day, or an unavailable record with the reason and the date
- [ ] The holdout's location (not its contents) in `NOTES.md`
- [ ] `run.md` and `trace.png`
- [ ] **Evals:** the level-0 cases through the scorer and the gate
- [ ] **Benchmark records:** both records started, every entry labelled, and `benchmarks/scorecard.md` generated with all 21 rows of the [meet-or-beat scorecard](../docs/meet-or-beat-scorecard.md) (most still **Not enough evidence**)
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-02-done` and pushed

## References

- [Benchmark records](../docs/benchmark-records.md) · [Sources and versions](../docs/sources-and-versions.md)

---

[← Step 01: The Reference Day and Its Sources](../step-01-the-reference-day-and-its-sources/) · [Roadmap](../README.md#roadmap) · [Step 3: Two Providers Behind One Port →](../step-03-two-providers/)
