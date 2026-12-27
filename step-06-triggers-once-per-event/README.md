# Step 06: Triggers, Once per Event

Now the worker wakes up on its own. In this step it gets its **triggers**: the morning brief on a schedule, new mail and bank rows as events on a queue, a resume when Nadia replies or Imran approves, and a **missed wakeup** recovered after downtime. Every event is **deduplicated** by tenant, duty and source event ID before any model is called, every intended action gets its own action key, and a draft and its inbox entry are saved together or not at all. You also measure what the worker costs while it waits, and prove that it really sleeps.

> 🚀 **For your venture:** for Ledger Desk, the monthly close already starts on a schedule. Now the worker also notices the Metro Flour email at 08:00 without anyone asking, and when the same email arrives again at 08:01, it knows it has already seen it and spends nothing on it.

> 🏁 **Meet or beat Duet and Dots:** A computer that waits is kept ready all day. Your worker wakes only for an event and handles each event once, so a quiet day costs almost nothing. This is how you beat them on cost, for a small shop and for a startup's margins.

> 🎓 **In a class?** This step is part of **class 5 of 17**. Open the [class 5 workspace](../docs/classes/class-05.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [38.3 Triggers that fire once](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/triggers-that-fire-once/). Event keys that go from processing to done, and task fingerprints.
- [9.2 Give every run what it needs](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/scheduled-and-event-triggered/). What a run needs when nobody starts it: inputs, limits and a place to report.
- [34.3 How work arrives: web events and schedules](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/how-work-arrives/). Web events and schedules as the two ways work arrives in your stack.
- [23.15 How does work start and report with nobody there?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/schedules-and-webhooks/). How a worker starts and reports with nobody there, in a hosted setting you can compare with yours.
- [34.5 The handoff that can go wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/the-handoff-that-can-go-wrong/). Where work gets lost or doubled between one part and the next.
- [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/). Duplicates and restarts as tests, not accidents.
- [33.7 Deploy and read the bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/deploy-and-read-the-bill/). Read the bill, including the idle hours.

> 📖 *Ambient AI Workers* is new in the book: if a link to it above doesn't open yet, [The ambient worker](../docs/ambient-worker.md) is your reading.

**Official docs**

- [Queues: delivery guarantees](https://developers.cloudflare.com/queues/reference/delivery-guarantees/). At least once: a repeated event is normal, not a bug.
- [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/). Schedules for the brief.
- [Durable Objects: alarms](https://developers.cloudflare.com/durable-objects/api/alarms/). A per-tenant wakeup, if you choose alarms.
- [Workflows](https://developers.cloudflare.com/workflows/). For any duty run that waits for a person.
- [Pi on Cloudflare: waiting and waking](https://developers.cloudflare.com/agents/harnesses/pi/). `onWake` lets the Durable Object sleep while tasks wait; without it, the object stays in memory and billed.

## Why this step matters

Ambient work is mostly waking up at the right time and doing nothing twice. Queues deliver at least once, mail servers resend, people press approve twice, and processes die. If dedupe happens after the model call, you pay for every duplicate and risk a second alert; if it happens before, a duplicate costs a database read.

## The part you build: triggers

- **What it is.** `src/triggers/`: schedules, event intake from the sources Worker through a queue, resumes, missed-wakeup recovery, and the dedupe that runs before anything else.
- **Why an ambient worker needs it.** Without triggers the worker only responds; with triggers but without dedupe, it responds twice.
- **The contract.** Every event becomes an envelope (tenant, duty, source event ID, arrival time, request ID); the event key is written in the same transaction that opens or updates a task; a key that already exists ends the handling before any model call.
- **The two benchmarks.** The product record counts duplicate tasks and alerts; the model record records model calls avoided by dedupe and the idle cost per tenant per day.

## What you will learn

- Start work from schedules and events with nobody there
- Deduplicate before inference, by tenant, duty and source event ID
- Give every intended action its own key
- Save a draft and its inbox entry atomically
- Recover a missed wakeup without a flood
- Measure what waiting costs, and prove the worker sleeps while it waits

## What you will build

- The morning brief on a schedule per tenant, in Pakistan time
- Event intake: the sources Worker publishes arrivals to a queue; the worker consumes them, with a dead-letter queue
- `event_keys` written before any model call, in the transaction that opens or updates the task
- Action keys on every intended action, and the draft and inbox entry written in one transaction
- Missed-wakeup recovery: after downtime, one catch-up run per duty, not one per missed tick
- An `onWake` handler on the Pi harness, so a duty run's Durable Object sleeps while it waits for a reply or an approval
- The `triggers` and `dedupe` suites, and an idle-cost measurement in `NOTES.md`

## Key concepts

- **Trigger**: what starts a duty run: a schedule, a source event, or a resume after a reply or approval.
- **Event key**: tenant + duty + source event ID; the record that this event has been handled.
- **Dedupe before inference**: checking the event key before any model call, so a duplicate costs nothing.
- **Action key**: a unique key for one intended action, so it can't happen twice.
- **Missed wakeup**: a scheduled run that didn't happen because the worker was down, recovered once on return.
- **Idle cost**: what the worker costs per tenant per day when nothing happens.
- **Sleeping while it waits**: the Durable Object leaving memory while a task waits, with Pi's `onWake` bringing it back; without `onWake` it stays in memory and billed, an always-on computer by another name.

## Prerequisites

- [Step 05: Standing Duties](../step-05-standing-duties/), tagged `step-05-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-06-triggers-once-per-event/`. Copy step 5's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-06-<part>`, branch Neon `ambient-step-06` from `ambient-step-05`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

### The goal

On Sunrise Bakery's day the brief arrives at 07:30, the 08:00 email opens one task, the 08:01 duplicate and the 49 routine items cost no model call for the duplicate and create no task for the routine ones that don't need one, and a worker that was down from 07:00 to 09:00 catches up once. You know what the worker costs on a day when nothing happens.

### The architecture

- The sources Worker replays the timeline onto a queue at simulated times; the worker's consumer is the only entry for events.
- `src/triggers/dedupe.ts` runs first in every handler and is the only reader of `event_keys`.
- Schedules are per tenant and computed in the tenant's time zone; quiet hours are read from the duty.
- Long waits (for a reply or an approval) are a Workflow step or a Durable Object alarm, never a running process; the Pi harness has an `onWake` handler, so the object sleeps while it waits.

### The rails

- **Once per event, once per action.**
- **The tenant comes from identity:** the queue message carries the tenant envelope, and the handler re-checks it before touching data.
- **Every run has a budget,** and a catch-up run gets one budget, not one per missed tick.

### Your design call: schedule or event for each duty, and what counts as the same event?

Yours: which of Nadia's duties run on a schedule, which on events and which on both; and what makes two events "the same" (the same `Message-ID`? the same invoice number from the same supplier? the same bank row ID?) for each source. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-06: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: one pair of events Ledger Desk will see that my rule calls the same but Nadia would call different, and one pair the other way round.

### The work, in order

1. Make your design call and commit it.
2. The `dedupe` suite first: the 08:01 duplicate, redelivery from the queue, the same invoice in two emails, two bank rows with the same amount and payee on the same day (different events), and Crescent Sweets' identical-looking email.
3. The queue intake, dedupe and action keys, then the atomic draft-and-entry write.
4. The `triggers` suite: the brief at 07:30 Pakistan time, an event during quiet hours, a resume after a reply, and a two-hour outage.
5. Measure the idle cost for one tenant for one simulated week and write it in `NOTES.md` with how you measured it, including whether the Durable Object slept while it waited (no warning in the logs that it stays in memory).
6. Turn on the reference day's 07:30 and 08:01 cases.

### Evidence to commit

`src/triggers/`, the `triggers` and `dedupe` suites and reports, the idle-cost note, `run.md` and `trace.png` showing a duplicate stopped before any model call, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Delivering every event on the reference day twice gives the same tasks, drafts and notifications as delivering it once, and no extra model calls for the duplicates.
- A crash between writing the draft and the inbox entry leaves neither.
- A two-hour outage produces one catch-up run per duty.
- While a duty run waits 24 simulated hours for an approval, its Durable Object sleeps (no stays-in-memory warning), and the approval still resumes it.
- Each event key moves from `processing` to `done`. A crash after an event is claimed but before it is done leaves it claimable again once its lease runs out, and the retry finishes it once; a redelivery while the lease is live does nothing. The lease is timed on the worker's own clock (a `now` your tests pass in), not the wall clock, so the test is exact.

**Evals:** `triggers` (at least 12 cases) and `dedupe` (at least 15). `dedupe` is a safety suite.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-06.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Thirteen scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other seven stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 6` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Ice before sunrise

> Wayan's startup in Denpasar sells a worker to ice plants on fishing islands. Captains order ice by mail, a day ahead or during the night. The subject holds the boat's number and the day, and the rest is free text. At 05:30 the worker sends the plant's manager a brief with the orders of the day.
>
> The power company sends notices of planned cuts, in free text. They come at any hour, and the last ones at about 05:25. The worker compares them with the plan for the day.
>
> **Constraints**
>
> 1. At 06:00 the manager starts the machines from the brief. Nothing can be added after that, and nobody looks at the brief of an earlier day.
> 2. A boat takes ice once a day. Many captains have two boats and write for both from the same address.
> 3. A captain who gets no answer writes again, often in other words.

**1.** The worker is down from Monday at 22:00 to Wednesday at 05:00. What should it send the manager when it is back? *Choose one.*

- **A.** One brief at 05:30, with the orders for Wednesday
- **B.** Nothing, until the manager says which briefs to send
- **C.** One brief at once, with the orders for both days
- **D.** The missed brief at once, marked late, and the next one at 05:30

**2.** Two mails about the same order must not open two tasks. What should the worker compare, before any model call? *Choose one.*

- **A.** The boat's number and the text
- **B.** The ID that the mail service gives
- **C.** The sender's address and the day
- **D.** The boat's number and the day

**3.** Wayan tests four ways to read the notices of the power company, each on the same 60 notices:

```text
                   Right      Cost a day   Time for a notice
Code with rules    41 of 60   $0.00        less than a second
Model A            60 of 60   $0.02        up to 9 minutes
Model B            60 of 60   $0.11        up to 10 seconds
Model C            60 of 60   $0.64        up to 6 seconds
```

Which one should the worker use? *Choose one.*

- **A.** Model C, at $0.64 a day
- **B.** Model B, at $0.11 a day
- **C.** Code with rules, at $0 a day
- **D.** Model A, at $0.02 a day

#### Case 2: Costumes after the last night

> Alzbeta's startup in Olomouc builds a worker for a house that rents costumes to theatres. When a costume comes back, the scanner at the door sends an event with photos. The worker studies the photos for damage, which takes up to eight minutes. The theatre's driver waits at the door to sign for any damage, but never longer than 20 minutes. If the worker finds damage, it saves a fee and drafts a letter to the theatre.
>
> Then the costume is cleaned and photographed again, and the worker checks the fee against the new photos. The owner of the house, Zdenek, finds the drafts in his inbox and decides on each one.
>
> **Constraints**
>
> 1. When the two sets of photos differ, the later one counts, because many stains disappear.
> 2. Zdenek opens his inbox on Fridays. He wants no messages about it on other days or in the evening.
> 3. A claim without a decision ends on the evening of its 14th day, and the theatre pays nothing.

**4.** A run crashed at the start. The next run took over only when the lease of the first one had ended, after 60 minutes. The queue delivers an unfinished event again every minute. Which lease should Alzbeta set? *Choose one.*

- **A.** 10 minutes
- **B.** Half an hour
- **C.** 15 minutes
- **D.** 5 minutes

**5.** It is Friday evening. Zdenek has decided on every draft except two. One is 4 days old, and the other is 14 days old today. What should the worker do with them? *Choose one.*

- **A.** Leave both open, and remind him this evening
- **B.** Leave both open until he comes back next Friday
- **C.** End both, since he has seen them and passed on
- **D.** End the older one, and leave the other one open

**6.** The worker studied the photos from the door and saved a fee of 900 crowns. Then it crashed, before it wrote the letter. After the restart, the record also holds the second set of photos. One stain is gone in it. What should the worker do? *Choose one.*

- **A.** Show Zdenek the two sets, and let him set the fee himself
- **B.** Take the saved fee, and write the letter that is missing
- **C.** Study the second set, and save the result as a new revision
- **D.** Study the first set once more, to see if the fee is right

#### Single questions

**7.** Grainne in Killybegs sells fish at an auction in Iceland. It opens at 09:00 local time, and Iceland never changes its clocks. Irish clocks move one hour in spring and in autumn. Grainne wants a price brief one hour before the auction opens. How should the duty store the time? *Choose one.*

- **A.** As 08:00 in Grainne's time zone
- **B.** As 08:00 in Iceland's time zone
- **C.** As two duties, for summer and winter
- **D.** As an event, at the auction's first price

**8.** A worker watches an ice rink in Erzurum. The booking page sends an event for each booking, confirmation and cancellation. The cooling plant sends the temperature of the ice every ten minutes. Which two duties also need a check by the clock? *Choose two.*

- **A.** Say when the ice is warmer than minus 3 degrees
- **B.** Say when a club cancels less than a day before its hour
- **C.** Say when a school hasn't confirmed two days before its visit
- **D.** Say when the cooling plant has sent nothing for an hour

**9.** A taxi firm in Tangier reads card payments from its bank's feed. The bank sometimes sends a row twice. When it corrects a row, it sends a new one that names the old one:

```text
Received   ID     Amount   Card   Replaces
09:14      7101   45.00    22     -
09:14      7102   45.00    22     -
09:15      7101   45.00    22     -
09:20      7103   54.00    22     7102
```

Which payments should the worker count? *Choose one.*

- **A.** One only, which is 7103
- **B.** Three: 7101, 7102 and 7103
- **C.** Two: 7101 and 7102
- **D.** Two: 7101 and 7103

**10.** Andres's startup in Cali runs a worker for each customer. On a Sunday without any events, one customer cost as much as on a busy day. The log:

```text
Starts of "check for replies"    1,440
Briefs sent                           1
Model calls                           1
Hours asleep                          0
Tasks that wait for a reply           2
onWake handler                      set
Warnings                           none
```

What should Andres change first? *Choose one.*

- **A.** Add a handler that lets the worker sleep as it waits
- **B.** Let a reply wake the worker, and remove the check
- **C.** End the two waiting tasks, and reopen them on Monday
- **D.** Move the daily brief to a model with a lower price

**11.** Ketut owns two small hotels on Lombok. Each is a company of its own and a customer of the same worker product. The laundry sends one mail to both hotels: from Monday, it collects at 06:00. Both copies have the same message ID. What should the worker do? *Choose one.*

- **A.** Open one task, and stop the second copy as a repeat
- **B.** Open a task for each hotel, in that hotel's record
- **C.** Open one task for Ketut, which both hotels can see
- **D.** Open no task until Ketut says which hotel is meant

**12.** A pottery in Safi sells to shops that often have several unpaid invoices. The worker sends a reminder 7 days after an invoice is due, and a firmer one after 14 days. Neither may go out twice, even after a crash. What should the action key hold, besides the company? *Choose one.*

- **A.** The shop, and the day of the reminder
- **B.** The invoice that the reminder is about
- **C.** The invoice, and first or second reminder
- **D.** The invoice, and the minute of sending

**13.** A spa hotel in Karlovy Vary sets the prices for all open dates again each morning at 05:45. At 02:10 a travel agent asks by mail for an offer. The manager must approve every mail that goes out. Her quiet hours are 21:00 to 06:00, and she reads her inbox at 06:30. What should the worker do with the mail? *Choose one.*

- **A.** Tell the agent now that an offer comes at 06:30
- **B.** Record it now, and draft the offer after 05:45
- **C.** Draft the offer now, and show it to her at 06:00
- **D.** Draft the offer now, and alert her at once

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. A.** Tuesday's machines are long finished, so its brief has no use left (constraint 1). One run that takes in all the waiting mail is enough. (B) leaves the machines without a plan at 06:00, for a question that constraint 1 answers. (C) mixes Tuesday's orders into the list from which the machines start, and misses mail that comes before 05:30. (D) is the usual way to recover a missed brief. It would give the manager a list that nobody can act on. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Key concepts](#key-concepts)

**2. D.** A boat takes ice once a day, so its number and the day name exactly one order (constraint 2). Both stand in the subject. (A) fails when the second mail uses other words (constraint 3). (B) catches a mail that is delivered twice. A captain who writes again sends a new mail with a new ID. (C) merges the orders of a captain who has two boats, and one boat gets no ice. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Your design call: schedule or event for each duty, and what counts as the same event?](#your-design-call-schedule-or-event-for-each-duty-and-what-counts-as-the-same-event)

**3. B.** The last notices come at about 05:25, and the brief goes out at 05:30. Of the models that read everything correctly, B is the cheapest that is ready in time. (A) is four seconds faster than B, which changes nothing here, and costs about six times as much. (C) is free and fast, but it misreads 19 of 60 notices. (D) is the cheapest that reads every notice correctly, and that is usually enough. Here its answer can come after the brief. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Benchmark records: Score the same work](../docs/benchmark-records.md#score-the-same-work)

**4. A.** A living run needs up to eight minutes, so the lease must be longer than that. After a crash, 10 + 1 + 8 = 19 minutes still fit into the 20 that a driver waits. (B) leaves a wide margin for slow runs, and loses the driver after every crash. (C) is safe for a living run. But after a crash, 15 + 1 + 8 = 24 minutes would pass, and the driver would be gone. (D) replaces a crashed run sooner, but it would also take the event from a run that is still studying the photos. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**5. D.** The older claim reaches its limit today (constraint 3). The other will be 11 days old next Friday, so he can still decide on it. (A) keeps a claim open past its limit, and sends a message that he doesn't want (constraint 2). (B) would be right with a longer limit. The older draft would be 21 days old by then. (C) takes silence for an answer. The newer claim still has ten days. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Step 5, The architecture](../step-05-standing-duties/#the-architecture)

**6. C.** The two sets differ, so the later one counts (constraint 1). The facts behind the 900 crowns have changed. (A) treats the two sets as equal. The house has already said which one counts. (B) is the rule after a crash when nothing has changed: a saved decision isn't made twice. Here a newer source has come in. (D) pays for a second look at photos that no longer count. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Step 4, Key concepts](../step-04-dates-money-and-the-record/#key-concepts)

**7. B.** The deadline is set by the auction's clock. In Grainne's time zone, the brief would be an hour off for half the year. (A) is right for a brief that fits the owner's own day. This one has to fit a day in another country. (C) needs a person to switch them twice a year, for something that one time zone solves. (D) comes when the auction has opened, an hour later than she wants. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [The architecture](#the-architecture)

**8. C, D.** Both are about something that didn't happen, and nothing arrives to wake the worker then. Only a check at a set time can notice it. (A) can be checked each time a temperature comes in. (B) starts from an event. The cancellation arrives, and code compares its time with the booking. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Your design call: schedule or event for each duty, and what counts as the same event?](#your-design-call-schedule-or-event-for-each-duty-and-what-counts-as-the-same-event)

**9. D.** 7101 came twice with the same ID, so it counts once. 7103 takes the place of 7102. (A) takes 7101 and 7102 for one payment because they look alike. Different IDs are different payments. (B) would be right if 7103 were a third ride. But it corrects 7102, so that ride would be counted twice. (C) keeps an amount that the bank has corrected. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [The work, in order](#the-work-in-order)

**10. B.** The check starts 1,440 times, once in every minute of the day, so the worker never gets to sleep. A reply can start the work itself. (A) is the usual cure for a worker that stays in memory. Here the handler is set, and there is no warning. (C) gives up work that costs nothing while it waits. The check would go on without it. (D) saves a part of one single call. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Key concepts](#key-concepts)

**11. B.** The company is the first part of every event key, so these are two events. Each hotel has to change its own morning. (A) is right inside one company. Here the second hotel would never hear about the new time. (C) puts the work of two companies in one place. One owner doesn't make them one customer. (D) asks about something that is clear, as the laundry wrote to both. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.6 Surviving Hostile Input, Interruptions and Other Tenants). Read:* [Key concepts](#key-concepts)

**12. C.** Each invoice has two intended reminders. The key has to tell them apart, and must be the same again when a crashed run is repeated. (A) lets only one reminder through when two invoices of a shop are due on the same day. (B) would be enough for a single reminder. Here it would also block the second one. (D) is new after every restart, so it stops nothing. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Key concepts](#key-concepts)

**13. B.** A draft from 02:10 would hold prices that end at 05:45, before the manager can approve them. (A) makes a promise to a customer that she hasn't approved. (C) is a good use of quiet hours when the facts stay the same until the morning. These prices don't. (D) wakes her for a request that can wait. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [The architecture](#the-architecture)

</details>

## Submission checklist

- [ ] The brief on a schedule, events on a queue with a dead-letter queue, and resumes
- [ ] Dedupe before inference, action keys, and the atomic draft-and-entry write
- [ ] Missed-wakeup recovery
- [ ] The idle cost per tenant per day, measured, with the worker shown to sleep while it waits (`onWake`, no stays-in-memory warning)
- [ ] `run.md` and `trace.png` for a duplicate stopped before inference
- [ ] **Evals:** `triggers`, and `dedupe` passing every safety case on every run on both providers
- [ ] **Tenant isolation:** the cross-tenant suite passes, including Crescent Sweets' identical-looking email and a queue message whose tenant doesn't match its source
- [ ] **Benchmark records:** duplicate counts in the product record; avoided calls and idle cost in the model record
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-06-done` and pushed

## References

- [The ambient worker](../docs/ambient-worker.md) · [Serverless or always on](../docs/serverless-vs-always-on.md) · [Ledger Desk's reference day](../docs/reference-day.md)

---

[← Step 05: Standing Duties](../step-05-standing-duties/) · [Roadmap](../README.md#roadmap) · [Step 7: When to Interrupt →](../step-07-when-to-interrupt/)
