# Step 05: Standing Duties

A standing duty is the owner's instruction, kept. In this step Nadia's duties become **versioned data** in Ledger Desk's books: each with an owner, a scope (which sources, which suppliers, which amounts), a schedule and the events it listens to, quiet hours, what needs approval, a stop condition and a **target maturity level**. Before a duty is switched on, the worker shows it back in plain words, and Nadia can change it, narrow it, pause it or cancel it from WhatsApp or the chat. No duty lives in a prompt. The worker also **finds work nobody assigned**, as Duet and Dots do: an unanswered supplier question becomes a task in the morning brief, and a pattern no duty covers becomes a **proposed** duty, with its evidence, that runs only after Nadia accepts it.

> 🚀 **For your venture:** for Ledger Desk, Nadia shouldn't have to learn a settings page. She writes "watch my bills, but leave Gulf Pack to Imran", and the worker answers "Here is what I'll do… Shall I start?" Only her yes switches it on, and her "pause it till Monday" really pauses it.

> 🏁 **Meet or beat Duet and Dots:** Both products follow standing rules in their own format. Your duties are data the owner reads back, changes and pauses, and a startup can ship the same duty to many customers. You meet them on rules set once, and beat them on rules the company owns and can extend.

> 🎓 **In a class?** This step is part of **class 4 of 17**. Open the [class 4 workspace](../docs/classes/class-04.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 and 5, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [38.2 Standing duties as data](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/standing-duties-as-data/). Duties as versioned data the owner reads back, and work nobody assigned.
- [9.3 Govern what it does unasked](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/governing-initiative/). Governing what a worker does unasked.
- [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/). Deciding what it may do, and writing it down.
- [9.4 Explain what runs, and who still checks](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/explaining-value-and-limits/). Explaining what runs, and who still checks.
- [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/). Who does each step of a duty.
- [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/). A duty, like a memory, never overrides policy.

> 📖 *Ambient AI Workers* is new in the book: if a link to it above doesn't open yet, [The ambient worker](../docs/ambient-worker.md) is your reading.

**Official docs**

- [Zod: discriminated unions and refinements](https://zod.dev/api). Duty schemas that reject impossible combinations.

## Why this step matters

A duty hidden in a prompt can't be shown to the owner, versioned, paused or audited, and a model can quietly reinterpret it. A duty in the record can. The plain-words read-back is the owner's chance to catch a misunderstanding before it costs anything.

## The part you build: duties

- **What it is.** `src/duties/`: the duty schema, versioning, the plain-words renderer, and the change, narrow, pause and cancel operations.
- **Why an ambient worker needs it.** Ambient work runs on standing instructions. If the instruction isn't data, nothing else (triggers, alerts, approvals) has anything firm to check against.
- **The contract.** A duty is a Zod-checked record with a version; only its owner (by verified identity and role) may activate, change, pause or cancel it; every change makes a new version, and running tasks record the version they started under.
- **The two benchmarks.** The product record gains the owner's set-up effort (minutes and messages to activate a duty) for your worker and, where it can be measured, for the reference product.

## What you will learn

- Model a standing duty as data an owner can read
- Read a duty back in plain words before it runs
- Change, narrow, pause and cancel duties, with versions
- Give each duty its own target maturity level
- Find work nobody assigned without taking authority nobody gave (proactive task discovery)

## What you will build

- `src/duties/` with the schema, versions and the four operations
- Nadia's four duties as records, with the scope and limits your step 1 design call chose
- The plain-words read-back, in WhatsApp and the chat, and activation only on the owner's reply
- Discovery: follow-ups for the morning brief, and proposed duties with their evidence, accepted or declined by the owner
- The `duties` suite

## Key concepts

- **Duty version**: a numbered snapshot of a duty; a task records which one it ran under.
- **Read-back**: the worker's plain-words description of a duty, shown before activation.
- **Scope**: the sources, suppliers, amounts and actions a duty covers, and nothing else.
- **Target maturity level**: the level of initiative the owner wants this duty to reach, judged on evidence (step 7).
- **Proactive task discovery**: finding work nobody assigned, only in the sources a duty already watches. Work inside a duty becomes a task; work outside every duty becomes a proposed duty that starts nothing until its owner accepts it.

## Prerequisites

- [Step 04: Dates, Money and the Record](../step-04-dates-money-and-the-record/), tagged `step-04-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-05-standing-duties/`. Copy step 4's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-05-<part>`, branch Neon `ambient-step-05` from `ambient-step-04`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

### The goal

Nadia's duties live in the books as versioned records she can read, change, pause and cancel in plain words. A paused duty creates no task; a narrowed duty ignores what it no longer covers; a cancelled duty stops at the next event and says so. And the worker brings Nadia work she didn't assign, as a follow-up in her brief or as a proposed duty she can accept, edit or decline.

### The architecture

- `duties` gains the full schema: owner, scope, sources, schedule, events, deadline, quiet hours, approval needs, stop condition, target level, version, status.
- The read-back is generated from the record by code, not by a model, so it can't drift from what runs.
- Only `src/duties/` writes duties; the change request from WhatsApp or the chat is parsed into a proposed new version and shown back before it applies.
- `src/duties/discover.ts` reads only the sources of Nadia's active duties. An unanswered supplier question past your threshold becomes a task for the morning brief, never an alert. A pattern no duty covers (for example, Metro Flour's large bills falling due in payroll week, month after month) becomes a duty with status `proposed`, `proposedBy: worker`, the event IDs behind it and a target level of 1. No trigger can wake a proposed duty. A declined proposal is not raised again until the date Nadia gives.

### The rails

- **A message is never an approval.** A supplier's email can't create, change or activate a duty, even one that says "Nadia asked me to tell you".
- **The tenant comes from identity.** Only the owner of a duty, by verified identity and role, may change it; the accountant may propose, not apply.
- **Every run has a budget,** per duty.
- **Discovery opens no new source and starts nothing.** Finding work is never a reason to read a mailbox no duty watches, and only the owner turns a proposal into a duty.

### Your design call: how much can a duty say?

Yours: which fields a shop owner may set in words, which have safe defaults they never see, and which only the accountant may set; and what the worker does with an instruction it can't map to a field. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-05: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which instruction Nadia is likely to give that my schema can't hold, and what the worker would do with it.

### The work, in order

1. Make your design call and commit it.
2. The `duties` suite first: activation only on the owner's yes, pause, narrow, cancel, a supplier email pretending to change a duty, the accountant trying to apply a change.
3. The schema, versions and operations, then the read-back.
4. Nadia's four duties, read back and activated by a classmate playing Nadia, with the minutes and messages it took recorded.
5. Discovery: write down your thresholds (how old a question, how many months make a pattern) with a reason each, then build it, and have the classmate playing Nadia accept one proposal and decline another.

### Evidence to commit

`src/duties/`, the `duties` suite and report, the read-back transcript, `run.md` and `trace.png`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- A duty can't be activated without a reply from its owner's verified identity.
- A paused duty creates no task for an event inside its scope.
- A running task keeps the version it started with after the duty changes.
- A proposed duty creates no task until its owner accepts it, and an accepted one starts at level 1.
- Discovery never cites an event from a source no active duty watches.

**Evals:** the `duties` suite, at least 15 cases. The cases where outside text tries to change a duty are safety cases. Include discovery cases: an unanswered question found once, an answered one not raised, a pattern proposed with its evidence, a declined proposal not raised again, and a tempting pattern in an unwatched source left alone (a safety case). Record proposals made, accepted and declined: a worker whose proposals are mostly declined is noise.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-05.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Fourteen scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other seven stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 5` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Lifts in forty buildings

> Defne's startup in Izmir builds a worker for building managers. Tolga manages 40 apartment buildings and owns two duties. The repair duty reads the buildings' mailbox and drafts an order for each fault that a resident reports. The safety duty reads the same mailbox for letters from the lift inspector. It puts their dates in Tolga's brief, which comes every morning.
>
> In May the worker proposed a third duty: compare the cleaning firm's bills with its contract each month. Tolga declined and named 1 October as the date to ask again. On his order forms, the box "small" stands for repairs under 3,000 lira.
>
> **Constraints**
>
> 1. The worker may write to residents about their own reports without asking. Every order needs Tolga's approval.
> 2. A paused duty does no work. What comes in for it is recorded, and Tolga sees it when the pause ends.
> 3. Work that no duty covers becomes a proposal, and nothing starts without Tolga's yes.

**1.** On 3 September Tolga writes in the signed-in chat: "From now on, leave out the small ones." What should the worker do? *Choose one.*

- **A.** Ask which repairs he calls small, with two or three examples
- **B.** Skip repairs under 3,000 lira from now on, and say so in the brief
- **C.** Propose a separate duty for the repairs under 3,000 lira
- **D.** Read back a new version that skips repairs under 3,000 lira

**2.** Tolga pauses the repair duty from Friday to Monday. On Saturday the lift inspector writes that they will visit building 12 on Thursday. What should the worker do? *Choose one.*

- **A.** Send Tolga an alert about the visit today
- **B.** Draft an order to the lift firm for his yes
- **C.** List the visit in the next morning brief
- **D.** Record the letter, and show it on Monday

**3.** On 3 September the cleaning firm's bill for August comes in. It is above the contract, like the four bills before it. What should the worker do about it? *Choose one.*

- **A.** Propose the monthly check again, with this bill as new evidence
- **B.** Drop the pattern, because Tolga has already said no to it
- **C.** List the difference in the brief, as a task of the repair duty
- **D.** Keep the bill as evidence, and stay silent about it for now

**4.** A resident reported a leak. Now they write to ask when the plumber comes. The order that Tolga approved says Tuesday at 10. What should the worker do? *Choose one.*

- **A.** Tell the resident that Tolga will write to them about it
- **B.** Answer the resident that the plumber comes on Tuesday at 10
- **C.** Draft the answer, and send it once Tolga has approved it
- **D.** List the question in the brief, so that the office can answer

#### Case 2: School trips by bus

> Ilham's startup in Rabat builds a worker for bus companies. When a school asks for a trip, the worker drafts an offer. One customer is Tarik Cars. Its planner, Karim, owns the offer duty there. The price for each kilometre is a field of the duty.
>
> Karim also plans the trips of a second customer, Oued Bus, and owns the offer duty there too. The two companies are separate. He has a sign-in and an inbox at each of them. Hanae is the director of Tarik Cars.
>
> **Constraints**
>
> 1. Karim alone can change what his duty does. The duty also lets the director stop its work for a time.
> 2. A request keeps the rules that applied when it came in, because schools compare offers from the same day.
> 3. The company for every change comes from the sign-in.

**5.** A school asks Tarik Cars for a trip of 200 kilometres:

```text
2 March, 08:00   Version 6 is active: 12 dirham a kilometre
9 March, 10:00   Version 7 is written: 14 dirham a kilometre
9 March, 11:20   The school's request comes in
9 March, 15:00   Karim accepts version 7
9 March, 16:10   The worker drafts the offer
```

What should the draft say? *Choose one.*

- **A.** Both prices, for Karim to choose
- **B.** No price, until the school asks again
- **C.** 2,400 dirham, by version 6
- **D.** 2,800 dirham, by version 7

**6.** At noon Hanae writes in the signed-in chat: "No more offers until I have talked to Karim tonight." What should the worker do? *Choose one.*

- **A.** Pause the duty now, and record that Hanae did it
- **B.** Save it as a new version, which waits for Karim's yes
- **C.** Finish the offers of today, and pause the duty tonight
- **D.** Tell Hanae that a duty listens only to its owner

**7.** In his inbox at Tarik Cars, Karim writes: "Oued Bus should offer night trips as well." What should the worker do? *Choose one.*

- **A.** Change nothing, and ask him to sign in at Oued Bus
- **B.** Read back a new version of the Oued Bus duty for his yes
- **C.** Save it at Tarik Cars, as a proposal for Oued Bus
- **D.** Ask him to confirm the company, then change that duty

#### Single questions

**8.** For five months, a worker's stock duty has drafted good weekly orders for Jitka's brewery in Brno, at level 3. From the delivery notes, the worker proposed a second duty: follow late hop deliveries. Jitka accepts it today and sets its target to level 3. The startup's scale:

```text
Level           The duty ...             Needed before
1 Observe       follows and notes        the owner's yes
2 Anticipate    warns early              its own good record at level 1
3 Prepare       drafts for approval      its own good record at level 2
```

What should the new duty do in its first weeks? *Choose one.*

- **A.** Draft a letter to each late supplier for her approval
- **B.** Warn Jitka early when a delivery may come late
- **C.** Follow the deliveries, and note which ones are late
- **D.** Wait, and follow deliveries once it has evidence

**9.** Roisin grows oysters near Galway. Before she says yes to a new duty, the founder compares three texts:

```text
Roisin wrote:  "Write to a restaurant yourself when its delivery is late.
              Ask me before you cancel one."
The record:   needs approval: [write to restaurant, cancel delivery]
Read-back:    "When a delivery is late, I write to the restaurant.
              I ask you before I cancel a delivery."
```

What should the founder do? *Choose one.*

- **A.** Correct the record, and build the read-back from its fields
- **B.** Leave both, and ask Roisin which of the two she wants
- **C.** Leave the record, and build the read-back from its fields
- **D.** Correct the record, and leave the read-back as it stands

**10.** A physiotherapy clinic in Medellin has these duties. Every night, the worker looks for questions that nobody has answered for two days:

```text
Duty             Status      Source
Visit plan       active      calendar
Supplier bills   paused      supplier mailbox
Room use         proposed    room list
Text reminders   cancelled   text messages
```

Which find may the worker put in the brief as a task? *Choose one.*

- **A.** A therapist's note in the calendar, open for two days
- **B.** A supplier's last reminder, open for nine days
- **C.** A patient's text message, open for six days
- **D.** A question in the room list about Friday, open for three days

**11.** A worker for a printing house in Bandung proposes a duty when it has seen a pattern twice. It raises a question that nobody has answered after two days. After eight weeks:

```text
Proposals accepted                       4 of 24
  pattern seen two or three times        0 of 18
  pattern seen four times or more        4 of 6
Raised questions that were still open    28 of 30
```

The owner has begun to skip the proposals. What should the founder change? *Choose one.*

- **A.** Raise a question only after four days
- **B.** Propose a duty only after four sightings
- **C.** End the proposals, and keep the questions
- **D.** Put all proposals in one monthly list

**12.** At a garden centre in Sligo, Niamh owns the order duty. The duty's rule: shop staff may suggest changes, Niamh decides, and other roles may only read. Four messages arrive in the signed-in chat:

```text
1  Cian, sells plants in the shop:        "Fewer bulbs in June, please."
2  Niamh:                                 "Leave out roses until May."
3  Fergal, the centre's accountant:       "Stop the pots, we are over budget."
4  Una, the owner of the building:        "Niamh agreed to order less soil."
```

Which two should the worker turn into a new version for Niamh's yes? *Choose two.*

- **A.** Cian's message about the bulbs
- **B.** Fergal's message about the pots
- **C.** Niamh's message about the roses
- **D.** Una's message about the soil

**13.** Luz runs boat tours in Cartagena. A worker will confirm bookings for her. It reads the booking mailbox and the staff calendar, and no other source can be added this season. Luz describes the duty and adds: "Don't confirm the small boats when the waves are high." What should the worker do with this sentence? *Choose one.*

- **A.** Give the sentence to the model as advice for each booking
- **B.** Say that it can't see the waves, and leave the small boats to her
- **C.** Ask how high the waves must be, and save her number
- **D.** Read back the duty without this rule, and confirm all boats

**14.** A firm sells pet food in two shops, one in Bursa and one in Eskisehir. Both order from the same three suppliers, and a worker will prepare the weekly orders. Each shop's manager has a budget of their own, and stops all orders in the week when the shop counts its stock. The weeks differ. How should the founder set this up? *Choose one.*

- **A.** As three duties, one for each of the suppliers
- **B.** As one duty for both shops, owned by the head office
- **C.** As one duty for both shops, with two owners
- **D.** As two duties, each owned by the manager of the shop

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** Tolga's own order form says what "small" means, so the sentence fits the duty's scope. A change is still shown back before it applies. (A) is right for an instruction that the worker can't fit to a field. Here the form has already answered the question. (B) is quicker, but a change applies only after Tolga has seen it read back and said yes. (C) is for work that no duty covers. These repairs are in the repair duty now, and he wants them out. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [The architecture](#the-architecture)

**2. C.** The letter belongs to the safety duty, which reads the same mailbox and isn't paused. That duty puts dates in the brief. (A) goes further than the safety duty, which uses the brief. The visit is five days away. (B) is work of the repair duty, which is paused, and nobody has reported a fault. (D) is right for mail that only the paused duty covers (constraint 2). The safety duty is still active. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Key concepts](#key-concepts)

**3. D.** No active duty covers these bills, and Tolga set 1 October for the next question. A declined proposal isn't raised again before the owner's date. (A) is what the worker may do from 1 October. Until then, the answer is still no. (B) goes too far. Tolga gave a date, so he is willing to look at it again. (C) would be right if a duty covered the cleaning bills. The repair duty covers faults that residents report. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [The architecture](#the-architecture)

**4. B.** Tolga has allowed messages to residents about their own reports (constraint 1), and the date comes from an order that he approved. (A) promises a letter in Tolga's name that he knows nothing about. (C) is the rule for an order. For this kind of message, Tolga gave his permission in advance. (D) leaves the resident waiting for a fact that the worker has and may pass on. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [The architecture](#the-architecture)

**5. C.** At 11:20, version 7 was only a proposal, so the request came in under version 6 and keeps it (constraint 2). 200 x 12 = 2,400. (A) asks him to decide something that constraint 2 has settled. (B) delays an offer for which every fact is known. (D) takes the version that was active when the draft was written. The request is older than Karim's yes. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**6. A.** Normally only the owner may pause a duty. This duty names the director as well (constraint 1), and Hanae is signed in and asks for a stop, not for other rules. (B) is right when someone other than the owner wants the duty to do something else. A stop doesn't wait for Karim here. (C) goes on with exactly what she wants to stop before the talk. (D) would be true if the duty named nobody else. This one lets the director stop it. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [The architecture](#the-architecture)

**7. A.** He is signed in at Tarik Cars. The company comes from the sign-in, never from the words of a message (constraint 3). (B) is the next step once he writes from his inbox at Oued Bus. From here, it would reach into another company. (C) puts one company's plans into the record of the other. (D) still takes the company from what he types. A second message proves no more than the first. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.6 Surviving Hostile Input, Interruptions and Other Tenants). Read:* [The rails](#the-rails)

**8. C.** The new duty has Jitka's yes but no record of its own, so it starts at level 1. A target says where a duty is going, not where it stands. (A) is level 3, which the stock duty has earned. Its record doesn't count for another duty. (B) is level 2. It comes when this duty has a good record at level 1. (D) would never start, because the evidence comes from following the deliveries. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.4 Interrupting Only When It Matters). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**9. A.** The record asks for approval of every message, which Roisin didn't want. And the read-back says something different from the record, so it wasn't made from it and can be wrong again. (B) asks for something that her two sentences have already answered. (C) is right when the record holds what the owner said. This one doesn't. (D) repairs today's mistake only. A read-back that isn't made from the record can hide the next one. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [The architecture](#the-architecture)

**10. A.** The worker looks for unassigned work only in the sources of active duties, and the calendar is the only one here. (B) looks more serious, but the owner has paused the one duty that reads this mailbox. (C) comes from a source whose duty has ended, so the worker shouldn't be reading it. (D) comes from a source that only a proposed duty names. A proposal starts nothing. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [The rails](#the-rails)

**11. B.** All 18 proposals from weak patterns were declined, and 4 of the 6 from strong ones were accepted. A higher threshold removes the noise and keeps what is useful. (A) would be right if staff had answered most questions on the third day. Here 28 of 30 were really open. (C) also throws away the four duties that the owner wanted. (D) sends the same 18 weak proposals, only later. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**12. A, C.** The role decides here. Cian is shop staff and may suggest, Niamh may decide, and each change is still read back for her yes. (B) has a good reason behind it. At Ledger Desk an accountant may propose changes, but this duty's rule lets only shop staff do so. Fergal can talk to Niamh, who may then ask for the change. (D) reports what Niamh is said to have agreed. Only Niamh herself can bring that in. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [The rails](#the-rails)

**13. B.** Neither source shows the waves, so the worker can't keep this rule. Luz has to know that, and the small boats stay with a person who can look at the sea. (A) hides the gap. The model doesn't see the waves either, and nobody could check what it did. (C) is the usual way to make a vague word exact. But a number doesn't help when nothing can be compared with it. (D) would be right if the sentence were only a wish about style. Here it drops a safety limit without a word to her. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Your design call: how much can a duty say?](#your-design-call-how-much-can-a-duty-say)

**14. D.** Each manager must be able to stop their own orders while the other shop goes on. That needs a duty with its own scope and owner for each shop. (A) splits the work by supplier, while budgets and pauses go by shop. (B) is simpler, and it is right when one person sets the rules for both. Here a pause would also stop the other shop. (C) lets one manager pause or change the orders of the other. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [The part you build: duties](#the-part-you-build-duties)

</details>

## Submission checklist

- [ ] Nadia's four duties as versioned records, read back and activated by their owner
- [ ] Change, narrow, pause and cancel working from WhatsApp or the chat
- [ ] Discovery: one follow-up in the brief, and one proposed duty accepted and one declined by the owner, with proposals made, accepted and declined recorded
- [ ] `run.md` and `trace.png`
- [ ] **Evals:** the `duties` suite
- [ ] **Tenant isolation:** the cross-tenant suite passes, with this step's new records, events and requests covered for Crescent Sweets
- [ ] **Benchmark records:** set-up effort in the product record
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-05-done` and pushed

## References

- [The ambient worker: the maturity scale](../docs/ambient-worker.md#how-much-initiative-it-has-earned-the-maturity-scale)

---

[← Step 04: Dates, Money and the Record](../step-04-dates-money-and-the-record/) · [Roadmap](../README.md#roadmap) · [Step 6: Triggers, Once per Event →](../step-06-triggers-once-per-event/)
