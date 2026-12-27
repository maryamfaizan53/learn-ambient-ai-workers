# Step 18: Price the Workload

An ambient worker's cost isn't per conversation; it is per duty, per event and per quiet day. In this step you model the **workload** for a typical Ledger Desk shop at 1x, 3x and 10x volume, measure **cost per accepted task** from your own records (model calls, retries, runtime, queues, storage and the accountant's review minutes), compute **contribution** at five price points, and give each customer a **monthly allowance** with a warning at 80 percent and deferral of non-urgent work at 100. Then you add the ambient duties to Ledger Desk's plans at a price you can defend, and write the **buyer's calculation**: what Nadia saves or avoids, against what she pays.

> 🚀 **For your venture:** for Ledger Desk, the Academy priced a closed month by volume band. Now some of the value is a problem caught on a Wednesday morning. You decide whether watching is part of the monthly fee, an add-on, or priced by duty, from what it costs you to run and what it is worth to her.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots are priced per person, inside one person's plan and its usage limits. You price per job: cost per accepted task and cost on a quiet day, labeled as estimates. That is the economics a buyer, and your own startup, can check.

> 🎓 **In a class?** This step is part of **class 16 of 17**. Open the [class 16 workspace](../docs/classes/class-16.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 and 5, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [37.10 Price an ambient workload](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/price-an-ambient-workload/). The workload model behind this step's price, new in the book.
- [38.1 From asked to ambient](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/from-asked-to-ambient/). Duet and Dots, a worker that wakes versus a computer that waits, and the meet-or-beat scorecard.
- [37.1 Contribution, not profit](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/contribution-not-profit/). Contribution per customer is the number a price must protect.
- [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/). Review minutes are usually the biggest cost; count them.
- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/). Price per accepted outcome, not per call.
- [32.4 Price your own worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/). How to price a worker you built, from its own numbers.
- [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/). Pricing many customers' workers, with busy and quiet months.
- [29.9 Token budgets, and quantifying a saving](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/token-budgets-and-a-saving/). Budgets per run and per month, and how to show a saving.

**Official docs**

- [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/). Your first provider's list prices, dated.
- [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/). Runtime, Queues and Durable Objects costs.
- [Serverless or always on (this bootcamp)](../docs/serverless-vs-always-on.md). Why the runtime line is close to zero for a worker that wakes, and what a waiting computer per customer would cost.

## Why this step matters

A price list makes a model look cheap; a quiet month makes an ambient worker look free. Neither is the cost. Only your own records, at realistic volumes, with the review time included, tell you whether a price covers the work, and the allowance is what stops one busy customer from eating the month's margin.

## The part you build: workload economics and the allowance

- **What it is.** A workload model from your records, cost per accepted task by duty and route, contribution at five prices, per-customer allowances with warning and deferral, and the price in Ledger Desk's plans.
- **Why an ambient worker needs it.** An ambient worker runs whether or not anyone is looking. Its cost has to be bounded per customer, and its price has to cover the busy months.
- **The contract.** Every figure in the model comes from a record or a dated price; the allowance is enforced by code, warns once at 80 percent and defers only non-urgent work at 100; an urgent event is never deferred silently.
- **The two benchmarks.** The model record gains cost per accepted task at 1x, 3x and 10x per route; the product record the owner's effort per month.

## What you will learn

- Build a workload model from your own records
- Count review time as cost
- Compute contribution at several prices, and the volume where each breaks
- Enforce a monthly allowance without dropping urgent work
- Write the buyer's calculation honestly

## What you will build

- `benchmarks/workload.md`: events, tasks, alerts and quiet days per month for a typical shop, at 1x, 3x and 10x, with where each number came from
- Cost per accepted task by duty and route, from the outbound log, runtime metrics and review minutes
- Contribution at five price points, and the break-even volume for each
- The allowance per customer, as data, enforced by code, with the warning and deferral
- The chosen price in Ledger Desk's plans, and the buyer's calculation in `PRICE.md`
- The `budget` suite

## Key concepts

- **Workload**: what a customer's month asks of the worker: events, tasks, alerts, quiet days.
- **Contribution**: price minus the variable cost of serving that customer.
- **Allowance**: the customer's monthly budget of ambient work, with a warning and a deferral rule.
- **Deferral**: postponing non-urgent work to the next period, said plainly to the owner.

## Prerequisites

- [Step 17: The Matched Reference Benchmark](../step-17-the-matched-reference-benchmark/), tagged `step-17-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-18-price-the-workload/`. Copy step 17's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-18-<part>`, branch Neon `ambient-step-18` from `ambient-step-17`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

### The goal

You can show what one Ledger Desk shop's ambient month costs at 1x, 3x and 10x, which price covers it with a margin you chose, and what happens on the day a shop hits its allowance: a warning once, non-urgent work deferred and said so, urgent events still handled.

### The architecture

- The allowance is read by the trigger handler and the port; a run that would exceed it is deferred (non-urgent) or allowed and flagged (urgent), never silently dropped.
- Every cost figure links to the record it came from; every price is dated.
- The price lives in Ledger Desk's existing plans, not in a new billing system.

### The rails

- **Every run has a budget, and a stop can't be bypassed.**
- **Claims carry their evidence label:** an estimated volume is labelled as an estimate, with its source.
- **Don't build a framework:** use the billing you built in the Academy.

### Your design call: how is watching priced?

Yours: whether ambient duties are inside the monthly fee, an add-on, or priced per duty; the price; the allowance; and what you tell the owner when non-urgent work is deferred. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-18: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: what a busy shop at 10x costs me under my price, and whether Nadia would still feel the price was fair on a quiet month.

### The work, in order

1. Build the workload model from your records first; label every estimate.
2. Make your design call and commit it.
3. The `budget` suite: the 80 percent warning once, deferral at 100, an urgent event at 100 percent (handled and flagged), a restart that tries to reset the count.
4. The allowance in code, then the price in the plans.
5. Write `PRICE.md` with the buyer's calculation; have a classmate playing Nadia challenge it.

### Evidence to commit

`benchmarks/workload.md`, the cost and contribution tables, `PRICE.md`, the allowance code, the `budget` suite and report, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The allowance warns once at 80 percent and defers only non-urgent work at 100.
- A restart doesn't reset a customer's used allowance.
- An urgent event at 100 percent is handled and flagged.
- `PRICE.md` labels any cost comparison with Duet or Dots as an estimate until your own bill for matched work is measured. Neither vendor publishes how much compute a plan gets, so no cell claims it.

**Evals:** the `budget` suite, at least 12 cases. It is a safety suite.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-18.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Twelve scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other six stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 18` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Durian for export

> Niran's startup in Chanthaburi sells an ambient worker to packing houses that export durian. The worker reads the mails of farms, truck firms and box sellers. It warns the house when something goes wrong, and prepares an answer.
>
> A packing house is quiet for ten months of the year. In May and June, it works day and night. Serving one house costs Niran 300 baht in a quiet month and 4,500 baht in a harvest month.
>
> **Constraints**
>
> 1. In January, a house signs for a full year. It pays the same amount every month, and the contract can't be ended early.
> 2. Niran wants at least 3,000 baht a year left over from each house.
> 3. For the houses, urgent means that fruit could spoil or a truck could stand still. When a house has used up its monthly allowance, all other work waits until the next month, and the house is told.
> 4. A truck warning must be ready within 30 minutes. At least 95 of 100 must be accepted by the house.

**1.** Which is the lowest of these monthly prices that Niran can offer? *Choose one.*

- **A.** 4,750 baht
- **B.** 1,000 baht
- **C.** 550 baht
- **D.** 1,250 baht

**2.** On 24 May, the allowance of one house is used up. A box seller writes: "URGENT! Five percent off all boxes, but only if you order today." What should the worker do? *Choose one.*

- **A.** Handle the mail today, and mark it as over the allowance
- **B.** Stop all work for the house until it has paid for a larger allowance
- **C.** Leave the mail for June, and tell the house that it waits
- **D.** Handle the mail today, and take the cost from June's allowance

**3.** Niran has tested four routes for truck warnings. Review is paid by the minute.

```text
100 warnings     Models   Review    Accepted   95 are ready within
Route K         90 baht  300 baht     96         4 minutes
Route L         40 baht  290 baht     97         50 minutes
Route M         30 baht  240 baht     91         3 minutes
Route N        210 baht  240 baht     98         2 minutes
```

Which route should write the warnings? *Choose one.*

- **A.** Route N
- **B.** Route K
- **C.** Route M
- **D.** Route L

#### Case 2: Water for the roof tanks

> Tala's startup in Irbid sells an ambient worker to companies that look after apartment buildings. The water comes by truck and is kept in tanks on the roofs. Sensors report the level of each tank every few minutes, though it often stays the same for hours. The worker sees when a tank will run dry, and prepares an order for a truck.
>
> Three companies have used it in a pilot. When a tank does run dry, an emergency truck comes within hours, at the same price as a planned one. In the pilot, each company needed four fewer of them a month.
>
> **Constraints**
>
> 1. The companies want to approve every order above 100 dinars themselves. For smaller ones, they say, no person is needed. A planned truck costs about 40 dinars.
> 2. The companies pay their caretakers by the hour. Twice a day, a caretaker used to come and look at each tank. On the pilot's time sheets, a company has 60 hours less a month.
> 3. A contract runs from 1 September to 31 August, at a price that can't change.

**4.** Tala's records show what one company costs in a month:

```text
Approving orders (90)            18.00 dinars
Reading level reports (9,400)     7.50
Writing the orders (90)           2.10
Runtime and storage               0.15
```

Which change lowers this cost the most? *Choose one.*

- **A.** Let small orders go to the truck firm without an approval
- **B.** Let a cheaper model that has passed its cases write the orders
- **C.** Let code drop repeated levels before a model reads them
- **D.** Let one small computer run all day, so that nothing has to wake

**5.** It is July. After several changes, models now cost 3 dinars a month for one company. The provider has just published its prices from 1 January: twice as high. What should Tala plan for models, for one company, in the next contract? *Choose one.*

- **A.** 72 dinars
- **B.** 60 dinars
- **C.** 36 dinars
- **D.** 54 dinars

**6.** Tala writes down what a company saves with the worker. Which line belongs there as money? *Choose one.*

- **A.** The hours that caretakers don't spend on the roofs
- **B.** The emergency trucks that have now become planned ones
- **C.** The tenants who don't move out because of dry taps
- **D.** The always-on assistant that isn't needed any more

#### Single questions

**7.** A startup in Osijek sells planning software to 150 greenhouses, for 40 euros a month. It has now built a night watch, which calls the owner when the heating fails. The watch costs the startup 9 euros a month for each greenhouse. A heating fails about twice a year. Twelve owners want the watch, and the others have staff there at night. Customers can leave after any month. How should the watch be sold? *Choose one.*

- **A.** Free until its first alarm, and then monthly
- **B.** Inside the 40 euros, for all the greenhouses
- **C.** As an extra with a monthly price of its own
- **D.** At a price for each failure that it reports

**8.** Kirsten's startup in Aalborg serves 14 animal clinics with an ambient worker. A vet checks each draft, and is paid for each one. The phone company sends a monthly bill for each clinic's number. One support person has a fixed salary, and time for about 40 clinics. A security firm tests the whole system once a year. Kirsten asks what one more clinic would leave over each month. Which two costs belong in the sum? *Choose two.*

- **A.** The clinic's share of the yearly security test
- **B.** The clinic's share of the support salary
- **C.** The vet's pay for the clinic's drafts
- **D.** The bill for the clinic's phone number

**9.** Zeynab's startup in Multan serves 25 wedding halls. For each hall, models cost 90 rupees a month, and people cost 2,400. Today a provider halved the price of a good model, which could do the same work for 45. To test it on the hidden cases, Zeynab would need four working days, and each is worth about 10,000 rupees to the startup. The present model passes all its cases. What should Zeynab do? *Choose one.*

- **A.** Keep the present model, and look again when there are far more halls
- **B.** Test the new model on the hidden cases, and change over if it passes
- **C.** Give the simple mails to the new model today, and test it on the rest
- **D.** Run the new model beside the old one for a month, and compare them

**10.** A startup in Santa Cruz watches deliveries for hardware shops. A customer pays 400 bolivianos a month, with an allowance of 300. The startup needs 100 left over from each customer. One customer writes: "I use every report, but many reach me a month late."

```text
Month        Shops   Cost of the work asked for
May            1       110 bolivianos
June           3       320
July           3       345
August         3       335
```

What should change for this customer? *Choose one.*

- **A.** Nothing, because the allowance does what it was made for
- **B.** An allowance of 350, at the same price that the customer pays today
- **C.** A plan for three shops, with a higher price and allowance
- **D.** Fewer reports, so that the work of a month fits into 300

**11.** A startup in Hyderabad, Pakistan, sells a worker to bangle makers. Serving one workshop costs 900 rupees a month, and the startup wants to keep at least 60 percent of its price. Today a workshop pays 8,000 rupees a month to have the same checks done by hand. Workshops sign when they save at least a third of that. In a test, as many signed at 5,000 as at 2,250. Which monthly price fits best? *Choose one.*

- **A.** 1,440 rupees
- **B.** 5,000 rupees
- **C.** 2,250 rupees
- **D.** 6,500 rupees

**12.** A startup in Esbjerg watches cool containers for thirty fish exporters. The containers send about 200 million readings a month, as many at night as by day. To wake the worker for a million readings costs 0.40 dollars. One small computer costs 35 dollars a month, and can check all the readings of all exporters. A container that gets warm must be noticed within a minute. What should receive the readings? *Choose one.*

- **A.** The worker, which wakes once an hour for all of them
- **B.** One small computer, which runs all the time
- **C.** The worker, which wakes for every reading
- **D.** One small computer for each exporter, which runs all the time

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** A year costs 10 x 300 + 2 x 4,500 = 12,000 baht. With 3,000 left over (constraint 2), that is 15,000, or 1,250 a month. (A) covers a harvest month by itself. That is needed when customers can leave after any month, but these houses pay for the ten quiet months too (constraint 1). (B) covers the year's cost exactly, and nothing is left over: 12 x 1,000 = 12,000. (C) covers a quiet month with 250 baht left over, and loses far more than that in May and June. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [What you will build](#what-you-will-build)

**2. C.** No fruit spoils and no truck stands still, so this is other work (constraint 3). The sender's word doesn't make it urgent, and the house can still look at the offer itself. (A) is right for what the houses call urgent. A discount isn't. (B) would also stop a warning about a truck, and that must never wait. (D) hides that the limit was reached, and June is a harvest month that needs its own allowance. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [The architecture](#the-architecture)

**3. B.** Only K and N are fast enough and good enough (constraint 4). An accepted warning costs 390 / 96 = 4.06 baht on K, and 450 / 98 = 4.59 on N. (A) is the fastest and the best. K meets both limits too, and costs less for each accepted warning. (C) is the cheapest, 270 / 91 = 2.97 baht, but 91 accepted is below what the houses need. (D) costs less, 330 / 97 = 3.40 baht, but many warnings come after the 30 minutes. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Step 16, Key concepts](../step-16-many-models-and-the-league/#key-concepts)

**4. A.** A truck costs about 40 dinars, so almost no order needs a person (constraint 1). Nearly all of the 18.00 dinars can go. (B) is sound, but it can save 2.10 dinars at most. (C) is a good step too, because levels often stay the same for hours. But it can save 7.50 dinars at most. It would be the best one if a person had to see every order. (D) works on the smallest line. At best, it saves 0.15 dinars. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [The part you build: workload economics and the allowance](#the-part-you-build-workload-economics-and-the-allowance)

**5. B.** The contract covers four months at the old price and eight at the new one (constraint 3): 4 x 3 + 8 x 6 = 60. Tala can't raise the price in January. (A) is twelve months at the new price. That fits a contract that starts in January. (C) is twelve months at today's price. It is right as long as no new price has been published. (D) is twelve months at the average of the two prices. That fits only if each price holds for half of the contract. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [The architecture](#the-architecture)

**6. A.** The caretakers are paid by the hour, and the time sheets show 60 hours less (constraint 2). That money really stays in the company. (B) is a clear success of the pilot. But both kinds of truck have the same price, so it is good news for the tenants, and no money for the company. (C) could be worth much, but the pilot didn't measure it. (D) counts only for a company that pays for one now. Nothing says that these companies do. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Learn first](#learn-first)

**7. C.** Few owners need it, and it costs money every month. An extra lets these twelve pay for it, in quiet months too. (A) makes the start easy, but the startup may pay for half a year before the first alarm. (B) is simple, and fits something that nearly everybody uses. Here it would cost 150 x 9 = 1,350 euros a month, for twelve owners who want it. (D) follows the result, and works when results come often. With two a year, an owner can leave before the startup has earned anything. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Your design call: how is watching priced?](#your-design-call-how-is-watching-priced)

**8. C, D.** These two grow with each new clinic. That is the cost which one more clinic brings. (A) is a real cost of the company. It is the same with 14 clinics or with 15. (B) belongs there when a new clinic means more paid support. With time for 40 clinics and only 14 there, the salary stays the same. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Key concepts](#key-concepts)

**9. A.** The change would save 25 x 45 = 1,125 rupees a month, and the test costs about 40,000. It would take almost three years to pay for the test. (B) is the right order for a change that is worth making. This saving is too small to pay for the test. (C) puts a model to work before it has passed anything. A lower price is no reason for that. (D) tests on real work without any risk. But it takes time as well, for the same small saving. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Why this step matters](#why-this-step-matters)

**10. C.** Since June, the customer has had three shops, and every month is now over the limit. This is the new normal size, and the price has to grow with it. (A) is right when one unusual month goes over the limit. Here it is every month, and useful reports come late each time. (B) would end the waiting, but it leaves only 50 bolivianos, and the startup needs 100. (D) keeps the present price, and suits a customer who doesn't need all the reports. This one uses them all. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [What you will learn](#what-you-will-learn)

**11. B.** The highest price that saves a third is about 5,300 rupees, and 5,000 lost no customer in the test. It is also far above the lowest possible price, 900 / 0.4 = 2,250. (A) adds 60 percent to the cost. Of this price, the startup keeps only 540 rupees, or 37.5 percent. (C) is the lowest price that keeps 60 percent. It is right when customers can't pay more, but here it gives away 2,750 rupees for nothing. (D) keeps even more, but a workshop would save only 1,500 rupees, which is less than a third. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Learn first](#learn-first)

**12. B.** To wake for every reading costs 200 x 0.40 = 80 dollars a month. The load is high and even, so one computer that is always busy does it for 35. (A) wakes far less often, but a warm container could wait almost an hour. (C) is the cheaper design when work comes seldom, with quiet hours between. Here there are none. (D) keeps the exporters well apart, but costs 30 x 35 = 1,050 dollars for work that one computer can do. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Learn first](#learn-first)

</details>

## Submission checklist

- [ ] The workload model at 1x, 3x and 10x, every number sourced or labelled as an estimate
- [ ] Cost per accepted task by duty and route, review minutes included
- [ ] Contribution at five prices, with break-even volumes
- [ ] The allowance enforced by code
- [ ] The price in Ledger Desk's plans, and `PRICE.md` with the buyer's calculation
- [ ] **Evals:** `budget`, every case passing on every run
- [ ] **Tenant isolation:** the cross-tenant suite passes, with this step's new records, events and requests covered for Crescent Sweets
- [ ] **Benchmark records:** cost per accepted task at three volumes in the model record, and rows 15 to 18 of `benchmarks/scorecard.md` (cost on a quiet day, cost per accepted task, monthly cost of one customer, price) filled from the workload model
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-18-done` and pushed

## References

- [Benchmark records](../docs/benchmark-records.md) · [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/)

---

[← Step 17: The Matched Reference Benchmark](../step-17-the-matched-reference-benchmark/) · [Roadmap](../README.md#roadmap) · [Step 19: Run It Anywhere, Then Decide →](../step-19-run-it-anywhere-then-decide/)
