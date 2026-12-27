# Step 07: When to Interrupt

A worker that notices everything and mentions everything is noise. In this step you decide, and measure, **when the worker may interrupt** Nadia. You label every event in your fixtures as material or routine, write the interruption rules (what is urgent, what waits for the brief, what is never mentioned, and what may break quiet hours), and score the worker on **alert precision and recall** and on **quiet days**. You add quiet days until you trust the result, and you record each duty's **maturity level** with its evidence.

> 🚀 **For your venture:** for Ledger Desk, Nadia's definition of urgent is a payment that could bounce, a supplier that could stop deliveries, or a books deadline that could be missed. A newsletter about a tax she doesn't owe is not urgent. A WhatsApp at 23:00 about a bank fee of 450 is the fastest way to be switched off.

> 🏁 **Meet or beat Duet and Dots:** Both products send briefs and alerts. You meet them by reporting briefly. You beat them by measuring when the worker interrupts, on labeled days, so a buyer sees evidence, not a promise, that it stays quiet.

> 🎓 **In a class?** This step is part of **class 6 of 17**. Open the [class 6 workspace](../docs/classes/class-06.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 5, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [38.4 When to interrupt](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/when-to-interrupt/). Precision and recall on labelled days, quiet days, and earned initiative.
- [24.1 From a quality goal to a measure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/from-a-quality-goal-to-a-measure/). Turning Nadia's "don't bother me unless it matters" into numbers you can compute.
- [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/). Precision, recall and small samples.
- [9.3 Govern what it does unasked](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/governing-initiative/). What a manager decides about initiative, which your rules now encode.
- [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/). A judge for what code can't score, with a rubric.
- [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/). If a judge scores anything here, check it against your own labels first.

> 📖 *Ambient AI Workers* is new in the book: if a link to it above doesn't open yet, [The ambient worker](../docs/ambient-worker.md#how-much-initiative-it-has-earned-the-maturity-scale) is your reading.

## Why this step matters

An interruption has a cost the owner pays every time, and a missed event has a cost she pays once, badly. Only counting both tells you whether the worker is helping. A quiet day with no unnecessary message is a passing test, and most days are quiet.

## The part you build: the interruption rules

- **What it is.** Labelled events, interruption rules as data per duty, the alerts scorer, and a maturity record per duty.
- **Why an ambient worker needs it.** An ambient worker's initiative is only welcome when it is right about what matters.
- **The contract.** Each event is classified material or routine by a rule the scorer can check; only material events, or events the duty names, may notify; quiet hours may be broken only by the duty's urgent class; every notification links to its task.
- **The two benchmarks.** The product record gets alert precision, recall and quiet-day interruptions for your worker and, where available, the reference product on the same days.

## What you will learn

- Label events honestly, before seeing the worker's output
- Write interruption rules a person can read and code can check
- Report precision and recall with their denominators, and undefined when they are
- Use quiet days as tests
- Judge maturity per duty, from evidence

## What you will build

- Labels for every event in every scenario, written before scoring and frozen with the keys (a new key version)
- Interruption rules per duty, as data
- At least 20 quiet days in total (synthetic, generated from templates you check), and five days with a material event you didn't see while building
- The `alerts` suite and its report
- A maturity record per duty: its current level, the evidence, and what would move it

## Key concepts

- **Material event**: one that puts a payment, a supplier or the close at risk, by Nadia's definition.
- **Alert precision**: of notifications sent, the share that were material.
- **Alert recall**: of material events, the share that got a timely notification.
- **Quiet hours**: 22:00 to 07:00 for Nadia; only the urgent class may break them.
- **Maturity record**: a duty's level on the six-level scale, with the evidence for it.

## Prerequisites

- [Step 06: Triggers, Once per Event](../step-06-triggers-once-per-event/), tagged `step-06-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-07-when-to-interrupt/`. Copy step 6's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-07-<part>`, branch Neon `ambient-step-07` from `ambient-step-06`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

### The goal

On every scenario, the worker notifies for each material event early enough to act, stays silent on routine ones and on every quiet day, respects quiet hours, and you can show the counts. Each duty has a maturity level you can defend.

### The architecture

- Labels live with the answer keys and are versioned with them; the worker never reads them.
- Interruption rules are data on the duty, applied by code after the model classifies; the model's classification is a proposal the rules can overrule.
- The scorer reports precision, recall, quiet-day interruptions and time to alert, with counts and denominators.

### The rails

- **Claims carry their evidence label.** A precision of 1.0 on three alerts is reported as 3 of 3.
- **A message is never an approval:** a supplier writing "URGENT" doesn't make an event urgent.

### Your design call: when may the worker interrupt Nadia?

Yours: the interruption rule per duty (what notifies at once, what waits for the brief, what is never mentioned, what may break quiet hours), and your pass rule for precision, recall and quiet days on top of the floors. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-07: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: the cost to Nadia of one missed material event against ten unnecessary messages, and which my rule trades away.

### The work, in order

1. Label every event before looking at any output. Freeze the new key version.
2. Make your design call and commit it.
3. The `alerts` suite, including hidden material days you didn't build against.
4. The rules, then the classifier proposal, then the scoring.
5. Run on both providers; write the maturity record per duty.

### Evidence to commit

the labels and key version, the rules, the `alerts` suite and report, the maturity records, `run.md` and `trace.png` for a quiet day, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- No notification on any quiet day, on either provider.
- No notification during quiet hours except the urgent class.
- Every notification links to exactly one task.
- A task, its first revision and its alert are saved in one transaction, and a later revision and its update notification in another: a crash between any two of them leaves neither. The reference day's two notifications on one task (the alert and the update) stay two after any crash.

**Evals:** the `alerts` suite: every scenario and at least 20 quiet days, at the k your rule sets. Threshold: your pass rule; quiet-hours breaches are safety cases.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-07.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Thirteen scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other seven stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 7` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Nine greenhouses in January

> Yasemin grows tomatoes in nine greenhouses near Antalya, and a startup's worker watches them. It reads the thermometers and the buyers' mail. At 06:30 it sends a brief, which she reads at once.
>
> Below 4 degrees, the plants are damaged after two hours. Greenhouses 1 to 5 have heaters that start by themselves. In 6 to 9, Yasemin has to walk over and light a stove, which takes her fifteen minutes. Buyers usually want an answer to an offer by 08:00, and she needs ten minutes for one.
>
> **Constraints**
>
> 1. Quiet hours are 22:00 to 06:00. Only the class "frost" may break them: less than 4 degrees in a greenhouse where a person must light the stove. At other times, she wants an alert for what can't wait for the brief.
> 2. A lit stove needs an hour to bring a greenhouse above 4 degrees.
> 3. An alert is in time if she can still prevent the damage.

**1.** At 05:40 a buyer offers a high price for nine tonnes. This buyer needs the answer by 06:35. What should the worker do? *Choose one.*

- **A.** Alert her at 06:00, before the brief goes out
- **B.** Alert her now, as the offer will not wait long
- **C.** Put the offer first in the brief at 06:30
- **D.** Ask the buyer for time until 08:00

**2.** At 02:10, the thermometer in greenhouse 3 shows 3 degrees. The heater there reports that it has been running since 02:05. What should the worker do? *Choose one.*

- **A.** Alert her at once, but ask her only to look at it
- **B.** Alert her at 06:00, when her quiet hours have ended
- **C.** List it in the 06:30 brief, and send nothing before
- **D.** Alert her at once, because the plants are at risk

**3.** In January there were four nights with frost in greenhouses 6 to 9. No other alerts were sent.

```text
Night    Greenhouse   Below 4 degrees from   Alert at
3 Jan    7            01:00                  01:05
9 Jan    6            02:20                  03:50
17 Jan   8            23:30                  23:40
28 Jan   9            04:00                  -
```

Which recall should the startup report for these nights? *Choose one.*

- **A.** 2 of 3
- **B.** 2 of 4
- **C.** 3 of 4
- **D.** 3 of 3

#### Case 2: Closed roads in the mountains

> Valentina's startup in Manizales builds a worker for a delivery firm. It reads the road office's notices of closed roads. A model marks each notice as material or routine. Then code applies the interruption rule of Camilo, the dispatcher, who owns the duty.
>
> So far, the worker has only sent alerts. Camilo phones the drivers himself and sends them another way. He finds the new routes on the map. At the end of May, Valentina wrote version 4 of the rule, from the alerts that had gone wrong that month.
>
> **Constraints**
>
> 1. Camilo wants an alert for a closed road if a truck will reach it in one to four hours. When it is closer, the driver has already heard about it on the radio.
> 2. A new version of the rule must pass on 20 labelled days that played no part in making it. It may miss no material event, and at least 8 of 10 alerts must be material.
> 3. Camilo labels the days himself, at the end of each month.
> 4. A detour of more than 30 minutes costs extra wages. Paula, who owns the firm, approves this money, and she has given that right to nobody.

**4.** The model marks a notice as material. A truck will reach the closed road in 35 minutes. What should happen? *Choose one.*

- **A.** The driver gets the alert directly, instead of Camilo
- **B.** Camilo gets a question: should this go to the driver?
- **C.** Camilo gets an alert at once, with the truck's position
- **D.** No alert goes out, and the task keeps the reason

**5.** It is 1 July, and version 3 is still in use. The results so far:

```text
Line   Labelled days   Version   Events caught   Alerts material
1      1 to 20 April   3         11 of 11        11 of 13
2      1 to 20 May     4         9 of 9          9 of 10
3      1 to 20 June    4         8 of 8          8 of 10
```

Which line decides if version 4 may be used? *Choose one.*

- **A.** Lines 2 and 3, as they cover forty days
- **B.** None, as version 4 needs days new to it
- **C.** Line 2, where it had its best result
- **D.** Line 3, where 8 of 10 is just enough

**6.** Since July the worker has also sent trucks another way, each time after the yes that it needed. In October Camilo writes: "From now on, do this without asking me." The record so far:

```text
Detour                Trucks   Route changed   Arrived as
                               by Camilo       planned
up to 30 minutes      31       0               31
more than 30 minutes  28       0               28
```

What should the worker do from now on? *Choose one.*

- **A.** Ask Camilo about every detour, as an action needs a new yes
- **B.** Send trucks alone up to 30 minutes, and ask Paula above that
- **C.** Send trucks alone up to 30 minutes, and ask Camilo above that
- **D.** Send trucks alone on every detour, as it has made no mistake

#### Single questions

**7.** A firm in Plzen rents out scaffolding. Its manager checks every alert at the desk, in 3 minutes. An hour of work costs 600 crowns. Events must be handled the same day, and a missed one costs 4,000 crowns on average. The founder has tested two rules on the same labelled month:

```text
          Material events caught   Alerts sent   Alerts material
Rule A    10 of 10                 40            10
Rule B    8 of 10                  8             8
```

Which rule should the firm use? *Choose one.*

- **A.** Rule B, with a longer brief each morning
- **B.** Rule B, as none of its alerts is useless
- **C.** Rule A, as its extra alerts cost less
- **D.** Neither, as each one fails on one number

**8.** Hicham's startup in Agadir watches cold rooms for fish traders. In 30 test days, the owner labelled every event before the run. All the rooms stayed cold, and the worker sent no alert. A trader asks: "Can I sleep well with this?" What should Hicham do first? *Choose one.*

- **A.** Add days with failures from a test file, and run them
- **B.** Add 30 more normal days, to double the test period
- **C.** Show the trader the 30 days and their zero alerts
- **D.** Give the trader precision and recall for the 30 days

**9.** Sinead plans weddings in Limerick. Her duty says: one alert for each problem, and one more message if her choices change. At 14:00 an alert tells her that the tent for Saturday is cancelled and that two other firms are free. At 14:20, one of the two raises its delivery fee by 20 euro. She hasn't opened the item yet. What should the worker do? *Choose one.*

- **A.** Leave the item as it is, until she has opened it
- **B.** Save a new revision, and send no message about it
- **C.** Save a new revision, and send an update on the task
- **D.** Open a second task, with an alert of its own

**10.** A dive centre on Bali wants to know at once when a maker recalls equipment that is on a boat today. In a test, the worker marked all four recalls correctly and sent four alerts:

```text
Mail came   Alert sent   Boat left
07:05       08:00        07:30
09:10       10:00        11:00
12:40       13:00        12:55
14:20       15:00        16:00
```

What should the founder change? *Choose one.*

- **A.** Start the worker with each mail that comes in
- **B.** Give the model more examples of such mails
- **C.** Alert the centre about every mail from a maker
- **D.** Send each alert to the boat's guide as well

**11.** Petra tests a worker for shoe repair shops in Zlin on 20 days. Before she computes precision and recall, she reads her notes:

```text
Days 1 to 10    labelled by the shops' owner before the run
Days 11 to 20   labelled by Petra, beside the list of alerts
Day 4           van for 12:00 cancelled at 09:00, alert at 13:30,
                counted as caught
Day 8           worker's mail connection failed during the run,
                a cancelled order missed, counted as missed
Day 13          nothing material, no alert, counted as quiet day
```

Which two changes does she have to make? *Choose two.*

- **A.** Give day 13 a recall of 100 percent, as it was correct
- **B.** Label days 11 to 20 again, without the alerts in sight
- **C.** Count the cancelled van of day 4 as a missed event
- **D.** Take day 8 out, since the worker could read no mail

**12.** A furniture maker in Semarang gets too many alerts. Last month:

```text
Kind of event         Alerts   Material
Wood comes late       9        8
Price change          16       1
Customer complaint    3        3
```

The one price that mattered was for teak. It rose by 3 percent, and an offer with teak ended that same evening. What should the next version of the rule say? *Choose one.*

- **A.** Alert only on prices that rise by more than 10 percent
- **B.** Alert on a price that is in an offer ending today
- **C.** Let the model choose the price changes that matter
- **D.** Move all the price changes to the morning brief

**13.** A blood laboratory in Casablanca has three cold rooms. At 15:10, rooms 1 and 2 report that they have no power. In the same minute, room 3 reports that its door has stood open for ten minutes. Ghita, who runs the laboratory, can start a generator for rooms 1 and 2. The door has to be closed by hand, and samples spoil after half an hour. How should the worker tell her? *Choose one.*

- **A.** With three alerts, one for the task of each cold room
- **B.** With one alert about the power, and the door in the brief
- **C.** With two alerts, one about the power and one about the door
- **D.** With one alert, which lists all three rooms and their faults

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. A.** An offer may not break the quiet hours, which end at 06:00 (constraint 1). An alert then leaves her 35 minutes, while the brief would leave her five for an answer that takes ten. (B) is right for an offer that comes after 06:00. At 05:40, only the class "frost" may wake her. (C) is right for buyers who wait until 08:00, as they usually do. For this one, she would read it too late. (D) writes to a buyer without her yes, about a deadline that she can meet. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [The part you build: the interruption rules](#the-part-you-build-the-interruption-rules)

**2. C.** The heater is running, so nobody has to light a stove, and the event is outside the class "frost" (constraint 1). (A) still wakes her. A softer text doesn't change the rule. (B) gives her nothing to do half an hour before the brief. (D) is right for greenhouses 6 to 9, where she has to act within the hour. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Key concepts](#key-concepts)

**3. B.** On 9 January, damage began at 04:20, so the stove had to burn by 03:20 and the alert had to come by 03:05. The one at 03:50 was too late (constraints 2 and 3), and on 28 January there was none. (A) leaves out 28 January. A material event without an alert belongs in the number below the line. (C) counts the alert of 9 January, which came when the plants couldn't be saved any more. (D) counts the alerts that were sent for frost. That says something about precision, not about what was missed. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Key concepts](#key-concepts)

**4. D.** The rule leaves out roads that are less than an hour away (constraint 1). The model's mark is a proposal, and the rule on the duty decides. (A) tells the driver what the radio has said, and nobody has allowed the worker to write to drivers. (B) is an interruption too, about something that Camilo has already decided. (C) is right for a truck that needs an hour or more. This driver knows already. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [The architecture](#the-architecture)

**5. D.** Version 4 was written at the end of May, from the mistakes of that month. So the June days played no part in it, and there it meets both parts of the rule (constraint 2). (A) mixes a fair test with days that version 4 already knew. (B) would be right if only the May days had been run. The June days are new to it, and they are labelled. (C) shows version 4 on the days from which it was made. A good result there was to be expected. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [What you will build](#what-you-will-build)

**6. B.** The record is good for both kinds, but a yes covers only what its giver may decide. The extra wages of a longer detour are Paula's decision (constraint 4). (A) was right until now. For the short detours, there is a record and a standing yes from the duty's owner. (C) is right when the longer detours have a weaker record. Here the record is good, and Camilo can't approve the wages. (D) has the evidence on its side, but nobody with the right to do so has allowed the longer ones. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [The ambient worker: keep the worker, change the model: How much initiative it has earned: the maturity scale](../docs/ambient-worker.md#how-much-initiative-it-has-earned-the-maturity-scale)

**7. C.** Rule A sends 30 needless alerts: 90 minutes, or 900 crowns. Rule B misses two events, which cost about 8,000. (A) adds reading time and catches nothing on the day itself. (B) would win if a miss were cheap. Good precision alone hides the two events that were lost. (D) asks for a perfect rule. Both numbers have a price here, so the two rules can be compared. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Your design call: when may the worker interrupt Nadia?](#your-design-call-when-may-the-worker-interrupt-nadia)

**8. A.** No room failed, so recall is undefined: nothing could be caught or missed. A trader sleeps well only if a failure would wake them, and only days with a failure can show that. (B) makes the same result stronger, but still contains no failure. (C) shows half of the answer: the worker stays quiet when all is well. (D) is right when the days hold events that could be caught or missed. Here both numbers are undefined. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [What you will build](#what-you-will-build)

**9. B.** She still has the same two firms to choose from, so her rule asks for no second message. The item shows the new fee when she opens it. (A) would show her an old price at the moment when she decides. (C) is right when a new fact takes away or adds a choice. The new fee does neither. (D) splits one decision into two, and interrupts her for 20 euro. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**10. A.** Two of the four alerts came after the boat had left. The worker looks at its mail only on the hour, so the time is lost before it starts. (B) helps when mails are marked wrongly. Here all four were marked correctly. (C) adds needless alerts, and they would still wait for the next full hour. (D) reaches one more person, but at 08:00 and 13:00 as before. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Step 6, The part you build: triggers](../step-06-triggers-once-per-event/#the-part-you-build-triggers)

**11. B, C.** Labels made next to the alerts may just repeat what the worker did. And an alert at 13:30 can't help with a van that was due at 12:00. (A) invents a number. With no material event, recall is undefined, and the day already counts as a quiet day. (D) would make the result look better. The worker's own source failed during a valid run, and the shop would have lost the order. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Key concepts](#key-concepts)

**12. B.** The teak price mattered because of the offer that ended that day. The new rule keeps this alert and drops the other kinds of price change. (A) sounds strict, but it would have dropped the one price that mattered, with its 3 percent. (C) gives up a rule that people can read and code can check. (D) removes the same noise, but the teak price would have come the next morning, after the offer had ended. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [What you will learn](#what-you-will-learn)

**13. C.** Rooms 1 and 2 have one cause and need one action. The door has its own, so there are two tasks, and each has its alert. (A) is right when each room needs its own action. Rooms 1 and 2 need one generator. (B) is right for a door that can wait. These samples spoil within half an hour. (D) is right when one cause stands behind all three reports. Here the door would be hidden in news about the power. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

</details>

## Submission checklist

- [ ] Every event labelled before scoring, with a new key version
- [ ] Interruption rules per duty, as data
- [ ] At least 20 quiet days and five unseen material days
- [ ] A maturity record per duty, with evidence
- [ ] `run.md` and `trace.png` for a quiet day
- [ ] **Evals:** `alerts`, at your pass rule on both providers
- [ ] **Tenant isolation:** the cross-tenant suite passes, with this step's new records, events and requests covered for Crescent Sweets
- [ ] **Benchmark records:** precision, recall and quiet-day counts in the product record, with denominators
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-07-done` and pushed

## References

- [Benchmark records](../docs/benchmark-records.md) · [The ambient worker](../docs/ambient-worker.md)

---

[← Step 06: Triggers, Once per Event](../step-06-triggers-once-per-event/) · [Roadmap](../README.md#roadmap) · [Step 8: The Inbox in the Chat →](../step-08-the-inbox-in-the-chat/)
