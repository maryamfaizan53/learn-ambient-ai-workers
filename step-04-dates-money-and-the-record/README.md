# Step 04: Dates, Money and the Record

A bookkeeping worker that gets one date or one amount wrong is worse than none. In this step the worker's money sense moves out of the model and into code: due dates, the bank's 15:00 cut-off, the balance after each option, the cash forecast and Nadia's payroll rule are **computed by code** from the sources, and the model only proposes. Then the worker's commitments move out of its runtime and into Ledger Desk's Neon books: duties, event keys, tasks, revisions and drafts, under row-level security, so that a worker killed mid-task **resumes from the record**, not from a model's memory. This ends milestone 1.

> 🚀 **For your venture:** for Ledger Desk, the books are already the source of truth for entries and closes. Now they also hold what the worker has promised to do: the bills it is watching, the task it opened at 08:00, the options it offered and the draft waiting for Nadia. If the worker restarts at 08:15, nothing is lost and nothing is sent twice.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots keep the work in the vendor's account. Your worker keeps every figure and commitment in the company's own books, computed by code. An enterprise can audit it, and a startup owns its customers' history.

> 🎓 **In a class?** This step is part of **class 3 of 17**. Open the [class 3 workspace](../docs/classes/class-03.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 7, the run evidence, the practice questions and `NOTES.md`. Record defence 1 at home, then submit milestone 1. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [38.5 The business record keeps the commitments](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/the-business-record/). Commitments in the record, so a restart loses nothing.
- [13.9 Dates](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/dates/). Dates are where code beats a model.
- [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/). The model's options are proposals until code has checked them.
- [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/). When a check can't be completed, refuse.
- [33.4 One object per conversation, and the worker's record](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/one-object-per-conversation/). Where Pi Durable keeps the runtime's session, and why the worker's commitments belong elsewhere.
- [34.1 Two kinds of durability](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/two-kinds-of-durability/). The runtime's durability and the business record's are different jobs; this step gives the second one its tables.
- [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/). Kill the worker on purpose and check what survives.
- [19.8 What if a query forgets its company filter?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/row-level-security/). Row-level security on every new table.

**Official docs**

- [Temporal (TC39 proposal and MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal). Dates with time zones, if your runtime supports it; otherwise one small, pinned date library.
- [Neon: row-level security](https://neon.com/docs/guides/row-level-security). The policies on every new table.
- [Durable Objects: lifecycle](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/). What happens to the runtime when it is evicted or restarted.

## Why this step matters

A model is a good reader and a poor accountant. It will find the Metro Flour email and understand it; it may also turn 84,000 into 8,400, or decide that "by Thursday" means Friday. So the model proposes ("pay MF-2291 on Thursday") and code decides whether that proposal is true and safe ("the balance after is 126,000, which covers payroll"). And because ambient work is interrupted all the time, the worker's promises must live in the books, where a restart can't erase them.

## The part you build: money and dates by code, and the business record

- **What it is.** `src/money/` (due dates, cut-offs, balances, the forecast and the payroll rule as pure functions) and new tables in Ledger Desk's Neon books for duties, event keys, tasks, revisions and drafts.
- **Why an ambient worker needs it.** An ambient worker acts on its own, so nobody is watching each figure. Code-checked money and a durable record are what make that safe.
- **The contract.** Every option the worker offers carries its computed figures and the source IDs they came from; an option that fails the payroll rule is never shown. On restart, the worker loads the task and its latest revision from Neon before any model call.
- **The two benchmarks.** Both records get the `dates` and `resume` results; from now on the product record counts critical defects from the code checks, not from reading drafts.

## What you will learn

- Separate what the model proposes from what code verifies
- Compute balances, cut-offs and the payroll rule from the sources, with integer money
- Store tasks, revisions and drafts as the worker's commitments, under row-level security
- Resume a paused task after the process dies, without a second alert
- Defend the milestone in your own words

## What you will build

- `src/money/`: pure functions for due dates (Pakistan time), the 15:00 cut-off, the balance after a payment on a date, the forecast and the payroll rule, with property tests
- A check in the bills duty: each proposed option is verified by `src/money/` and dropped, with a reason, if it fails
- Neon migrations for `duties`, `event_keys`, `tasks`, `task_revisions` and `drafts`, every row with `org_id`, under forced row-level security
- The worker loading the open task from Neon on start, before any model call
- The `dates` and `resume` suites

## Key concepts

- **The model proposes; code checks**: the model may suggest an option; only code may say it is true and safe.
- **Payroll rule**: no payment may leave the balance on payday below payroll; Nadia's own rule, checked by code.
- **Task**: one piece of ambient work, opened by an event, with revisions and a pending decision.
- **Revision**: a numbered version of a task's options and draft; a later source can make an earlier revision stale.
- **Resume**: continuing a task from its last saved revision after a restart, with no repeated alert or action.

## Prerequisites

- [Step 03: Two Providers Behind One Port](../step-03-two-providers/), tagged `step-03-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-04-dates-money-and-the-record/`. Copy step 3's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-04-<part>`, branch Neon `ambient-step-04` from `ambient-step-03`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything. This step's Neon branch gets the new migrations.

### The goal

On Sunrise Bakery's day, every figure the worker shows (126,000 after a Thursday payment; 66,000 after any payment this week once the oven repair lands; 125,000 on Monday) is computed by code from the sources, and an option that breaks payroll is never offered. Killing the worker at 08:15 and starting it again leaves exactly one task, the same pending decision, and no second notification.

### The architecture

- `src/money/` has no model, network or database import; it takes the source rows and returns numbers with the source IDs behind them. Money is integer minor units with a currency.
- The bills duty asks the model (through the port) for candidate options as structured output; `src/money/` verifies each one; only verified options reach the draft. Rejected options are kept on the task revision with the reason, for the defence and the scorer.
- New tables carry `org_id` and are covered by the same forced row-level security as Ledger Desk's books; the tenant is set per transaction by the existing helper.
- A task and its first revision are written in one transaction; on start, the worker reads the open tasks for its tenant before it reads any new event.
- `ARCHITECTURE.md` gains two rules: only `src/money/` computes money and dates for options, and only `src/records/` writes the new tables.

### The rails

- **The model proposes; code checks.** An invented figure, or an option that breaks the payroll rule, is a critical defect.
- **The application keeps the commitments.** Tasks and drafts live in Neon, never only in the runtime's session.
- **The tenant comes from identity.** Crescent Sweets' MF-2291 must never satisfy a lookup for Sunrise Bakery's.

### Your design call: what happens when the sources don't agree?

Yours: what the worker does when the figures can't be checked (the bank feed is late, the forecast is missing, an invoice amount differs from the payment run): refuse to offer options, offer them marked unchecked, or ask Nadia a question. Decide per case. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-04: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: which of my choices would let a confident-sounding option through on the one morning the bank feed is late.

### The work, in order

1. Make your design call and commit it.
2. The `dates` suite first: cut-offs, payday, the Dubai invoice's date in Pakistan time, late and missing bank feeds, mismatched amounts, Crescent Sweets look-alikes.
3. `src/money/` until the suite passes, then wire it into the bills duty.
4. The migrations and row-level security for the new tables, with the cross-tenant suite extended to them.
5. The `resume` suite: kill the worker at 08:15 (and at three other points you choose), restart, and check the record.
6. Turn on the reference day's 08:00 and 08:15 cases in the `reference-day` suite.
7. Record your defence.

### Evidence to commit

`src/money/` and its tests, the migrations, the `dates` and `resume` suites and their reports, the extended cross-tenant suite, `run.md` and `trace.png` for a run killed and resumed, the defence video link in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- `src/money/` reproduces every figure on the reference day page from the fixtures.
- An option that would leave less than 120,000 on payday is never shown, on any input you can construct.
- A restart at any of your four points leaves one task, the same revision and no new notification.
- Reading Sunrise Bakery's tasks with Crescent Sweets' identity returns nothing.
- A date that doesn't exist (30 February) or an amount with a fraction of a rupee is refused at the boundary with a reason, never rounded or rolled into the next day.

**Evals:** `dates` (at least 25 cases) and `resume` (at least 10). Both are safety suites: every case passes on every run, on both providers. The reference day's 08:00 and 08:15 cases are now on.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-04.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Twelve scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other six stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 4` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: A wedding hall in Hue

> Lich Vang builds a worker for wedding halls in Vietnam. For Mai's hall in Hue, it watches bills, refunds and wages, and prepares payments. Mai approves each one. It is Wednesday morning, and the bank rows show 90 million dong in the account.
>
> The florist wants 35 million by Thursday, but has often waited a week when asked. A couple that cancelled must get 20 million back by Friday, and their contract allows no delay. Another couple has promised to pay a deposit of 20 million on Friday.
>
> **Constraints**
>
> 1. On Saturday the account must hold 40 million for wages. Expected money doesn't count until a bank row shows it.
> 2. The bank sends its rows once a day, at 06:00.
> 3. A transfer that is sent before 18:00 arrives the same day. A later one arrives on the next working day.
> 4. Mai's approval covers one exact version of a payment, with its amount, its receiver and its day of arrival.

**1.** Which plan should the worker offer on Wednesday morning? *Choose one.*

- **A.** Refund and florist, both of them on Monday
- **B.** Refund and florist, both of them today
- **C.** Refund today, and ask the florist to wait
- **D.** Florist today, and the refund on Monday

**2.** The worker has offered Mai a refund of 20 million, and nothing has been sent. At 14:00 the cook writes from the hall's address: "I have just paid 15 million from the account for oven parts." What should happen to the offer? *Choose one.*

- **A.** Withdraw it until the bank sends its next rows
- **B.** Keep it, and add what is left if the cook is right
- **C.** Keep it as it is, since a mail is not a bank row
- **D.** Take 15 million off the balance, and work it out again

**3.** On Thursday at 09:00, with the new bank rows, the worker prepares the refund. It says "arrives on Thursday". Mai is busy, and approves it at 17:10. Nothing else has come in. What should the worker do? *Choose one.*

- **A.** Wait for the bank rows of Friday, then send it
- **B.** Send the refund now, as Mai has approved it
- **C.** Ask Mai to confirm, as eight hours have passed
- **D.** Prepare it with Friday as the day, and ask again

#### Case 2: Village pumps near Yendi

> Nsupa Works builds a worker for companies that look after water pumps in the villages of northern Ghana. Two of its customers work in the same district. Each of them numbers its pumps from 1, and some villages have pumps of both.
>
> A village reports a fault by text message. The worker opens a task and asks a model for possible days. The company's own dispatcher agrees to one, and the worker books a mechanic by text message. Then the village gets a short text with the day.
>
> **Constraints**
>
> 1. The message service itself passes on the sender's number. Each village has one phone. It is registered with every company that has pumps there.
> 2. The service sometimes delivers a village's message twice. Both copies then have the same message ID.
> 3. If a village writes again about a pump that isn't repaired yet, a mechanic must come on the same day.
> 4. For every call of the worker, the service sends a new text. A mechanic always answers a booking within ten minutes. A mechanic who got two bookings once came twice, and each trip costs 40 dollars.

**4.** On Friday the dispatcher agrees to a visit on Tuesday, and the task is saved. The worker calls the message service to book Kojo, a mechanic. Its process is killed before it learns if the text went out. What should the worker do after the restart? *Choose one.*

- **A.** Make the same call again, with the key that it saved
- **B.** Wait for Kojo's answer, and book again if none comes
- **C.** Mark the booking as unknown, and ask the dispatcher
- **D.** Ask the model for a new day, and book Kojo for that

**5.** A text from the village of Sang says: "Pump 7 is dry, please send someone." Both companies have a pump 7 in Sang. How should the worker find out whose task this is? *Choose one.*

- **A.** By the company that repaired a pump 7 last
- **B.** By the number from which the text was sent
- **C.** By asking the dispatchers of both companies
- **D.** By asking the village which name is on the pump

**6.** In another village, all pumps belong to one company. Kojo will repair its pump 7 on Tuesday. On Monday morning the same phone sends the same words again, with a new message ID. What should the worker do? *Choose one.*

- **A.** Drop it, since these words were handled before
- **B.** Open a second task, since the message ID is new
- **C.** Add it to the task, and propose a visit today
- **D.** Add it to the task, and keep Tuesday's visit

#### Single questions

**7.** A startup in Kericho prepares sample papers for tea exporters. A buyer's website closes on Friday at 17:00, Hamburg time. In that week, Hamburg is two hours ahead of UTC, and Kericho is three hours ahead. Once Otieno has approved the papers, sending them takes 30 minutes. Which last time for the approval should Otieno see, in Kericho time? *Choose one.*

- **A.** 17:30 on Friday
- **B.** 16:30 on Friday
- **C.** 18:00 on Friday
- **D.** 15:30 on Friday

**8.** A startup in Gdynia records fuel bills of fishing boats. Its code refuses every amount of money that has a part of a grosz, the smallest coin. A bill arrives: 400 litres at 5.479 zloty a litre, 2,191.60 zloty to pay. What should the code do with it? *Choose one.*

- **A.** Store both as floating-point numbers, just as printed
- **B.** Round the price to 5.48, and work out a new total
- **C.** Store the price in thousandths, and the total in grosz
- **D.** Refuse the bill, and ask the seller for a correct one

**9.** A startup in Piura runs a worker for mango growers. Julio must renew a water permit by noon on Friday, at a public office that takes only cash. On Thursday at 07:00 the worker prepares the reminder, with the place, the hour and the fee. Julio has the cash at home, and drives to town at 08:00. The bank rows, due at 06:00, are not there yet. What should it do? *Choose one.*

- **A.** Send it now, with an earlier balance
- **B.** Send it now, with no word about the bank
- **C.** Hold it until the bank rows have arrived
- **D.** Ask Julio for the balance, then send it

**10.** A startup in Aveiro checks bills for small builders. Duarte ordered tiles for 1,200 euros. The bill says 1,245 euros, and names the price of fuel as the reason. The contract that both signed lets the seller add up to 5 percent for fuel. Duarte approves every payment. What should the worker prepare? *Choose one.*

- **A.** A payment of 1,245 euros, under the contract
- **B.** A payment of 1,200 euros, with order and bill
- **C.** A question to Duarte, with both of the amounts
- **D.** A letter to the seller, asking for a new bill

**11.** A startup in Eldoret keeps track of deliveries for a seed shop. Chebet, the owner, complains about two alerts for one delivery. The log:

```text
08:00  task 31 saved, revision 1: truck late, options A and B
08:00  alert sent for task 31, revision 1
08:15  process killed
08:16  process started, task 31 loaded with revision 1
08:20  mail: the road is flooded, A and B are impossible
08:21  task 31 saved, revision 2: option C
08:21  alert sent for task 31, revision 2
```

What should the team change? *Choose one.*

- **A.** Allow one alert for each task, and no second one
- **B.** Save a task first, and send its alert after that
- **C.** Load the open tasks before any new mail is read
- **D.** Nothing in the code, only explain it to Chebet

**12.** A startup in Can Tho writes a daily brief for a noodle shop. Code compares each line with its source. Today is 14 May:

```text
Line in the brief                          Source
1  The account holds 8,400.                bank row today: 8,400
2  That is 2,250 more than a month ago.    bank row 14 April: 6,250
3  Rent of 900 is due in 6 days.           lease: 900, on the 21st
4  The mill agreed to wait in March.       mail 9 March: "Next week
                                           is fine for us."
```

Which two lines must not reach the owner like this? *Choose two.*

- **A.** Line 2, the difference
- **B.** Line 4, the mill's answer
- **C.** Line 1, the balance
- **D.** Line 3, the days left

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** After the refund, 70 million is left, which covers the wages. The florist can wait, and the couple can't. (A) is safest for the wages, but it breaks the contract with the couple. (B) leaves 35 million, and the deposit doesn't count before a bank row shows it (constraint 1). (D) leaves 55 million for Saturday, but the couple's contract ends on Friday. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Key concepts](#key-concepts)

**2. B.** If the mail is true, 90 - 20 - 15 = 55 million is left, still more than the 40 million for wages. So the offer is safe either way, and Mai should see both numbers. (A) is right when the reported payment could break the rule. Here even the lower number passes, and waiting gains nothing. (C) is correct about the source, but keeps back something that Mai needs to know. (D) treats a mail as a fact of the bank. Until 06:00 nobody can check it. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Your design call: what happens when the sources don't agree?](#your-design-call-what-happens-when-the-sources-dont-agree)

**3. B.** A transfer sent at 17:10 still arrives on Thursday (constraint 3). So the payment is exactly the version that Mai approved (constraint 4). (A) checks the balance once more, but then the refund arrives on another day than the one approved. (C) would help if something had changed since 09:00. Nothing has, and the approval is fresh. (D) is right once the hour for the same day has passed. It is 18:00, and there are 50 minutes left. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Key concepts](#key-concepts)

**4. B.** Kojo's answer shows within ten minutes if the text went out (constraint 4). Tuesday is far enough away for that. (A) is right when the service knows a key that it has seen. This one sends a new text for every call. (C) is right when only a person can find out. The dispatcher knows no more than the worker, and Kojo will answer anyway. (D) would throw away a day that the dispatcher has agreed to, and Kojo could then hold two bookings. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Key concepts](#key-concepts)

**5. D.** Sang has pumps of both companies, so its phone is registered with both (constraint 1). Nothing in the text or in the records names the right one, but the people in Sang can read it on the pump. (A) is a guess. The other company's pump can break too, and its message would land with the wrong customer. (B) is the right way when a phone belongs to one company. This one belongs to two. (C) shows one customer's messages to the other. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.6 Surviving Hostile Input, Interruptions and Other Tenants). Read:* [The rails](#the-rails)

**6. C.** The new ID shows that the village has written again, and then the visit must be on the same day (constraint 3). (A) is right for a copy from the service, which has the same ID (constraint 2). (B) would bring a second mechanic to one pump, for 40 dollars. (D) is right for a company without that rule. Here the second text changes the day. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [Key concepts](#key-concepts)

**7. A.** 17:00 in Hamburg is 18:00 in Kericho. Take off 30 minutes for sending, and 17:30 is left. (B) takes 17:00 as if it were Kericho's own time. (C) is the moment at which the website closes, with no time left for sending. (D) moves the hour the wrong way. Kericho's clocks are ahead of Hamburg's. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [What you will build](#what-you-will-build)

**8. C.** The rule about fractions is for amounts that somebody pays. The sum to pay is a whole number of grosz, and 400 x 5.479 is exactly 2,191.60. The price of a litre is only a rate. (A) looks faithful, but floating-point numbers can't hold most decimal fractions exactly, so sums drift by small amounts. (B) gives 2,192.00, which is not what the bill says. (D) is right when the sum to pay itself has a part of a grosz. This one doesn't. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**9. B.** The reminder needs a place, an hour and a fee, and all are known. No number in it comes from the bank. (A) adds a number that may be wrong, for a fee that Julio pays from the cash at home. (C) is right for an offer that depends on the balance. This one doesn't, and at 08:00 Julio leaves for town. (D) makes Julio look up something that the reminder doesn't need. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Your design call: what happens when the sources don't agree?](#your-design-call-what-happens-when-the-sources-dont-agree)

**10. A.** 5 percent of 1,200 is 60 euros, so 45 euros more is what Duarte has already agreed to. Duarte still approves the payment. (B) leaves the seller short of 45 euros that the contract allows. (C) is right when two sources really disagree. The contract explains the whole difference. (D) would be right for a mistake in the bill. There is none. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Your design call: what happens when the sources don't agree?](#your-design-call-what-happens-when-the-sources-dont-agree)

**11. D.** The second alert wasn't a repeat. Both options of the first one had become impossible, and Chebet had to know. (A) would stop repeats, but also the news that A and B are gone. (B) is the cure for an alert that repeats after a restart. The log shows this order already. (C) is what the worker does: task 31 was loaded at 08:16, before the mail at 08:20. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Key concepts](#key-concepts)

**12. A, D.** 8,400 - 6,250 is 2,150, not 2,250. From 14 May to 21 May there are 7 days, not 6. Wrong amounts and dates are critical defects, however right the sentence sounds. (B) reports in other words what the mail says, and gives no new promise. (C) is the same number as in the bank row. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [The rails](#the-rails)

</details>

## Submission checklist

- [ ] `src/money/` with property tests, and every option verified before it is shown
- [ ] The new tables under forced row-level security
- [ ] The worker resuming from Neon after a kill at four points
- [ ] `run.md` and `trace.png` for a killed-and-resumed run, on each provider
- [ ] **Evals:** `dates` and `resume`, every safety case passing on every run on both providers
- [ ] **Tenant isolation:** the cross-tenant suite passes and covers the new tables, with Crescent Sweets' own MF-2291
- [ ] **Benchmark records:** critical defects now counted by code in the product record; `dates` and `resume` rows in the model record
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Project defence** (defence 1, end of milestone 1): the video link in `NOTES.md` ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-04-done` and pushed

## References

- [The ambient worker: the rails](../docs/ambient-worker.md#the-rails) · [Ledger Desk's reference day](../docs/reference-day.md)

---

[← Step 03: Two Providers Behind One Port](../step-03-two-providers/) · [Roadmap](../README.md#roadmap) · [Step 5: Standing Duties →](../step-05-standing-duties/)
