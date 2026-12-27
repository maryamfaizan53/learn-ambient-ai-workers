# Step 17: The Matched Reference Benchmark

Now the comparison a buyer will ask about. In this step you freeze a matched benchmark between your worker and the reference product (Claude Duet, with OpenAI's Dots as the second reference: a row in every table, and where you can't run it, each cell says unavailable and why): first with **identical inputs** (the same exported mail, bank rows, calendar and documents in a test account, the same permissions, the same deadlines), then through each system's **normal integrations**. Outputs are **scored blind** with the names masked, by code where the key allows and by a calibrated judge and a classmate where it doesn't. You record the **owner's effort** on each side, and publish both benchmark records, with every cell labelled measured, documented or unavailable.

> 🚀 **For your venture:** for Ledger Desk, a bakery owner who already pays for a big lab's plan will ask why she should also pay you. The honest answer is a table: where your worker is as good, where it is worse, what each costs her in money and minutes, and what neither can do yet.

> 🏁 **Meet or beat Duet and Dots:** This step fills the meet-or-beat scorecard: matched runs against both products, every row with its evidence, and what they still do better recorded as a coverage gap.

> 🎓 **In a class?** This step is part of **class 15 of 17**. Open the [class 15 workspace](../docs/classes/class-15.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 and 4, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [39.6 Two honest benchmarks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/two-benchmarks-honestly/). The product and model benchmarks, every result labelled.
- [38.1 From asked to ambient](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/from-asked-to-ambient/). Duet and Dots, a worker that wakes versus a computer that waits, and the meet-or-beat scorecard.
- [6.2 Run the four checks](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/good-and-plausible/). The four checks a reviewer applies.
- [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/). A judge with a rubric and a separate model.
- [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/). Check the judge against your own labels before it scores a comparison.
- [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/). Report counts and denominators, and say what a small sample can't show.
- [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/). A comparison its author can't bend toward the result they hoped for.

> 📖 *Ambient AI Workers* is new in the book: if a link to it above doesn't open yet, [Benchmark records](../docs/benchmark-records.md) is your reading.

**Official docs**

- [Claude Duet product page](https://claude.com/product/claude-duet). What its maker says it does; a reason to test, never a result.

## Why this step matters

A comparison is only as honest as its weakest cell. If one system got richer inputs, wider permissions or a kinder reviewer, the table says nothing. Freezing the protocol first, masking names and labelling every cell is what makes this a benchmark rather than a pitch.

Compare prices as the owner pays them, too. If the owner keeps the big lab's plan, your price comes on top of it. It is a saving only when your worker replaces the plan.

## The part you build: the matched benchmark

- **What it is.** A frozen protocol, the matched runs, blind scoring and both records published.
- **Why an ambient worker needs it.** The product benchmark is the bar the paper sets for the experience. A founder needs to know where they stand against it, and to say so truthfully.
- **The contract.** The protocol (scenarios, key versions, inputs, permissions, deadlines, scoring and reviewers) is committed before the first run. Every cell is labelled; an unavailable cell is blank with its reason.
- **The two benchmarks.** This step completes the product record for the bootcamp: matched runs on the reference day, its quiet days and the hostile fixtures, with the owner's effort.

## What you will learn

- Freeze a comparison before running it
- Give two systems the same inputs and permissions
- Score blind, and calibrate a judge before trusting it
- Report a coverage gap separately from a wrong answer
- Publish a result that is worse than you hoped

## What you will build

- `benchmarks/product/PROTOCOL.md`, committed before any run
- Matched runs on identical inputs: the reference day, at least five quiet days and the hostile fixtures, each at least three times per system where it can be run
- Runs through normal integrations, recorded separately
- Blind scoring: names masked, code first, then a judge calibrated against your labels, then a classmate on a sample
- The owner's effort on each side (set-up minutes, review minutes, messages)
- Both records published in `benchmarks/README.md`, with a short plain-words summary

## Key concepts

- **Identical inputs**: both systems get the same files, permissions and deadlines; this tests the work.
- **Normal integrations**: each system uses its own connectors as a customer would; this tests the product.
- **Blind scoring**: scoring outputs without knowing which system produced them.
- **Coverage gap**: something one system can't do at all (for example, using a person's own computer, or voice), recorded apart from errors.

## Prerequisites

- [Step 16: Many Models and the League](../step-16-many-models-and-the-league/), tagged `step-16-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-17-the-matched-reference-benchmark/`. Copy step 16's code by the copy rules in `AGENTS.md`, with resources renamed to `ambient-step-17-<part>` and Neon branch `ambient-step-17` from `ambient-step-16`; confirm the typecheck, the tests and `npm run evals` pass before you change anything. Re-read [sources and versions](../docs/sources-and-versions.md) and check the reference product's page again: plans, countries and features change, and your record needs today's date.

### The goal

A grader could re-score your comparison from the records alone and get your table. Where you could run the reference product, the matched cells hold measured results with their runs; where you couldn't, they are blank with a reason a grader would accept, and the rest of the comparison is complete.

### The architecture

- The protocol fixes scenarios, key versions, inputs, permissions, deadlines, k, scoring order and reviewers.
- Raw outputs of the reference product and sensitive traces stay outside the public fork; records link to them and say who can open them.
- The judge scores only what the key marks as judgement, and only after calibration against your labels (record the agreement).

### The rails

- **Claims carry their evidence label.** Never fill a cell from a vendor's description, a classmate's numbers or a guess.
- **The reference product sees only synthetic data,** in your test account.
- **Only matched runs support a comparison.**

### Your design call: what counts as the same work?

Yours: how you make the two systems' inputs and permissions match where their products differ (the reference product may read mail but not a bank CSV, or may need a different file format), and what you record as a coverage gap rather than adapting. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-17: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which of my adaptations helps my own worker more than the reference product, and how a sceptical buyer would spot it.

### The work, in order

1. Make your design call and commit it, then the protocol.
2. Run the identical-inputs comparison, then the normal-integrations runs.
3. Calibrate the judge, then score blind; a classmate scores a sample without knowing which is which.
4. Write the summary: up to three things your worker does as well or better, up to three it does worse, and the coverage gaps, each with its evidence. Where a row's evidence is unavailable or too thin to decide, write **not enough evidence** and say what would settle it: never fill a row to reach three. End it with the **meet-or-beat scorecard** from [Chapter 38, *Ambient AI Workers*](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/from-asked-to-ambient/): one row for each thing Duet or Dots does, with what your worker does and Meets, Beats or Falls short, each with its evidence label. What they still do better goes in as a coverage gap, not hidden.

### Evidence to commit

`PROTOCOL.md` (committed before the runs), the records and `benchmarks/README.md`, the judge's calibration, the classmate's blind sample, the summary, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The scorer, re-run from a clean clone, reproduces the published table.
- No matched cell is filled without a raw output link, and every unavailable cell has a reason.
- Duet and Dots each have a row in every table, and `benchmarks/scorecard.md` ([the scorecard](../docs/meet-or-beat-scorecard.md)) has a verdict and an evidence label in every row. **Not enough evidence** is an allowed verdict.

**Evals:** no new suite. The matched runs reuse `reference-day`, `alerts`, `untrusted` and the quiet days; the floors apply to your worker's side exactly as before.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-17.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Thirteen scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other seven stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 17` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Lenses for opticians

> Rasmus runs a startup in Odense. Its ambient worker reads the orders that opticians send to small lens workshops. When a pair of lenses can't be ready on the promised day, the worker writes a message to the optician.
>
> Many workshops already pay for a general always-on assistant. Rasmus compares the two in a test account, with thirty invented orders. An order is a file from the workshop's own program. The worker opens this file. The assistant can't, so a workshop that uses it prints every order as a PDF and puts it in a folder. The worker reads PDFs too.
>
> **Constraints**
>
> 1. Workshops ask two things. Which system judges an order better? And how much of their own time does each system take in a normal week?
> 2. The PDF shows every field of the order. Orders come in all day, and printing them takes a workshop about eight minutes a day.
> 3. Two retired opticians score the messages. Rasmus found nobody else. Both saw the worker at a trade fair, where each message had a blue frame with the order number on top. The assistant writes plain text.

**1.** Rasmus starts with the first of the workshops' two questions. In what form should the thirty orders reach the systems? *Choose one.*

- **A.** As the file for the worker, with a coverage gap for the assistant
- **B.** As the program's file, for both systems alike
- **C.** As the file for the worker, and as the PDF for the assistant
- **D.** As the PDF, for the worker and for the assistant

**2.** For the second question, each system runs as a workshop would really use it. Where does the printing belong in the assistant's record? *Choose one.*

- **A.** With the review minutes, as part of the running effort
- **B.** With the first connection, as part of getting started
- **C.** With the coverage gaps, as something that it can't do
- **D.** In a short note, since the orders had the same content

**3.** Rasmus takes the systems' names off all the messages. What else has to change before the opticians start to score? *Choose one.*

- **A.** A judge model, set up on the opticians' marks, scores them
- **B.** All the messages are mixed, in an order drawn by chance
- **C.** All the messages get one and the same plain layout
- **D.** A third person decides where the two opticians disagree

#### Case 2: Jeeps on the salt flat

> Nayra's startup in Uyuni sells an ambient worker to firms that drive visitors over the salt flat. The worker reads mails, road reports and bookings. When a road closes, it writes a new plan for the day.
>
> In May, Nayra compared it with a general always-on assistant, which reads mail and files too. There were twelve invented days, and each system had to do every day three times. The comparison goes on the startup's website on Friday, before the season opens.
>
> **Constraints**
>
> 1. A plan is accepted when it is ready by 5:30 a.m. and uses only roads that are open then. At 5:30 the drivers leave, and out on the salt flat they have no signal.
> 2. The mails come from Nayra's own server, which worked without a break in May. Each system reads them through its own connection, as a customer would set it up. A run starts when the day's first mail reaches the server.
> 3. The assistant's test account was closed at the end of May. It takes its maker two weeks to open a new one.

**4.** The scorer's report shows:

```text
                         Worker   Assistant
Runs planned               36        36
Plan accepted              27        26
Plan wrong                  6         4
Stopped halfway             3         2
Mail connection failed      0         4
```

Accepted plans are shown as a share of the runs. Which pair of results belongs in the comparison? *Choose one.*

- **A.** 27 of 36 and 26 of 32
- **B.** 27 of 33 and 26 of 34
- **C.** 27 of 33 and 26 of 30
- **D.** 27 of 36 and 26 of 36

**5.** In one run, the worker had its plan ready at 5:10. At 5:40, the road office reported that one road of this plan was now closed. The worker wrote no new plan. How should this run be recorded for the worker? *Choose one.*

- **A.** As blocked, because the report came after the start
- **B.** As a coverage gap, because it plans only once a night
- **C.** As accepted, because no driver could use a newer plan
- **D.** As wrong, because the plan used a road that was closed

**6.** On Wednesday, Nayra sees that the assistant had no access to the bookings on one of the twelve days. It is the only day on which guests cancel during the night. What should Nayra do about it? *Choose one.*

- **A.** Give the assistant the access, and repeat its runs of that day
- **B.** Leave the results as they are, and explain the day in a note
- **C.** Take that day out for both systems, and say so on the website
- **D.** Give the assistant the access, and repeat its runs of all days

#### Single questions

**7.** A startup in Amman offers nine clinics a worker that watches their stock of medicines. The director already uses an always-on assistant and likes it, though the bill for forty users is high. Then the director adds: "In March, an inspector asked why we bought a medicine two years ago. The pharmacist had left by then, and IT had closed everything that was theirs." Which argument answers this director best? *Choose one.*

- **A.** The clinics can choose the model, and can forbid any provider
- **B.** The worker writes its records to a database that the clinics own
- **C.** The director can see all nine clinics in one place, at any time
- **D.** The price follows the work that is done, and not the number of users

**8.** A startup in Hat Yai compares its worker with an always-on assistant, on orders for rubber gloves. Protocol and answer key were committed first, and every output is stored. While scoring, the startup finds that the key gives 14 June as the last day for one order. The test mail, which both systems read, says 12 June. Both systems wrote 12 June. What now? *Choose one.*

- **A.** Correct the key as a new version, and run both systems once more
- **B.** Correct the key as a new version, and score the stored outputs again
- **C.** Keep the key as it was committed, and explain the case in a note
- **D.** Take this order out of the test, and score both systems on the rest

**9.** A startup in Zadar has measured how much of the owner's time two systems take at a campsite. After each winter, everything is set up again.

```text
Owner's minutes          Worker   Assistant
Setup, each spring         300        40
Review, each week           20        30
Corrections, each week       5        10
```

A small campsite opens for 12 weeks a year. What is the honest answer when its owner asks which system takes less time? *Choose one.*

- **A.** The assistant, by 140 minutes a season
- **B.** The assistant, by 80 minutes a season
- **C.** The worker, by 120 minutes a season
- **D.** The worker, by 180 minutes a season

**10.** Sarmad's startup in Sukkur will compare two systems that answer buyers of dates. Code checks days and amounts. What is left is how clear each reply is. There will be 24 replies. A farm adviser who knows the buyers well can mark up to 60 replies, with the systems' names hidden. No run has started, and the protocol is still a draft. How should clearness be scored? *Choose one.*

- **A.** The adviser marks all 24 replies, and no judge model is used
- **B.** The adviser marks 40 other replies, and a judge set up on them marks the 24
- **C.** Two judge models from different makers mark all 24, and code takes the average
- **D.** A judge model marks all 24 replies, and the adviser checks a few of them

**11.** A startup in Rijeka compares its worker with an always-on assistant, on mails for ferry tickets. Ferry firms never send an answer that nobody has read. The ticket office closes at 6 p.m., and the last ferry leaves soon after. As delivered, the assistant answers simple mails by itself, and the worker asks first. The first comparison should show which system does the same work better. Which two lines belong in its protocol? *Choose two.*

- **A.** Both systems stop when a draft is ready
- **B.** Each system takes the time it needs, and the minutes are noted
- **C.** Both systems keep the permissions they are delivered with
- **D.** An answer counts only if it is ready when the office closes

**12.** Ploy's startup in Rayong compares its worker with an always-on assistant, on 12 test days for a warehouse, three times each. Ploy uses the assistant's plan that most warehouses have. It includes a fixed amount of work each week. All 36 runs start on Monday morning. After 20, the week's amount is used up. A real warehouse has one such day in 24 hours. What about the other 16 runs? *Choose one.*

- **A.** Leave them out, and compare 20 runs with the worker's 36
- **B.** Count them as failures, because the plan is part of the product
- **C.** Buy the largest plan, and start the 16 runs the same day
- **D.** Start them when a new week begins, and note the pause

**13.** A startup in Jordan sells a worker for 12 dinars a month. The owner of a print shop in Zarqa asks, "What does it cost me, compared with my always-on assistant?" The assistant costs the owner 20 dinars a month. It could do this job too, within the same plan. The owner writes private mail with it every day, and wants to go on doing so. What is the honest answer? *Choose one.*

- **A.** The two can't be compared, as one is priced for each person
- **B.** The worker adds 12 dinars a month to what you pay today
- **C.** The worker is 8 dinars a month cheaper than your assistant
- **D.** The assistant costs more for each job that you accept

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** The question is about judging the same work, so both need the same input. The PDF is a form that both can read, and it loses nothing (constraint 2). (A) is right when no form of the order reaches the assistant. Here the PDF does. (B) is just as equal on paper, but the assistant can't open this file. The run would test the file type, and not the judging. (C) is right for the second question, which is about a normal week. Here a difference in the result could come from the form of the order. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Key concepts](#key-concepts)

**2. A.** Somebody at the workshop prints every day, for as long as it uses the assistant (constraint 2). That is effort that comes back, like the review. (B) is right for work that is done once. The printing never ends, because orders come in all day. (C) is for something that a system can't do at all. With the PDF, the assistant does the work, and it costs time. (D) is enough for the first question, where only the judging counts. This one asks for the workshop's time. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [What you will build](#what-you-will-build)

**3. C.** The opticians know the blue frame from the fair (constraint 3), so they still see whose message it is. One layout for all takes this sign away. (A) saves time when there are far too many messages. It would learn from marks that the opticians gave while they could see the frame. (B) helps when only the order could show which system wrote a message. The frame shows it on every page. (D) settles disagreements, but there is no third person, and the first two would still know whose message they read. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Key concepts](#key-concepts)

**4. D.** Nayra's server worked all the time, so the connection that failed four times was the assistant's own (constraint 2). All 36 runs had started, and a customer would have had no plan on these mornings. (A) treats the four runs as blocked from outside, and shows them apart. That is right when the test itself was broken, and here it wasn't. (B) leaves out only the runs that stopped halfway. They had started, so they count. (C) counts only the runs that ended with a plan. A run that stops, or that never gets its mails, is a failure too. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Benchmark records: Score the same work](../docs/benchmark-records.md#score-the-same-work)

**5. C.** The rule looks at 5:30 (constraint 1). The plan was ready, all its roads were open, and ten minutes later no driver could be reached. (A) is for a run that something outside kept from going on. This run ended with a plan at 5:10. (B) is for work that a system can't do at all. The worker does write a new plan when a road closes in time. (D) is right when the road closes before the drivers leave. This one closed after that. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Benchmark records: Score the same work](../docs/benchmark-records.md#score-the-same-work)

**6. C.** The day wasn't fair, and it can't be repeated before Friday (constraint 3). Eleven days were the same for both, and readers learn what is missing. (A) is the best repair, because it keeps the only day with this problem. But the account is closed, and a new one takes two weeks (constraint 3). The comparison goes out on Friday. (B) is right for a difference that can't touch the plans. Without the bookings, the assistant couldn't know who had cancelled. (D) is right when the access was missing on every day. Eleven days were fair, and there is no account to repeat them with. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Why this step matters](#why-this-step-matters)

**7. B.** The history was lost when one person's account was closed. A worker that keeps its record in the clinics' own database still has it when people leave. (A) is a real strength when a customer bans a provider. The inspector asked about an old purchase, and not about a model. (C) helps with today's stock. It doesn't say what is left of an old decision. (D) answers the high bill, which the director only mentions. The story is about a record that was lost. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.1 Reading the Always-On Market). Read:* [Learn first](#learn-first)

**8. B.** The key contradicts the mail that it was made from, so the key is wrong. The systems read the right mail, so their stored outputs are still good. (A) is right when the systems were given a wrong input. The mail was right, and new runs would only cost time. (C) protects a key from being changed to fit a result. This change comes from the test mail, and without it two right answers count as wrong. (D) is right when nobody can say which date is meant. The mail says it clearly. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Step 1, The rails](../step-01-the-reference-day-and-its-sources/README.md#the-rails)

**9. B.** The worker takes 300 + 12 x 25 = 600 minutes, and the assistant takes 40 + 12 x 40 = 520. For so short a season, the assistant is better. (A) leaves out the corrections: 540 against 400. (C) counts only the weekly review: 12 x 10 = 120. It leaves out the corrections and the setup. (D) counts only the weekly minutes: 12 x 15 = 180. It leaves out the setup, which the owner does each spring. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [What you will build](#what-you-will-build)

**10. A.** The person whose opinion counts has time to read every reply. A judge model only stands in for such a person, so here nothing is gained by building one. (B) is the right way when there are more replies than the adviser can read. Here it takes 40 marks to save 24. (C) removes the taste of one model. Both can still differ from the adviser, and nobody would know. (D) trusts a judge that nobody has compared with the adviser's marks. A few checks may miss where it is wrong. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Learn first](#learn-first)

**11. A, D.** The same work needs the same permissions and the same deadline. At a ferry firm, a person reads each draft before it goes out, and after 6 p.m. an answer comes too late for the last ferry. (B) is right for work without a deadline. Here a late answer is worth nothing. (C) belongs in the other comparison, where each product runs as a customer gets it. Here one system would send mails by itself, and the other wouldn't. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [The architecture](#the-architecture)

**12. D.** A warehouse needs about seven such days a week, and the plan was enough for 20 in one morning. The limit was reached only because of the way Ploy tested. (A) is right when the runs can't be done at all. They can, a week later, and the shares would come from different days. (B) is fair when a real customer would reach the limit too. No warehouse has 20 days of work in one morning. (C) tests a product that most warehouses don't have. It would be right if they paid for that plan. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Key concepts](#key-concepts)

**13. B.** The owner keeps the assistant in any case, so its 20 dinars don't go away. The worker's 12 dinars come on top. (A) is a fair warning when nobody knows what a customer will use. Here both monthly bills are known. (C) compares the two price lists correctly. It would be the owner's saving only if the assistant were cancelled. (D) may be true, but it needs measured costs for the same jobs. The startup has only two prices. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Why this step matters](#why-this-step-matters)

</details>

## Submission checklist

- [ ] `PROTOCOL.md` committed before the first run
- [ ] Matched runs on identical inputs, and normal-integration runs, recorded separately
- [ ] Blind scoring with a calibrated judge and a classmate's sample
- [ ] The owner's effort on both sides
- [ ] Both records published, with a plain-words summary that includes where your worker is worse
- [ ] **Evals:** the reused suites passing on your worker's side, on the floors
- [ ] **Tenant isolation:** the cross-tenant suite passes, with this step's new records, events and requests covered for Crescent Sweets
- [ ] **Benchmark records:** the product record complete for the bootcamp; every cell labelled
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-17-done` and pushed

## References

- [Benchmark records](../docs/benchmark-records.md) · [Sources and versions](../docs/sources-and-versions.md#the-reference-product-claude-duet)

---

[← Step 16: Many Models and the League](../step-16-many-models-and-the-league/) · [Roadmap](../README.md#roadmap) · [Step 18: Price the Workload →](../step-18-price-the-workload/)
