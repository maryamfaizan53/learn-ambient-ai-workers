# Step 19: Run It Anywhere, Then Decide

The last step asks whether this worker should be released, and makes it possible for someone else to answer. You run it **three ways**: hosted by Ledger Desk, with the customer's own key, and as an independent deployment in a second account, restored from an **export** with fresh approvals; a classmate **reproduces** your results from your fork alone. Then you **operate** it: a source connector breaks and you review the repair, you rehearse a Pi upgrade with a fix forward, you check for drift across tenants. Finally you write a **preregistered pilot protocol** (twenty consenting shops for four weeks, with stop rules) and a **release review** that is allowed to say stop. This ends milestone 4 and the bootcamp.

> 🚀 **For your venture:** for Ledger Desk, this is the decision before real shops: is the worker safe, useful and affordable enough to watch twenty bakeries' bills for a month, and if not, what exactly is missing? A review that says "not yet", with evidence, is a pass.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots run only on their vendor's cloud. Your worker runs hosted, on the customer's own key or in the customer's own account, so an enterprise is never locked in and a startup can sell it either way.

> 🎓 **In a class?** This step is part of **class 17 of 17**. Open the [class 17 workspace](../docs/classes/class-17.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 5, the run evidence, the practice questions, the four mocks (timed, on their own pages, in the practice-questions skill or on paper) and `NOTES.md`. Record defence 4 at home, then submit milestone 4. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [39.1 What changes and what stays](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/what-changes-and-what-stays/). What survives a change of model, and what honestly changes.
- [37.7 Build or rent, once more](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/build-or-rent-once-more/). Hosted, bring your own key or independent: the build-or-rent question from the customer's side.
- [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/). Export, restore and deletion for one customer.
- [11.2 Where a failure lives: five causes, cheapest first](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/where-a-failure-lives/). Finding where a failure lives, cheapest cause first, for the drills.
- [11.3 Fix one thing, and make the fix last](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/three-levers/). Making a repair last, which the drill notes have to show.
- [36.5 Evolution: from candidate to release](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-candidate-to-release/). From candidate to release.
- [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/). Watching quality over time across tenants, for the drift check.
- [Automating repeatable processes: controls and gates](https://agentfactory.panaversity.org/automating-repeatable-processes/controls-and-gates/). Gates before a process runs for real.

**Official docs**

- [Cloudflare Agents: Pi](https://developers.cloudflare.com/agents/harnesses/pi/). The upgrade notes: one-way storage format, fix forward.
- [Neon: branching](https://neon.com/docs/introduction/branching). A second account's database restored from your export.

## Why this step matters

A worker only its builder can run isn't a product, and a release decided by enthusiasm isn't a decision. The paper ends with operation and a preregistered pilot for the same reason this step does: the evidence for release has to be written down before the pilot can bend it.

## The part you build: portability, operations and the release decision

- **What it is.** Three deployment modes, export and restore, a classmate's reproduction, operations drills, the pilot protocol and the release review.
- **Why an ambient worker needs it.** The final grade asks for independent reproduction and an honest decision. So does a customer.
- **The contract.** An export holds the customer's duties, tasks, corrections and records, never keys, and a restore requires fresh approvals. The pilot protocol fixes its success and stop rules before the pilot starts.
- **The two benchmarks.** Both records gain the reproduction run; the release review cites them.

## What you will learn

- Run the same worker hosted, with a customer's key, and independently
- Export and restore a customer without carrying a key or an old approval
- Have someone else reproduce your results
- Repair a broken connector and review the repair
- Rehearse a one-way runtime upgrade
- Write a pilot protocol before the pilot, and a release review that can say no

## What you will build

- The three modes, documented in `RUN-IT.md`, with the independent deployment in a second Cloudflare account and Neon project
- Export and restore for one customer; approvals after restore must be given fresh
- A classmate's reproduction of the reference day from your fork alone, recorded in `benchmarks/`
- Drills: a broken sources connector and a reviewed repair; a Pi upgrade rehearsal on a copy with a fix-forward plan; a drift check across tenants on the holdout
- `PILOT.md`: twenty consenting shops, four weeks, consent, data handling, success and stop rules, committed before any pilot
- `RELEASE-REVIEW.md`: the evidence, the risks, and the decision (release, release narrower, or stop)
- The `portability` suite

## Key concepts

- **Independent deployment**: the worker running entirely in a customer's (or a second) account.
- **Export**: a customer's duties, tasks, corrections and records, without keys or valid approvals.
- **Preregistration**: writing the pilot's rules before it starts, so results can't move them.
- **Fix forward**: repairing a bad deploy with a new version, because the runtime's stored format can't go back.

## Prerequisites

- [Step 18: Price the Workload](../step-18-price-the-workload/), tagged `step-18-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-19-run-it-anywhere-then-decide/`. Copy step 18's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-19-<part>`, branch Neon `ambient-step-19` from `ambient-step-18`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything. You also need a second Cloudflare account and Neon project for the independent deployment, with their own spending limits.

### The goal

Someone who isn't you can deploy the worker from your fork and reproduce your reference-day result; a customer can leave with an export and restore it elsewhere without carrying a key or an old approval; your drills show you can operate it; and your release review makes a decision the evidence supports, including stop.

### The architecture

- The export is a versioned, Zod-checked file with no secrets and every approval marked void.
- The independent deployment uses only the fork, its docs and its own accounts.
- The pilot protocol and the release review cite records, not impressions.

### The rails

- **Synthetic data until the pilot.** Real shops need the consent and safety rehearsal in `PILOT.md`, and the pilot itself comes after the bootcamp.
- **Claims carry their evidence label.**
- **Every run has a budget,** in every mode.

### Your design call: what would make you stop?

Yours: the pilot's success and stop rules (which measures, which thresholds, who decides), and the release decision you make from today's evidence. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-19: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: the result in week two of the pilot that I would be most tempted to explain away, and whether my stop rule would catch it.

### The work, in order

1. Make your design call and commit it, then `PILOT.md`, before anything else in the step.
2. The `portability` suite: export with no keys and void approvals, restore in the second account, the hosted and bring-your-own-key modes passing the same day.
3. The three modes and `RUN-IT.md`; the classmate's reproduction.
4. The drills, each with a short incident note: what broke, how you knew, what you changed, what you checked after.
5. `RELEASE-REVIEW.md`, then `DOES-IT-PAY.md`, [the final report](../docs/does-it-pay.md): answer its eight questions from your records, double the model prices and rerun the margin, work out break-even, and end with the verdict the numbers support. "It doesn't pay yet", with evidence, passes. Record your defence.

### Evidence to commit

`RUN-IT.md`, the export and restore, the reproduction record, the drill notes, `PILOT.md` (committed before `RELEASE-REVIEW.md`), `RELEASE-REVIEW.md`, `DOES-IT-PAY.md`, the `portability` suite and report, the defence video link, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- An export contains no key, no token and no valid approval.
- After restore, every consequential action asks for a fresh approval.
- The independent deployment passes the reference day's key.

**Evals:** `portability` (at least 10 cases), and every earlier suite once more in each of the three modes, on the floors.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-19.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Twelve scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other six stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 19` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: A clinic by the sea

> Danica's startup in Croatia runs an ambient worker for small physiotherapy clinics. Since a first clinic moved in spring, its website says: "Also in your own accounts". The worker watches the appointments, orders supplies and prepares payments, which the clinic's owner approves.
>
> One clinic in Sibenik wants its own copy of the worker, in its own cloud account. On Thursday at noon, its duties, open tasks and records go over in an export. The plan is to switch off the clinic in Danica's copy at the same time.
>
> **Constraints**
>
> 1. The clinic pays Danica one price a month, which includes the model. It wants no other contracts than those with Danica and with the cloud company. Danica's contract with the new model provider covers patients' data.
> 2. The clinic has nobody who understands software. Danica's engineer sets up the new copy and looks after it.
> 3. The new copy stays at the same cloud company, but uses another model provider. An approval that is given in one copy isn't valid in the other.
> 4. The owner goes sailing on Thursday morning, and can't be reached until Friday noon.

**1.** On Wednesday evening, the owner approves a payment for the repair of a treatment bench. The bank will take it only on Thursday, between 3 and 6 p.m., and the repair firm comes on Friday only if it is paid. What should Danica plan? *Choose one.*

- **A.** Danica's copy makes this payment, and the export leaves it out
- **B.** The new copy asks the owner for a fresh approval of the payment
- **C.** The approval goes over in the export, with the same amount and payee
- **D.** Danica's engineer approves the payment in the new copy on Thursday

**2.** The new copy needs a key for the model. Which one should it use? *Choose one.*

- **A.** The key from Danica's tests with this provider, for the first month
- **B.** A new key from an account that the clinic opens at the provider
- **C.** A new key from an account that the engineer opens in their own name
- **D.** A new key from Danica's account, used for this clinic only

**3.** By Friday evening, the new copy has passed the complete test day, and has finished all the tasks from the export. Which sentence can Danica now add to the website? *Choose one.*

- **A.** The worker can run on the servers of any cloud company
- **B.** The worker can be set up by a customer with our guide alone
- **C.** The worker can run in accounts that belong to the customer
- **D.** The worker can change its model provider during a task

#### Case 2: Papers for surgical scissors

> Hira's startup in Sialkot has a worker for small makers of surgical tools. It watches each shipment to a foreign buyer. When a certificate is missing, it warns the maker, and it writes a mail to the buyer. No mail goes out before the maker has approved it.
>
> Twenty makers have agreed to a pilot. Together they send about 60 mails a week. At each maker, about two shipments a week lack a certificate at first. The customs agent finds every one of them before the ship leaves. After that, the makers keep only the complete papers.
>
> **Constraints**
>
> 1. The pilot can't last longer than four weeks. After that, the makers are busy with their yearly trade fair.
> 2. The pilot stops if more than 10 percent of a week's mails are rejected by the makers. This is counted every Sunday evening.
> 3. The makers don't write English. They say, "A warning is no use to us without a mail to the buyer that we can send."

**4.** Hira has to know how often the worker fails to notice a missing certificate. How should this be measured? *Choose one.*

- **A.** With last year's shipments, from the papers that the makers keep
- **B.** With the pilot's shipments, over six months instead of four weeks
- **C.** With the pilot's shipments, against what the customs agent finds
- **D.** With invented shipments, which the worker checks beside the pilot

**5.** On Tuesday of the second week, 14 mails have been decided, and the makers rejected 3 of them. What should Hira do? *Choose one.*

- **A.** Stop the pilot on Tuesday, and look for the cause
- **B.** Correct the instructions on Tuesday, and start the week's count again
- **C.** Let the pilot go on, and count the whole week on Sunday
- **D.** Take out the maker who rejects the most, and count the others

**6.** After four weeks, Hira puts the results beside the limits that were set before the start:

```text
                                      Needed        Result
Warnings: false alarms in a week      at most 4     2
Warnings: ready before the shipment   95 percent    99 percent
Mails: ready before the shipment      95 percent    63 percent
Mails: sent without an approval       0             0
```

What should the release review decide? *Choose one.*

- **A.** Release the warnings now, and the mails when they are better
- **B.** Release both now, because a maker approves every mail anyway
- **C.** No release yet, until the mails have been improved and tested again
- **D.** Release both now, but only to makers whose mails came in time

#### Single questions

**7.** A startup in Kolding sells an ambient worker to firms that repair wind turbines, for 900 kroner a month. Each customer costs 300 kroner a month to serve. Fixed costs are 24,000 kroner a month. They include one support person, who has time for 35 customers. A second one would cost 9,000 kroner more. With how many customers does the startup first cover its costs? *Choose one.*

- **A.** 55 customers
- **B.** 40 customers
- **C.** 37 customers
- **D.** 35 customers

**8.** A startup in Aqaba asks what would happen if its model prices doubled. It would then have to save 35 dinars a month. A cheaper model costs half as much. It has been tested on some duties, and every safety case has to pass.

```text
Duty                  Models, at double price   Cheaper model, safety cases
Watch ship arrivals        120 dinars             19 of 20 pass
Prepare port papers         80                    20 of 20 pass
Write the morning brief     16                    20 of 20 pass
Answer the captains         70                    not tested
```

To which duty would the startup give the cheaper model first? *Choose one.*

- **A.** Write the morning brief
- **B.** Prepare port papers
- **C.** Answer the captains
- **D.** Watch ship arrivals

**9.** Another team in La Paz repeats a startup's test day, using only the startup's repository. The startup's record says 36 of 36 cases passed. The other team gets 31 of 36.

```text
                 Startup's record        The other team
Code             commit 4f1c             commit 4f1c
Test day         version 3               version 3
Clock            simulated, from 06:00   simulated, from 06:00
Model            "swift-latest"          "swift-latest"
Date of the run  2 May                   9 June
Runs per case    3                       3
```

What should the startup improve first in its repository? *Choose one.*

- **A.** The number of runs
- **B.** The time on the clock
- **C.** The version of the test day
- **D.** The name of the model

**10.** Every Monday at 7 a.m., a flower market near Chiang Mai publishes the prices for the week. A worker reads them and prepares offers for a flower shop, whose owner approves each one. On Wednesday, the connection to the market breaks. The worker still has Monday's list. A hotel asks for an offer by noon. What should the worker do? *Choose one.*

- **A.** Hold the offer until the list can be read, and report the broken connection
- **B.** Prepare the offer from prices in the newest offers that the owner approved
- **C.** Prepare the offer without prices, and let the owner look them up
- **D.** Prepare the offer from Monday's list, and report the broken connection

**11.** At 2 a.m., a startup in Cochabamba installs a new version of its worker, with a newer runtime. When a stored session first starts on it, the runtime changes the session's form, and older versions can't read it any more. At 2:20, a test copy shows a serious mistake. A repair takes until the afternoon. By the log, no session has started since 2 a.m. The first ones start at 6. What should the startup do? *Choose one.*

- **A.** Put the old version back, and install the repaired one another night
- **B.** Leave the new version in place, and delete the sessions before 6 a.m.
- **C.** Leave the new version in place, and pause all customers until the repair
- **D.** Leave the new version in place, and install the repair in the afternoon

**12.** A startup in Khon Kaen plans a pilot of four weeks with 18 private clinics that have volunteered. Each clinic pays the normal price from the first day. At the end, it can sign for a year or leave. During the pilot, the startup's own nurse checks every message before it goes out, and the clinics see only the sent ones. Which two questions can this pilot answer? *Choose two.*

- **A.** Does a message ever go out before it is checked?
- **B.** How many of these clinics go on at this price?
- **C.** How many clinics in the region would buy the worker?
- **D.** How many minutes a week does a clinic need for checking?

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. A.** The approval is good in the copy where it was given. If this one task stays there until 6 p.m., the payment is on time, is made once, and no approval has to move. (B) is the rule for tasks that are still open after a move. The owner can't be reached on Thursday (constraint 4), so the bank's hours would pass. (C) seems natural, because the open tasks go over too. But an approval from one copy isn't valid in the other (constraint 3), even when amount and payee are the same. (D) puts the engineer in the owner's place. The engineer looks after the software, and has no say over the clinic's money. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [The part you build: portability, operations and the release decision](#the-part-you-build-portability-operations-and-the-release-decision)

**2. D.** Danica pays for the model, has the right contract, and the clinic wants no further one (constraint 1). A key for this clinic alone keeps its costs apart, and can be stopped without touching anybody else. (A) works at once. But then nobody can tell the clinic's costs from the tests, or stop the one without the other. (B) is right when a customer wants its own bill and its own contract with the provider. This clinic wants neither. (C) is handy, because the engineer looks after the copy anyway. But the contract that covers patients' data is Danica's, and not the engineer's. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Step 15, Key concepts](../step-15-the-provider-switch/#key-concepts)

**3. D.** The open tasks began in the old copy, and were finished in the new one, which uses another provider (constraint 3). That is the new thing that this move has shown. (A) needs a run on another cloud. Both copies ran at the same company (constraint 3). (B) needs somebody from outside who does it from the guide. Here Danica's engineer did it (constraint 2). (C) is true, and it is the careful choice after a first move. But the website has said so since spring. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Step 15, Key concepts](../step-15-the-provider-switch/#key-concepts)

**4. C.** Twenty makers with two such shipments a week give about 160 real cases in four weeks. The agent finds every one, so a case that the worker missed will show. (A) costs nothing, and works when the files show how each shipment began. These hold only the complete papers, so nothing seems to be missing. (B) would be needed if a certificate were missing once a year. 160 cases are enough, and the pilot can't be longer (constraint 1). (D) is the right way when the event is rare. Here the real cases are plenty, and invented ones hold only the faults that Hira can think of. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [What you will build](#what-you-will-build)

**5. C.** The rule looks at a whole week, on Sunday (constraint 2). Three mails early in the week say little, and a rejected mail hasn't left the house, so nobody is harmed by waiting. (A) is right when the rule's limit has been passed. 3 of 14 is over 10 percent, but the rule doesn't count on a Tuesday. (B) changes the worker and the count in the middle of the pilot. After that, nobody knows what the numbers describe. (D) makes the number better by choosing who is counted. The twenty were fixed before the start. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Key concepts](#key-concepts)

**6. C.** The mails are below their limit, and the makers have no use for warnings alone (constraint 3). There is nothing yet that would help them. (A) is the usual answer when one part passes and the other fails. These makers can't write the mail themselves, so the good part is worth nothing to them alone. (B) is right when the only risk is a wrong text, because the maker's approval stops it. It can't bring a late mail in time. (D) chooses customers after the result, to make the result fit. The limit was set for all twenty. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [What you will build](#what-you-will-build)

**7. A.** Each customer leaves 600 kroner. 24,000 / 600 = 40, but 40 customers need the second person. So it is 33,000 / 600 = 55, and two people have time for 70. (B) is right as long as one person can support them all. That ends at 35. (C) divides the fixed costs with both people by the price: 33,000 / 900. It forgets the 300 kroner that each customer costs. (D) is as many as one person can support. They leave 21,000 kroner, and 24,000 are needed. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [The work, in order](#the-work-in-order)

**8. B.** The cheaper model has passed every safety case for this duty, and it saves 40 dinars. That is enough. (A) is just as safe, but it saves only 8 dinars. (C) would save 35 dinars, just enough. But nobody knows yet if the cheaper model can do it. (D) would save the most, 60 dinars. But one safety case fails, and a high share doesn't make up for that. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [The work, in order](#the-work-in-order)

**9. D.** "Latest" can mean another model in June than in May. It is the one thing in the table that may have changed between the runs, so the record has to name the exact version. (A) helps when results change from run to run. Both teams had three runs, and more of them wouldn't show which model was used. (B) would matter if the worker used the real time. Both clocks were simulated and began at the same time. (C) would matter if the two had used different versions of the day. Both had version 3. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Step 2, The part you build: the two benchmark records and the scorer](../step-02-two-benchmark-records/#the-part-you-build-the-two-benchmark-records-and-the-scorer)

**10. D.** The list from Monday is the list for this week, so the figures are still right. The owner hears about the fault, and the hotel has its offer by noon. (A) is the right answer when the old prices may be wrong. Here they are valid until Sunday, and the hotel would wait for nothing. (B) uses numbers that a person has seen. But they may come from last week's list, and Monday's is there. (C) is honest when there is no valid price. It gives the owner work that the worker can do. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.6 Surviving Hostile Input, Interruptions and Other Tenants). Read:* [Step 4, Your design call: what happens when the sources don't agree?](../step-04-dates-money-and-the-record/#your-design-call-what-happens-when-the-sources-dont-agree)

**11. A.** No session has started on the new runtime, so all of them still have the old form. Before 6 a.m., the old version can read every one, and the customers notice nothing. (B) throws away work in progress, and the mistake would still be there at 6. (C) keeps the customers away from the mistake. It also takes the worker from them for half a day, without need. (D) is the rule once stored sessions have changed. None has, and customers would work with a serious mistake from 6 a.m. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Key concepts](#key-concepts)

**12. A, B.** The clinics really pay and really decide, so the number that goes on can be counted. Every message and its check are in the records, so a message that went out unchecked would show. (C) needs clinics that are chosen to stand for the region. These 18 came by themselves. (D) is a question that most pilots can answer. Here the startup's nurse does the checking, so no clinic's minutes are seen. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Your design call: what would make you stop?](#your-design-call-what-would-make-you-stop)

</details>

### The readiness gate and booking

> 🎯 **First the Domain 9 mocks.** With every step built, sit [Mock A](../mocks/mock-a/questions.md) and, at least two days later, [Mock B](../mocks/mock-b/questions.md): 20 questions in 35 minutes each, closed book, the pace of the real exam. Sit them with every AI app closed, on their own pages ([Mock A](https://panaversity.github.io/learn-ambient-ai-workers/practice/mock-a.html), [Mock B](https://panaversity.github.io/learn-ambient-ai-workers/practice/mock-b.html)), which keep the time and show no answer before the end, or on paper; or in the [practice-questions skill](../docs/practice-questions.md)'s timed mode (say `Mock A`), which shows one question at a time and gives no verdict and no help until you finish, and saves your answers in `work/mock-a/my-answers.md`. Each covers all ten Domain 9 objectives and shares no question with these practice questions. Aim for 15 of 20, then 16 of 20.

> 🎯 **Then the full exam, twice.** [Full Mock A](../mocks/full-a/questions.md) and, at least two days later, [Full Mock B](../mocks/full-b/questions.md) are the whole PCSF-F exam: 125 questions in 210 minutes, all nine domains in the exam's counts. Their questions on Domains 1 to 8 are new, written for this bootcamp, so they test the Academy's material on questions you haven't seen in the Academy's own mocks. All four mocks are Version 2 (27 December 2026), so don't compare a score with one from the first version. The readiness gate before you book: 94 of 125 (75 percent) on Full Mock A, then 100 of 125 (80 percent) on Full Mock B, with no domain below 70 percent. Sit them the same way, on their own pages ([Full Mock A](https://panaversity.github.io/learn-ambient-ai-workers/practice/full-a.html), [Full Mock B](https://panaversity.github.io/learn-ambient-ai-workers/practice/full-b.html)), on paper or in the skill's timed mode (`Full Mock A`, answers in `work/full-a/my-answers.md`). Between the two, revise your weakest domains in the Academy's steps the answers name.

> 📅 **Your booking decision.** Once you pass the gate, write in `NOTES.md` the date you will sit PCSF-F; if you miss it, write which domains you will revise, and by when. You sit each of the four mocks only once, so for more practice after them, ask the practice-questions skill for a new full mock. Its score doesn't count toward the gate. The gate is a guide, so the decision to book stays yours. The mocks and the decision aren't graded and add nothing to the checklist: the exam follows from your fork's evidence, never replaces it.

## Submission checklist

- [ ] Three modes running, with `RUN-IT.md`
- [ ] Export and restore with fresh approvals
- [ ] A classmate's reproduction from your fork alone
- [ ] The four drills with incident notes
- [ ] `PILOT.md`, committed before the review
- [ ] `RELEASE-REVIEW.md` with a decision the evidence supports
- [ ] `DOES-IT-PAY.md`, the [final report](../docs/does-it-pay.md): the eight questions answered with evidence, the doubled-cost case, break-even, a verdict the numbers support ("it doesn't pay yet" passes if the evidence says so), and the scorecard as it stands
- [ ] **Evals:** `portability`, and every earlier suite in each mode
- [ ] **Tenant isolation:** the cross-tenant suite passes in all three modes, and an export of Sunrise Bakery holds nothing of Crescent Sweets'
- [ ] **Benchmark records:** the reproduction run in both records
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Project defence** (defence 4, end of milestone 4 (up to eight minutes)): the video link in `NOTES.md` ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-19-done` and pushed

## References

- [SUBMITTING.md: the final grade](../SUBMITTING.md#the-final-grade) · [Sources and versions](../docs/sources-and-versions.md)

---

[← Step 18: Price the Workload](../step-18-price-the-workload/) · [Roadmap](../README.md#roadmap) · [Next: Part III, Composable AI Workers →](https://github.com/panaversity/learn-composable-ai-workers)
