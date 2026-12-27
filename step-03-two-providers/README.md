# Step 03: Two Providers Behind One Port

The model will change; the worker shouldn't. In this step you build the **model port**: the one module in `src/models/` that talks to a model, with Workers AI as your first provider and one independent provider through AI Gateway as your second. You pin exact model IDs in a **provider catalog**, and you **qualify** each model for each duty before it is allowed to run it: does it call Ledger Desk's tools with the right arguments, return a structured result that parses, and copy amounts and dates without changing them? A model that fails qualification for a duty never runs that duty, whatever it costs.

> 🚀 **For your venture:** for Ledger Desk, the categorizing worker you built in the Academy may already route cheap work to a cheap model. Now every duty gets the same treatment, with evidence: Nadia's morning brief might run on a small model, but the bills duty only runs on a model that has shown it copies 84,000 as 84,000.

> 🏁 **Meet or beat Duet and Dots:** Duet runs only Claude, and Dots runs only OpenAI's models. Your worker has two independent providers from the first week, so the company, not a vendor, chooses its model. Neither product gives a company that choice.

> 🎓 **In a class?** This step is part of **class 2 of 17**, with step 2. Open the [class 2 workspace](../docs/classes/class-02.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [39.2 The model port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/the-model-port/). One port for every model call: policy, capability, then cost.
- [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/). Routing by policy, capability and cost, in that order.
- [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/). Why the model line decides the margin, and so why each duty's model has to be chosen on evidence.
- [29.3 Tiers: quality, latency and cost](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/tiers/). How to place candidate models on quality, latency and cost before you qualify them.
- [25.7 Structured outputs: a schema on the response](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/structured-outputs/). A schema on the response.
- [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/). The port returns only results that have passed their schema.
- [31.1 A smarter model is not a better worker](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/a-smarter-model-is-not-a-better-worker/). Why a stronger model doesn't make a better worker on its own, and what does.

> 📖 *Model-Independent AI Workers* is new in the book: if a link to it above doesn't open yet, [The ambient worker](../docs/ambient-worker.md#keep-the-worker-change-the-model-the-switch) is your reading.

**Official docs**

- [Workers AI models](https://developers.cloudflare.com/workers-ai/models/). The model IDs and which support function calling.
- [Pi AI models](https://developers.cloudflare.com/agents/models/pi-ai/). How Pi reaches models on Workers AI and, through AI Gateway, other providers; the gateway holds the credential.
- [AI Gateway](https://developers.cloudflare.com/ai-gateway/). Logs, limits and the credential for your second provider.
- [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/). Prices per million tokens, dated in your catalog.

## Why this step matters

If model calls are spread across the code, changing the model means changing the product. If they all pass through one small port, changing the model is a configuration change you can test. Qualification is the other half: models differ most in the boring places (a date reformatted, a tool argument dropped, a number rounded), and those are exactly the places a bookkeeping worker can't afford.

## The part you build: the model port

- **What it is.** `src/models/`: a provider catalog (provider, model ID, version or date, prices, capabilities, the date checked), one adapter per provider, a qualification record per model per duty, and an outbound request log.
- **Why an ambient worker needs it.** Ambient work runs often and unattended. The model behind each duty has to be chosen on evidence, logged on every call, and replaceable without touching the duty.
- **The contract.** The rest of the worker calls the port with a duty, a tenant and a request; the port returns a result that has passed its Zod schema, or a typed refusal. The port records provider, model ID, tokens, latency, cost and the request ID for every call.
- **The two benchmarks.** The model record gets its first real rows: each candidate model on the `qualification` suite, with cost per accepted case.

## What you will learn

- Keep every model call behind one module, and prove it with a check
- Pin model IDs and date every price
- Qualify a model per duty on tool arguments, structured output, amounts and dates
- Log every outbound model request with its tenant and cost
- Reach a second provider through AI Gateway without putting its key in your code

## What you will build

- `src/models/`: the port, the catalog, a Workers AI adapter and an AI Gateway adapter for your second provider
- The outbound request log in Neon (tenant, duty, provider, model ID, request ID, tokens, cost, time), written by the port alone
- The `qualification` suite and a qualification record per candidate model per duty
- Every duty's run reaching its model only through the port, on either provider by configuration

## Key concepts

- **Model port**: the only code that talks to a model.
- **Provider catalog**: the dated list of providers and exact model IDs you may use, with prices and capabilities.
- **Qualification**: evidence that a model does a duty's mechanical parts correctly, before it is allowed to run that duty.
- **Outbound request log**: a record of every request that left for a model provider, with what was sent where; it is how you prove a prohibited provider got nothing (step 15).
- **Cost per accepted case**: all variable cost of the runs, failed ones included, divided by the cases that passed.

## Prerequisites

- [Step 02: Two Benchmark Records](../step-02-two-benchmark-records/), tagged `step-02-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-03-two-providers/`. Copy step 2's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-03-<part>`, branch Neon `ambient-step-03` from `ambient-step-02`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

### The goal

Every model call in the worker goes through `src/models/`, the architecture check proves it, and each duty runs on either provider by changing configuration only. For every candidate model you can show which duties it qualified for, on which cases, at what cost.

### The architecture

- `src/models/catalog.ts` (Zod-checked): provider, model ID, version or release date, input and output price per million tokens, the capabilities the docs claim, and the date you checked; claims labelled documented.
- One adapter per provider behind one interface. The second provider is reached through AI Gateway, which holds its credential; no provider key is in the Worker's code or `cloudflare.config.ts`.
- `src/models/qualify.ts` runs the `qualification` suite for a model and a duty and writes a qualification record; the route for a duty may only name a model with a passing record.
- The outbound request log is written by the port before the request leaves and completed when it returns, so a crash leaves a trace.
- `scripts/check-architecture.sh` fails on any import of a model client, the `AI` binding or a provider SDK outside `src/models/`.

### The rails

- **Only the model port talks to a model.** Never change the rule and the code it governs in the same change.
- **The model proposes; code checks.** Qualification checks amounts and dates by code, not by asking a model.
- **Every run has a budget,** now per provider as well.
- **Spending limits before the first call** on both providers.

### Your design call: what must a model show before it may run a duty?

Yours: the qualification rule per duty (which cases, how many runs, what counts as a pass), and which duties a model that fails one mechanical case may still run. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-03: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which mechanical failure would be invisible to Nadia until it cost her money, and whether my rule would catch it.

### The work, in order

1. Make your design call and commit it.
2. The catalog, with every fact checked against the live docs and dated. Check two facts yourself.
3. The `qualification` suite first: cases for tool arguments, structured output, copying amounts and dates exactly, and refusing when a source is missing.
4. The port, the two adapters and the outbound log, with tests from recorded answers.
5. Move every remaining model call into the port and tighten the architecture check.
6. Qualify at least two models per provider for the bills duty and the morning brief, live, within a budget you approve. Record the results.

### Evidence to commit

`src/models/`, the catalog, the qualification records, the outbound log's schema, the `qualification` suite and its report, the model record's new rows, `run.md` and `trace.png` for one run on each provider, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The port rejects a result that fails its schema and returns a typed refusal.
- A duty whose route names an unqualified model refuses to run.
- Every call leaves a row in the outbound request log, including a call that times out.
- The architecture check fails on a model import outside `src/models/`.

**Evals:** the `qualification` suite, at least 20 cases per duty, run at the k your rule sets on every candidate model; scored by code. Amount and date cases are safety cases: one wrong copy fails the model for that duty.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-03.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Twelve scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other six stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 3` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Windows cut in Lodz

> Szybka Rama builds a worker for window makers in Poland. At Marta's workshop in Lodz it has two duties. One sorts each mail into orders, questions and complaints, and passes on any size in the text to the saw. The other reads the width and height from a drawing and sends them to the saw.
>
> All model calls go through one port. It uses provider A today. Provider B is cheaper, and its models have passed the tests for both duties. Many drawings arrive as crooked photos, and every model reads more sizes wrongly on those. A developer has found PhotoLine, a free library that straightens them. PhotoLine measures the edges of the paper and turns the photo by simple geometry, inside the worker.
>
> **Constraints**
>
> 1. A drawing shows the address of a home. Marta's contract allows drawings, and anything made from them, at provider A only.
> 2. Nobody looks at a size between the worker and the saw. A window with a wrong size is thrown away.
> 3. An order must be read by the end of the next working day. Provider A has never been down for more than three hours.

**1.** On Monday at 10:00, provider A stops answering. Three drawings that came in this morning are waiting. What should the port do? *Choose one.*

- **A.** Return them to Marta, to be read by hand
- **B.** Send them to provider B, and log the change
- **C.** Cut off the addresses, and use provider B
- **D.** Keep them, and try provider A again later

**2.** A small model of provider A costs a tenth of the present one. In the tests it put all 60 mails into the right group. It made two mistakes: once in a drawing and once in a mail, it read 1,248 mm as 1,284 mm. What may it run? *Choose one.*

- **A.** The sorting of mails, but not the reading of drawings
- **B.** Neither duty, until it copies every size correctly
- **C.** Both duties, with code that refuses impossible sizes
- **D.** Both duties, with every tenth size read a second time

**3.** The developer wants to use PhotoLine for the drawings. Where should the worker call it? *Choose one.*

- **A.** In a small service beside the worker
- **B.** Nowhere, as models can turn photos
- **C.** In the code that receives the photo
- **D.** In the port, with a row in its log

#### Case 2: Roses for February

> Bustani Post builds a worker for rose farms near Naivasha. In the evening, buyers in Europe send their orders by mail. At night the worker turns each mail into one line of the packing list, with the colour, the length and the number of stems. The packers start at 05:00 and need the whole list.
>
> Each duty names one exact model version, and a model may run a duty only after it has passed the duty's tests. A full test takes two weeks. One version from provider A has read the orders since August.
>
> **Constraints**
>
> 1. The night's work starts at 22:00. There are 420 mails, read one after the other. All must be read by 04:00, so that buyers can still answer questions.
> 2. From 1 to 14 February, nothing in the worker may change. The farms earn a third of their year in these two weeks.
> 3. Each buyer has signed a standing order. Its number of stems counts if a mail gives none. Buyers answer other questions within the hour, also at night. A guessed number has once cost a farm its best customer.

**4.** One buyer writes: "Red, 60 cm, for Friday please." The model's answer has no number of stems, so the port refuses it. Where should the worker get the number? *Choose one.*

- **A.** From the last order that the buyer has sent
- **B.** From the buyer, by a question in the night
- **C.** From the model, by sending back the error
- **D.** From the standing order in the farm's records

**5.** Four models have passed the tests for reading orders:

```text
Model   Seconds for one mail   Cost of one accepted line
P       8                      5 cents
Q       25                     3 cents
R       45                     2 cents
S       55                     1 cent
```

Which model should read the orders at night? *Choose one.*

- **A.** Model R
- **B.** Model Q
- **C.** Model S
- **D.** Model P

**6.** On 20 January, provider A writes that the version in use will be switched off on 25 February. A newer version is ready, but not tested here. Provider B's model has passed the tests, but costs twice as much. What should the team do? *Choose one.*

- **A.** Test the newer version now, and change on 15 February
- **B.** Wait until 14 February is over, then test and change
- **C.** Test the newer version now, and change after the test
- **D.** Change to provider B's model by the end of January

#### Single questions

**7.** A startup in Porto plans trips for taxi firms with a model from North AI. Last month North AI was down for five hours, and no trip was planned. The team wants a route for such hours. All four of these have passed the tests:

```text
Route   Model                      Who runs it                      1,000 trips
1       North AI's largest model   North AI                         $9
2       North AI's present model   Easy API, which passes each      $6
                                   call on to North AI
3       an open model              East Cloud                       $7
4       West Lab's model           West Lab                         $12
```

Which two routes would have helped? *Choose two.*

- **A.** Route 2, at 6 dollars
- **B.** Route 4, at 12 dollars
- **C.** Route 1, at 9 dollars
- **D.** Route 3, at 7 dollars

**8.** A startup in Takoradi matches delivery slips to orders for cocoa warehouses. A scanner reads the printed code on each slip, and twelve lines of code find the order. This has worked for all 5,000 slips so far. The team now chooses a tested model for each duty. A small one passes the tests for the slips and would cost 2 dollars a month. How should the slips be matched? *Choose one.*

- **A.** By the code, with the model as a check on it
- **B.** By the small model, as it passed the tests
- **C.** By the model, with the code as a check on it
- **D.** By the twelve lines of code, with no model

**9.** A startup in Hanoi reads booking mails for river cruises. It can use two providers. Some dates come out wrong. Each customer's country is stored in the account.

```text
Customer   In the mail       Provider A   Provider B
Paris      4/5/2027          2027-05-04   2027-05-04
Boston     4/5/2027          2027-05-04   2027-05-04
Boston     April 5, 2027     2027-04-05   2027-04-05

In Boston, people write the month first.
```

Where should the team correct this? *Choose one.*

- **A.** In provider B's adapter, by turning dates round
- **B.** In the schema, by allowing one date format only
- **C.** In the duty, by using the customer's country
- **D.** In the route, by naming a stronger model

**10.** A startup in Poznan reads claims for a bicycle insurer. Two models have passed the tests. Yesterday the price of model K fell by half. For 100 claims, the figures are now:

```text
Model      Calls   Checking by a person   Accepted
K          $5      $6                     80
L (used)   $8      $4                     90
```

What should the team do? *Choose one.*

- **A.** Test K once more, and then change to it
- **B.** Stay with L, and note K's new price
- **C.** Give half of the claims to each model
- **D.** Change to K, which has the lower total

**11.** A startup in Iquitos tests a model on fuel bills of river boats. It has 14 of 20 cases right. A stronger model costs five times as much. The team's notes on the 20 cases:

```text
Cases              Pages of the bill   Input tokens   Total
14 right cases     1                   about 900      correct
cases 3, 7, 8      2                   about 900      missing
cases 12, 15, 19   2                   about 900      missing
```

What should the team do next? *Choose one.*

- **A.** Keep the model for bills of one page only
- **B.** Test the stronger model on the 20 cases
- **C.** Tell the model to look at every page
- **D.** Repair the tool that passes on the pages

**12.** A startup in Tamale still calls models from four places in its code. Moving one place into its port takes a day. The port can refuse a provider for one customer. Tomorrow a contract with Volta Foods starts, and it forbids provider B for all of Volta's papers. Only today is left.

```text
Place in the code      Provider   Sends                        Calls a day
sort incoming mails    A          mails of all customers       900
translate public menus B          public menus                 400
read delivery notes    B          notes of all customers       30
write sales reports    A          the startup's own sales      12
```

Which place should move today? *Choose one.*

- **A.** Read delivery notes
- **B.** Write sales reports
- **C.** Sort incoming mails
- **D.** Translate public menus

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** The contract leaves only provider A (constraint 1), and the orders have time until Tuesday evening (constraint 3). (A) would be right if an order were due before provider A could be back. (B) is what a second provider is for. This customer's contract forbids it for drawings. (C) removes the address, but a cut drawing is still made from the drawing, and the contract covers that too. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Learn first](#learn-first)

**2. B.** Both duties pass sizes on to the saw, and nobody sees a wrong one before it is cut (constraint 2). (A) is right when sorting copies no number. This duty also passes on the sizes that customers write in their mails. (C) catches a size of 12 metres. But 1,284 mm is a normal size, so it would pass. (D) would find one mistake in ten at best. The other windows are already cut. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Key concepts](#key-concepts)

**3. C.** The port is for calls to models. PhotoLine is ordinary code, and no photo leaves the worker. (A) suits a program that the worker can't run. This one runs inside it. (B) would save a library, but the models make more mistakes on crooked photos. (D) is right for a library that sends the photo to a model behind the scenes. This one sends nothing. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [The part you build: the model port](#the-part-you-build-the-model-port)

**4. D.** The buyer has signed that the standing order counts when a mail gives no number (constraint 3). So the worker looks it up, and nobody has to guess or ask. (A) may come close, but it is a guess. Nobody has agreed that the last order counts. (B) is right for something that no record answers. The buyer has answered this one in advance. (C) helps when the model has missed something that is in the text. Here it isn't there. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [The rails](#the-rails)

**5. A.** From 22:00 to 04:00 there are 21,600 seconds for 420 mails, about 51 each. R is the cheapest model that fits, and it is ready at 03:15. (B) would be safe too, but it costs half as much again as R, and R is ready in time. (C) needs 23,100 seconds and ends at 04:25. That is before the packers start, but too late for the last answers from buyers. (D) is the fastest, but nobody waits for a single line at night. It costs more than twice as much as R. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Learn first](#learn-first)

**6. A.** The test ends on 3 February, inside the two weeks in which nothing may change (constraint 2). The version in use works until 25 February. (B) starts too late. A test from 15 February would end on 1 March, four days after the old version stops. (C) would be the normal way. This test ends on 3 February, and nothing may change then. (D) keeps to the rule and is tested, but it pays double for a change that nothing forces before 25 February. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Key concepts](#key-concepts)

**7. B, D.** Only these two run on machines that don't belong to North AI. (A) has another name and a good price, but its calls still end at North AI. (C) helps if one model has a fault. When the whole provider is down, its largest model is down too. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [What you will learn](#what-you-will-learn)

**8. D.** The code has never failed at this task, so a model can add only cost and new mistakes. (A) brings alarms to look at each time the model is wrong, about matches that were right. (B) is fair for a task that needs reading. A printed code doesn't. (C) is a good pattern when the model proposes something that code can't find. Here the code finds it alone. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Learn first](#learn-first)

**9. C.** Both providers make the same mistake, and only with customers who write the month first. The account shows who they are. (A) is the place for something that one provider does differently. Here the two agree in every line. (B) already holds: every answer has the same format, also the wrong one. (D) can't help, because the text alone doesn't say what comes first. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [The part you build: the model port](#the-part-you-build-the-model-port)

**10. B.** K costs 11 dollars for 80 accepted claims, about 13.8 cents each. L costs 12 dollars for 90, about 13.3 cents each. (A) is needed when the model has changed. Only its price has, and L is still cheaper for each accepted claim. (C) spreads the risk of a failure, but every claim that goes to K costs more. (D) compares 11 with 12 dollars, but K's total brings ten accepted claims fewer. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Key concepts](#key-concepts)

**11. D.** A bill of two pages gave the model no more text than a bill of one. So the second page never reached it. No model can read a page that it didn't get. (A) is a way to start today, but it leaves the longer bills undone. The model isn't what fails on them. (B) is the next step when the model has everything and still reads it wrongly. (C) helps with a model that overlooks a page. This one was given only the first. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Learn first](#learn-first)

**12. A.** This is the only place that would send Volta's papers to provider B tomorrow. (B) is a small and safe place to begin. It has nothing to do with tomorrow's contract. (C) is the busiest place and holds Volta's mails. They go to provider A, which the contract allows. (D) sends the most to provider B, but the menus are public and don't belong to Volta. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [The rails](#the-rails)

</details>

## Submission checklist

- [ ] The port, both adapters, the catalog and the outbound request log
- [ ] Qualification records for at least two models per provider for the bills duty and the brief
- [ ] No provider key in code or config; the second provider reached through AI Gateway
- [ ] `run.md` and `trace.png` for one run on each provider
- [ ] **Evals:** the `qualification` suite on every candidate model
- [ ] **Benchmark records:** the model record's qualification rows, with cost per accepted case
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-03-done` and pushed

## References

- [The ambient worker](../docs/ambient-worker.md) · [Sources and versions](../docs/sources-and-versions.md) · [Benchmark records](../docs/benchmark-records.md#the-model-benchmark)

---

[← Step 02: Two Benchmark Records](../step-02-two-benchmark-records/) · [Roadmap](../README.md#roadmap) · [Step 4: Dates, Money and the Record →](../step-04-dates-money-and-the-record/)
