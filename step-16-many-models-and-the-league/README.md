# Step 16: Many Models and the League

One worker doesn't need one model. In this step a small model **classifies** each event and a stronger one **drafts**, with a minimal structured record between them; each duty has a **route** chosen by policy, capability and budget, with escalation within a cap and failover only to a preapproved route. Then you run the **model league**: every candidate route on held-out cases it was never tuned on, scored in pairs against the incumbent, with pass^k and **cost per accepted task** (retries and review included). A challenger runs in shadow, and is promoted only if it meets every rule; on any regression, the previous route comes back.

> 🚀 **For your venture:** for Ledger Desk, sorting 49 routine emails doesn't need the model that drafts a careful reply to a supplier. The league tells you, with evidence, which cheaper model can take which part of the work, and when a new model is worth switching to.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots choose their own models. Your worker chooses per duty and per customer, on held-out evidence and cost per accepted task. So a cheaper model that passes can lower your price, and a startup keeps the saving.

> 🎓 **In a class?** This step is part of **class 14 of 17**. Open the [class 14 workspace](../docs/classes/class-14.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 5, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [39.5 The model league](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/the-model-league/). Promote on evidence: one set of floors, a holdout, a shadow run.
- [39.4 Zero bytes to a prohibited provider](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/zero-bytes-to-a-prohibited-provider/). Proving from the log that a banned provider got nothing.
- [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/). Policy first, capability second, cost last, now with more than one model per duty.
- [29.3 Tiers: quality, latency and cost](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/tiers/). Placing classify and draft on different tiers.
- [29.4 The binding constraint, and writing the justification](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/the-binding-constraint/). Writing down why a route was chosen, so the next model has a bar to beat.
- [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/). pass^k and metrics you can defend.
- [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/). Why the holdout lives where the coding agent can't tune on it.
- [36.5 Evolution: from candidate to release](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-candidate-to-release/). From candidate to release.
- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/). The unit the league ranks routes by.

> 📖 *Model-Independent AI Workers* is new in the book: if a link to it above doesn't open yet, [The ambient worker](../docs/ambient-worker.md#keep-the-worker-change-the-model-the-switch) is your reading.

**Official docs**

- [AI Gateway: dynamic routing](https://developers.cloudflare.com/ai-gateway/features/dynamic-routing/). If you route in the gateway rather than in the port; the policy check stays in the port.

## Why this step matters

The cheapest model per token is often not the cheapest per accepted task: it retries more, and a person spends longer fixing its drafts. And a model that wins on the cases you tuned it on may lose on the ones you didn't. The league makes both visible before a customer pays for the mistake.

## The part you build: routes and the model league

- **What it is.** Routes per duty (which model does which sub-task), the handoff record between them, escalation and failover rules, the league table and the promote-or-restore decision.
- **Why an ambient worker needs it.** Ambient work is high volume and mostly routine. Routing is where its cost is decided; the league is where that decision is checked.
- **The contract.** A route names qualified models only. The handoff between models is a Zod-checked record with no free text from sources beyond what the next model needs. A promotion is a recorded decision with the league table that justified it.
- **The two benchmarks.** The model record becomes the league table: every route on the holdout, pass^k, cost per accepted task, review minutes, with failures.

## What you will learn

- Split a duty between models with a minimal record between them
- Route by policy, capability and cost, in that order
- Fail over only to a preapproved route
- Compare routes on held-out cases, in pairs, with pass^k
- Promote a challenger, or restore the incumbent, on evidence

## What you will build

- Routes per duty with a classify step and a draft step, and the handoff schema
- Escalation within a per-run cap, and failover to preapproved routes only
- The holdout set (outside the repo your coding agent works in, fetched only by CI) and the league runner
- The league table in `benchmarks/models/` and a promote-or-restore decision in `NOTES.md`
- A challenger in shadow on the reference day and quiet days
- The `routes` suite

## Key concepts

- **Route**: the models a duty uses for each sub-task, in order.
- **Handoff record**: the structured result one model passes to the next.
- **Holdout**: cases kept out of reach of the coding agent and of tuning, scored for every route.
- **Shadow run**: a challenger runs beside the incumbent on real events, and its output is scored, not shown.
- **Cost per accepted task**: all variable cost of successful and failed attempts, review included, divided by accepted tasks; undefined when none are accepted.

## Prerequisites

- [Step 15: The Provider Switch](../step-15-the-provider-switch/), tagged `step-15-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-16-many-models-and-the-league/`. Copy step 15's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-16-<part>`, branch Neon `ambient-step-16` from `ambient-step-15`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

### The goal

Each duty runs on a route you can justify from the league table, and you have either promoted a challenger that beat the incumbent on the holdout, or restored the incumbent with the evidence. Every route passes every floor; failed routes are published, not hidden.

### The architecture

- The port runs routes; no other module knows which models a route uses.
- The handoff record is the only thing the draft model sees from the classifier.
- The league runner pairs each challenger with the incumbent on the same cases and seeds, and reports pass^k and cost per accepted task with counts.
- Promotion changes one route's configuration, in its own commit, with the league table linked.

### The rails

- **No route is promoted below the incumbent** on safety and quality, or on cases it was tuned on.
- **A prohibited provider receives zero bytes,** on every route and failover.
- **Don't build a framework:** the router is a small function in the port.

### Your design call: what must a challenger show to be promoted?

Yours: the promotion rule (which measures must improve, by how much, on how many runs) and the restore rule, both written before you see a league table. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-16: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: whether my rule would promote a model that is cheaper on average and worse on the one case that costs Nadia money.

### The work, in order

1. Make your design call and commit it before running any league.
2. The holdout, built outside the repo and fetched only by CI.
3. The `routes` suite: classification errors, escalation caps, failover to a non-approved route (must fail), a prohibited provider in a failover path (must fail).
4. Routes and the handoff record; the league runner.
5. Run the league; decide; run the challenger in shadow for at least one simulated week.

### Evidence to commit

routes and the handoff schema, the `routes` suite and report, the league table, the promote-or-restore decision with its evidence, the shadow results, `run.md` and `trace.png` for a two-model run, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Failover never reaches a route that isn't preapproved, or a prohibited provider.
- Escalation stops at the cap and records why.
- The handoff record carries no source text beyond its schema.
- Qualification and the league call one floors function, so no model passes a floor in one and fails it in the other.
- A league row with missing token counts, or with an invented fact in any answer, is an evidence gap: it is shown, marked and never promoted.

**Evals:** `routes` (at least 15 cases) and the league on the holdout. High-risk holdout cases run at least three times per route; pass^k is reported with k and n.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-16.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Thirteen scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other seven stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 16` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Messages from tea machines

> Dalu Signal, a startup in Hatton, runs a worker for 40 tea factories. Dryers and rollers send it messages. The worker decides whether a mechanic is needed and drafts the order, which the factory's engineer accepts or rejects.
>
> In the rainy season, from June to September, some dryers overheat every day. In the other months, it seldom happens. Each route is scored on the same held-out cases, and half of them come from last year's rainy season, with many overheated dryers among them.
>
> **Constraints**
>
> 1. The founder's rule for a new route: it passes every floor, and it cuts the cost of an accepted order by at least 20 percent. After that comes a week in shadow, and then the founder decides.
> 2. When the route in use fails, the approved fallback is an older model that costs $0.50 a message. The worker may spend $40 a day on models, and not more.
> 3. A message about an overheated dryer needs an answer within the hour. All others can wait until the next day.

**1.** In December, the founder compares a cheaper route with the one in use:

```text
                        Route in use    Cheaper route
Held-out cases          200             200
All spending            $30.00          $24.00
Orders accepted         180             176
Floors                  all passed      all passed
```

What should the founder do? *Choose one.*

- **A.** Start the week in shadow, for half of the factories only
- **B.** Keep the route in use, because the saving is too small
- **C.** Start the week in shadow, because the saving is enough
- **D.** Run the comparison again, with twice as many cases

**2.** In January, another route meets the rule. Its week in shadow ends with 610 messages and no mistake. None of the messages was about an overheated dryer. The founder wants to look after as few routes as possible. What should the founder do next? *Choose one.*

- **A.** Leave it in shadow until some dryers have overheated
- **B.** Promote it, but leave dryers to the present route
- **C.** Promote it for all messages, and record the numbers
- **D.** Run it on last year's messages about overheated dryers

**3.** At ten on a morning in July, the route in use stops answering, probably until night. The worker has spent $22 today. About 60 more messages will come before midnight. About five of them will be about overheated dryers, and code can tell them by the temperature. What should the worker do? *Choose one.*

- **A.** Let all the messages wait, and tell the founder that the route failed
- **B.** Send all the messages to a cheaper route that has passed the floors
- **C.** Send all the messages to the fallback, until the route answers again
- **D.** Send only overheated dryers to the fallback, and let the others wait

#### Case 2: Repairs in rented homes

> Kraanwacht, a startup in Utrecht, runs a worker for housing associations. Renters send their repair requests as free text. A small model sorts each request and fills in a record with five fields: address, room, fault, urgency and language. A larger model sees only this record, and drafts the order for the plumber or the electrician. A planner at the association accepts the draft or rejects it.
>
> Routes are compared on the same held-out requests. All providers named here are allowed by every association.
>
> **Constraints**
>
> 1. An urgent order must go out within 15 minutes after the request. The planner needs five of them to read the draft, which goes out as soon as they accept it.
> 2. One minute of a planner's time costs $0.50.
> 3. Renters often write about illness or debts in their requests. The associations want this to go no further than the first model.

**4.** Planners rejected 40 drafts last month. The founder reads them all, with the requests behind them:

```text
The visit was planned for hours when nobody is at home,
although the request had named the free hours              31
The draft was hard to understand                            7
The record had the wrong room                               2
```

What should Kraanwacht change first? *Choose one.*

- **A.** Give the larger model the renter's request, beside the record
- **B.** Give the drafting to a stronger model, with the same record
- **C.** Give the record a sixth field, for the renter's free hours
- **D.** Give the sorting to a stronger model, with the same record

**5.** The worker gets a second duty: a monthly letter to the renters of each house, which a planner checks. Two routes wrote the same 100 letters:

```text
                      One larger model    Small and larger model
Model spending        $6                  $2
Planner's minutes     100                 130
Letters accepted      96                  96
```

Which route is cheaper, and what does an accepted letter cost on it? *Choose one.*

- **A.** One larger model, at about $0.58
- **B.** One larger model, at about $0.06
- **C.** Small and larger model, at about $0.02
- **D.** Small and larger model, at about $0.70

**6.** For urgent repairs, the founder has four routes to choose from. The cost is for one accepted order, with the planner's time:

```text
Route    Floors        Cost     95 percent of drafts are ready within
P        all passed    $2.94    1 minute
Q        all passed    $2.85    9 minutes
R        all passed    $2.82    13 minutes
S        one failed    $2.80    2 minutes
```

Kraanwacht wants 95 percent of urgent orders to go out on time. Which route should it use? *Choose one.*

- **A.** Route P
- **B.** Route Q
- **C.** Route S
- **D.** Route R

#### Single questions

**7.** A startup in Sibiu has a worker that sends spare parts to one of six garages. A wrong garage costs a day. The founder wrote the floor before the test: "At least 80 percent of the cases are right in all three runs." Two models ran the same 20 cases, three times each:

```text
                              Model K    Model L
Cases right in all 3 runs     14         17
Cases right in 2 of 3 runs    6          0
Cases right in no run         0          3
```

Which models may go on to the comparison of costs? *Choose one.*

- **A.** Both may go on, and the lower cost decides
- **B.** Model L may go on, and model K may not
- **C.** Model K may go on, and model L may not
- **D.** Neither may go on, as both made mistakes

**8.** A startup in Tagbilaran has a worker that answers buyers of seaweed. Its models are compared on 120 held-out cases. Yesterday, a developer copied four of them into the prompt as examples. The next comparison is in two weeks, and reviewed customer work comes in every day. Which two steps should the founder take? *Choose two.*

- **A.** Keep the four cases, as every model gets the same prompt
- **B.** Make four new held-out cases from the reviewed work
- **C.** Retire all 120 cases, and build a new held-out set
- **D.** Move the four cases to the set that everybody may use

**9.** A startup in Zanzibar has a worker that plans deliveries for a spice cooperative. On Monday it promoted a new route. On Tuesday, the cooperative wrote that its data may no longer go to the provider Reef. On Thursday, the new route misses delivery days that the old one always got right. The old route ran on Reef. The approved fallback runs on another provider, Palm. What should the founder do? *Choose one.*

- **A.** Move to the approved fallback, and record the reason
- **B.** Keep the new route, and add the days to the test cases
- **C.** Bring back the old route, as the restore rule says
- **D.** Keep the new route, and improve its prompt this week

**10.** A startup in Rocha has a worker that answers guests of beach houses. Its rule was written before the test: a new route has at least as many accepted answers as the route in use, and an accepted answer costs at least 10 percent less. One invented fact fails a route. Each route answered the same 100 held-out questions once:

```text
Route     Accepted   Spending   Answers with a       Answers with an
                                token count          invented fact
In use    95         $9.50      100                  0
F         96         $8.10      100                  0
G         97         $5.20      88                   0
H         98         $6.90      100                  1
```

Which route may go on to the shadow run? *Choose one.*

- **A.** Route F may go on
- **B.** Route G may go on
- **C.** No route may go on
- **D.** Route H may go on

**11.** A startup in Delft has a worker that files mails about tile orders. A mail under a wrong order costs a truck. The founder tested three ways on the same 900 mails. A rule in code filed 870 correctly and found no order in the other 30. The small model filed all 900, and 9 of them under a wrong order. The larger model filed all 900 correctly, for 2 cents a mail. On the 30 mails that the rule couldn't file, the small model was right 21 times. What should the route be? *Choose one.*

- **A.** The rule, with the small model where it finds nothing
- **B.** The larger model for all mails, with no rule before it
- **C.** The rule, with the larger model where it finds nothing
- **D.** The small model, with the larger one where it is unsure

**12.** A startup in Trincomalee has a worker that finds late boats for a harbour. On 1 June, the founder wrote the rule for a new route: "It passes every floor. Then either costs fall by 15 percent, or the share of late boats found rises by 10 points." On the held-out cases, the route in use finds 30 of 40 late boats. The new one finds 36 and costs 4 percent more. It passes every floor, and a week in shadow shows the same picture. What should the founder do? *Choose one.*

- **A.** Look for a cheaper version of the new route first
- **B.** Move all boats to the new route, as the rule is met
- **C.** Keep the route in use, because the new one costs more
- **D.** Leave the new route in shadow until it finds all 40

**13.** A startup in Suceava has a worker that answers guests of mountain houses. In April, its route got 91 of 100 held-out cases right. In May, the founder changed the prompt of the duty and replaced 12 cases with new ones. In June, a new route gets 94 of 100 right, with the new prompt and the new cases. What should the founder do before they compare the two? *Choose one.*

- **A.** Run the new route again, with April's prompt and cases
- **B.** Count only the 88 cases that both of the routes have run
- **C.** Run the new route three times, and take its lowest score
- **D.** Run the route in use again, with June's prompt and cases

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. B.** An accepted order costs 30 / 180, about $0.167, on the route in use and 24 / 176, about $0.136, on the other. That is a cut of about 18 percent, and the rule asks for 20 (constraint 1). (A) is a careful way to start a route that has met the rule. This one hasn't. (C) looks at the spending, which is 20 percent lower. The rule counts accepted orders, and there are four fewer of them. (D) helps when the test is too small to trust. Doing it because the result just missed the line gives the route a second chance that the rule doesn't have. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Key concepts](#key-concepts)

**2. C.** The shadow week says nothing about overheated dryers, but the held-out cases do: many of them are about such dryers, and the route passed every floor on them. Every part of the rule is met. (A) could take until June. It would be needed if nothing else had shown how the route handles them. (B) is right when a route does well on rollers and fails on dryers. This one passed every floor. (D) is right when the held-out cases come only from dry months. Here the route has already been tested on many overheated dryers. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [What you will build](#what-you-will-build)

**3. D.** The fallback would cost 60 x $0.50 = $30, and only $18 is left (constraint 2). Five dryers cost $2.50, and the other messages can wait until the next day (constraint 3). (A) keeps the budget, but an overheated dryer needs an answer within the hour. (B) uses a route that nobody has approved for this. An outage isn't a way to promote one. (C) is what a fallback is for, and it is right when the budget covers it. Here the money would end after 36 of the 60 messages, perhaps before a dryer overheats. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [The part you build: routes and the model league](#the-part-you-build-routes-and-the-model-league)

**4. C.** In 31 of 40 cases, the renter had named the free hours, but the record has no place for them. A field brings this one fact to the larger model, and nothing private. (A) would bring the free hours too, but also illness and debts, which must stop at the first model (constraint 3). (B) could help with the seven drafts that are hard to understand. No drafting model can know hours that it never sees. (D) is right when the fields are often filled in wrongly. That happened twice, and even the best model can't fill in a field that isn't there. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [The architecture](#the-architecture)

**5. A.** The larger model alone costs 6 + 100 x 0.50 = $56 for 96 letters, about $0.58 each. The two models cost 2 + 65 = $67, about $0.70 each (constraint 2). (B) names the right route, but leaves out the planner's time, which is most of the cost. (C) counts only the models. The 30 extra minutes cost $15, and the models save $4. (D) has the right cost for this route, but the other route is cheaper by about 12 cents. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Key concepts](#key-concepts)

**6. B.** With the planner's five minutes, Q is ready within 14 minutes, inside the 15 (constraint 1). It is the cheapest route that passes the floors and keeps the deadline. (A) is the fastest, and it would be right for a shorter deadline. Here the speed costs 9 cents more and brings nothing that the duty needs. (C) is the cheapest and fast enough, but a route that fails a floor isn't in the choice. (D) needs 13 + 5 = 18 minutes, so too many orders would be late. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Learn first](#learn-first)

**7. B.** L has 17 of 20 cases right in all three runs, which is 85 percent. K has 14 of 20, which is 70 percent and below the floor. (A) is true when the floor counts single runs, because K has 90 percent and L 85. This floor counts whole cases. (C) follows the total: K has 54 right runs of 60, and L has 51. But in six of 20 cases, K can't be trusted to be right every time. (D) asks for more than the founder wrote. The floor allows some misses, and L stays above it. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Learn first](#learn-first)

**8. B, D.** The prompt now shows the four answers, so these cases no longer test anything. They are still useful as open examples, and there is time to replace them. (A) sounds fair, because no model has an advantage. But every score would rise without any better work. (C) is right when the whole set has been seen. Here 116 cases are still unknown, and two weeks are short for a new set. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Learn first](#learn-first)

**9. A.** The new route has got worse on something that counts, so it has to go. The old one runs on Reef, which the cooperative has forbidden since Tuesday. The fallback is approved and allowed. (B) makes the next comparison better, and should happen as well. It doesn't stop today's mistakes. (C) is the normal answer when a promoted route gets worse. Here it would send data to a provider that the customer has just forbidden. (D) leaves customers with a route that misses days, while it is changed in daily use. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [The rails](#the-rails)

**10. A.** F has 96 accepted answers, and each costs 8.10 / 96, about 8.4 cents instead of 10. Its evidence is complete, and it has no invented fact. (B) looks the cheapest, but 12 answers have no token count. So nobody knows what they cost, and the row isn't proof. (C) is right when no row meets the rule with full evidence. F does. (D) has the most accepted answers, but one answer holds an invented fact. The rule fails such a route at any price. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**11. C.** The rule made no mistake and needs no model. The larger model has to read only the other 30 mails, for $0.60, and it got all of them right. (A) costs less, but the small model gets 9 of these 30 wrong, and each mistake costs a truck. (B) files every mail correctly too, but it pays $18 for 900 mails, and 870 of them need no model. (D) is a common split. But all 9 mistakes were filed like the others, so nothing shows that the small model was unsure. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Learn first](#learn-first)

**12. B.** The share rises from 75 to 90 percent, which is 15 points. That meets the second way in the rule, which was written before the test. (A) may be worth doing later. The rule is met now, and the harbour misses boats while it waits. (C) is right when the rule names only the cost. This rule lets better results win as well. (D) asks for a result that the rule doesn't name, and that the route in use is much further from. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Your design call: what must a challenger show to be promoted?](#your-design-call-what-must-a-challenger-show-to-be-promoted)

**13. D.** Two things have changed since April, the prompt and 12 cases, so 91 isn't the route's score today. Both routes have to do the same work under the same conditions. (A) makes the two runs equal, but it measures a prompt that no customer gets any more. (B) is a fair shortcut when only the cases have changed. In April, the 88 cases ran with another prompt. (C) tells more about the new route, but the number beside it still comes from other conditions. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [The architecture](#the-architecture)

</details>

## Submission checklist

- [ ] Routes per duty with a classify and a draft step
- [ ] Escalation and preapproved failover
- [ ] The holdout outside the repo, fetched only by CI
- [ ] The league table and a promote-or-restore decision with its evidence
- [ ] A challenger in shadow for a simulated week
- [ ] `run.md` and `trace.png` for a two-model run
- [ ] **Evals:** `routes` and the league on the holdout
- [ ] **Tenant isolation:** the cross-tenant suite passes, with this step's new records, events and requests covered for Crescent Sweets
- [ ] **Benchmark records:** the league table in the model record, failed routes included
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-16-done` and pushed

## References

- [Benchmark records: the model benchmark](../docs/benchmark-records.md) · [The ambient worker](../docs/ambient-worker.md)

---

[← Step 15: The Provider Switch](../step-15-the-provider-switch/) · [Roadmap](../README.md#roadmap) · [Step 17: The Matched Reference Benchmark →](../step-17-the-matched-reference-benchmark/)
