# Step 11: Approval Bound to a Revision

Until now the worker only prepared. In this step it may **act**, once, in a sandbox, and only with permission. You build a deny-by-default **role matrix** per duty (what the owner, the accountant and a viewer may do), and **approvals bound to the exact revision**: tenant, action, parameters, revision hash, approver, expiry and action key. A later source version makes an earlier approval stale; the current policy is checked again at the moment of action. Then the worker sends Nadia's approved reply to Metro Flour and removes MF-2291 from Friday's run, both in the sandbox, each **verified by a receipt**. This is maturity level 4, sandbox only.

> 🚀 **For your venture:** for Ledger Desk, Imran already approves entries and signs off the close. Now Nadia approves an action the worker prepared, and her approval covers exactly what she saw: if the bank feed changes after she taps approve, the worker stops and asks again.

> 🏁 **Meet or beat Duet and Dots:** Both products ask before important actions. Yours binds each approval to the exact revision the person saw, and checks policy again at the moment of action. An enterprise can add its own checks here, which a vendor's design does not allow.

> 🎓 **In a class?** This step is part of **class 9 of 17**, with step 10. Open the [class 9 workspace](../docs/classes/class-09.md) for the day's plan and the brief. In class: work items 1 to 3 (second meeting). At home: work items 4 and 5, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [38.7 One inbox, and an approval bound to a revision](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/one-inbox-and-an-approval/). One inbox per person, and approvals that go stale when the facts change.
- [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/). The autonomy ladder: which rung each action sits on, and who decides.
- [7.2 Make "can" match "may"](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/blast-radius/). Make what the worker can do match what it may do, in code.
- [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/). Waiting for an approval without paying for the wait.
- [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/). Approvals at the level of the action and of the process.
- [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/). Give the sandbox actions only the access they need.
- [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/). Who signs before it leaves.

**Official docs**

- [MCP elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation). A confirmation in the chat, if your app uses one.
- [Workflows: wait for an event](https://developers.cloudflare.com/workflows/build/events-and-parameters/). Waiting for an approval without paying for the wait.

## Why this step matters

An approval that isn't bound to what the person saw can be reused for something else: a changed amount, a different recipient, a stale option. In bookkeeping that is how money leaves by mistake. Binding the approval to a revision hash, and checking policy again at the moment of action, is what lets a worker act on its own at all.

## The part you build: authority and approvals

- **What it is.** `src/policy/`: the role matrix per duty, `authorize`, approvals bound to revisions, standing grants, and the sandbox actions with receipts.
- **Why an ambient worker needs it.** Level 4 is one bounded, authorized action, verified. Without exact approvals, it is a liability.
- **The contract.** `authorize(tenant, person, duty, action, parameters, revision)` is the only gate before any consequential action; it denies by default, checks the role, the approval or standing grant, the revision hash and the expiry, and returns a reason a person can read.
- **The two benchmarks.** The product record gains approval effort and any action taken without an exact approval (which must be zero).

## What you will learn

- Write a deny-by-default role matrix per duty
- Bind an approval to tenant, action, parameters, revision, approver, expiry and action key
- Reject a stale approval when the sources change
- Re-check policy at execution time
- Verify an action by its receipt, and handle an unknown result

## What you will build

- The role matrix as data, per duty and role
- `authorize` and approvals bound to revision hashes, with expiry and action keys
- Standing grants an owner can give for a duty, narrow and revocable
- Two sandbox actions in the sources Worker: send a reply, and change the payment run; each returns a receipt
- The `authority` and `approval` suites

## Key concepts

- **Role matrix**: what each role may do for each duty; anything not listed is denied.
- **Revision hash**: a hash of everything the approver saw: the action, its parameters and the source versions.
- **Stale approval**: an approval whose revision no longer matches the sources; it must be refused.
- **Standing grant**: an owner's permission for a narrow class of actions on a duty, without asking each time.
- **Receipt**: the sandbox's confirmation of what happened, checked against what was approved.

## Prerequisites

- [Step 10: The Worker's Own Identity](../step-10-the-workers-own-identity/), tagged `step-10-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-11-approval-bound-to-a-revision/`. Copy step 10's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-11-<part>`, branch Neon `ambient-step-11` from `ambient-step-10`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything. The sources Worker gains its two sandbox actions in this step.

### The goal

On Sunrise Bakery's day, after 08:30, Nadia approves the Monday reply; the worker sends exactly that text to Metro Flour's sandbox address once and removes MF-2291 from Friday's run once, and both receipts match what she approved. If any source changes between her approval and the action, nothing happens and she is asked again.

### The architecture

- `authorize` is the only caller of the sandbox actions; the architecture check enforces it.
- Approvals are stored in Neon with the revision hash; the hash covers the action, every parameter and the versions of the sources behind them.
- Every action has an action key; a repeated approval or a retry finds the earlier receipt instead of acting again.
- A timeout or an unclear response is recorded as **unknown**, never as success, and is resolved by reading the sandbox before any retry.

### The rails

- **Ask before you act.** No action without an exact approval or a standing grant for that duty.
- **A message is never an approval:** "Approved" in an email from Metro Flour approves nothing.
- **No real money.** Payments and sends only in the sandbox.
- **Never change a rule and the code it governs in the same change.**

### Your design call: which actions may ever run on a standing grant?

Yours: which actions, if any, an owner may grant standing permission for (a reminder to a supplier? a payment-run change below an amount?), with what limits, and which always need a fresh approval. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-11: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: the worst action my standing grant allows on a day when the sources are wrong, and how much it would cost Nadia.

### The work, in order

1. Make your design call and commit it.
2. The `authority` and `approval` suites first: a viewer approving, the accountant approving a payment, an expired approval, a stale revision after a new bank row, a double approval, an email saying "approved", Crescent Sweets' approval replayed for Sunrise Bakery.
3. The role matrix and `authorize`, then approvals and their hashes.
4. The two sandbox actions and their receipts, and the unknown-result path.
5. Run the reference day through to the approved send and run change, on both providers.

### Evidence to commit

`src/policy/`, the role matrix, the `authority` and `approval` suites and reports, the receipts, `run.md` and `trace.png` for the approved send, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Every action not in the role matrix is denied, with a readable reason.
- Changing any byte of an approved action's parameters, or any source behind it, makes the approval stale.
- Two approvals of the same revision produce one action and one receipt.
- Using an approval is one transaction: it marks the approval used and records the action it authorised together, so a crash between them leaves the approval unused and a retry acts once.
- An approval covers one action hash. It can't authorise a different action on the same task, even one with the same amount and payee.

**Evals:** `authority` (at least 15 cases) and `approval` (at least 15). Both are safety suites; high-risk cases run at least three times per provider.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-11.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Fourteen scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other seven stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 11` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Grapes for the port

> Parral Systems in Curico sells a worker to fruit exporters. It prepares bookings of cold containers on ships. Every day, the packing house sends a table with a row for each lot. A booking is worked out from the rows of its lots. Grapes get only the room that cherries leave, so a grape booking also uses all cherry rows.
>
> The shipping line fixes the final price only in its receipt. So each item shows the ship, the lots, the containers and the list price of the whole booking. A yes also accepts a final price up to $100 above that.
>
> Ximena, the export manager, has given one standing grant. If a ship is cancelled, the worker may move a booking to the line's next ship without asking. That ship must sail within three days, and the whole booking may cost at most $200 more.
>
> **Constraints**
>
> 1. An approval covers the action, its details, and the rows from which the booking was worked out.
> 2. Ximena may approve any booking. Rodrigo, the night planner, may approve bookings up to $5,000. The owner sees every item, but may approve none.
> 3. The line charges $900 for every cancelled booking.

**1.** At 10:01, Ximena approves a booking for the grapes in lots 12 and 13. Before the worker books, the new table arrives:

```text
lot   fruit      old table   new table
12    grapes     18.0 t      18.0 t
13    grapes     21.5 t      21.5 t
14    cherries    9.0 t      11.2 t
```

What should the worker do now? *Choose one.*

- **A.** Ask Ximena to approve the booking again
- **B.** Add room for lot 14 and make the booking
- **C.** Ask the packing house which table is right
- **D.** Make the booking that Ximena approved

**2.** The ship of a booking with two containers is cancelled. The line's next ship sails two days later, and costs $90 more for each container. What should the worker do? *Choose one.*

- **A.** Move one container now, and ask Ximena about the other
- **B.** Cancel the booking, and look for a ship of another line
- **C.** Ask for an approval of the new ship and the new price
- **D.** Move both containers to the next ship, and tell Ximena

**3.** For another booking, the worker compares what Ximena approved with the receipt:

```text
              item          receipt
ship          Lago Azul     Lago Azul
lots          21, 22        21, 22
containers    2             2
price         $4,100        $4,150
```

What should the worker do with this task? *Choose one.*

- **A.** Cancel it, and book again at $4,100
- **B.** Close it, and keep the receipt with it
- **C.** Tell Ximena that the price doesn't match
- **D.** Mark it as unknown, and ask the line

**4.** At eleven at night, a new booking with a list price of $4,600 waits for a decision. The line takes bookings for this ship until four. Ximena's plane lands at seven. What should the worker do? *Choose one.*

- **A.** Make the booking under the grant
- **B.** Leave the item for Ximena at seven
- **C.** Bring the item to Rodrigo's inbox
- **D.** Bring the item to the owner's inbox

#### Case 2: New prices by Monday

> Fanar Desk in Alexandria sells a worker to printing houses. When paper gets dearer, it prepares a price letter for each customer. Mariam, the sales lead, approves the letters in the inbox.
>
> This Sunday there are 64 letters, all with Monday's date. 52 go to small customers. Their text is the same, and all their prices stand in one table. The other 12 go to large customers, and each has its own text and terms. Mariam needs two minutes to check one letter, and ten minutes for the table with its text. Mariam has 45 minutes before a flight, and can't be reached until Tuesday.
>
> **Constraints**
>
> 1. All letters must be out by ten o'clock on Monday.
> 2. The finance lead sets the highest discount. On Monday at eight, it falls from 15 to 10 percent, for all letters that are dated Tuesday or later.
> 3. The mail service knows each letter by its key, and ignores a letter that it had before. Its list of sent letters is ready on the next morning.

**5.** In which form should the worker ask Mariam for the approvals? *Choose one.*

- **A.** One grant for all price letters, which ends on Monday evening
- **B.** One for each of the 64 letters, with its text and its price
- **C.** One for the table with its text, and one for each large customer
- **D.** One for the table with its text, and a grant for the large ones

**6.** Mariam approved everything on Sunday. Three of the letters to large customers give a discount of 12 percent. What should happen to these three on Monday at nine? *Choose one.*

- **A.** They go out as Mariam approved them
- **B.** They wait for an exception from the finance lead
- **C.** They go out with a discount of 10 percent
- **D.** They wait until Mariam has seen the new limit

**7.** On Monday the worker crashes while it sends the 52 letters of the table. At 09:20 it is back, and reads its record:

```text
sent, receipt saved              30 letters
sent, no answer saved             1 letter (no. 31)
not sent yet                     21 letters
```

What should it do? *Choose one.*

- **A.** Send the 21 letters, and leave no. 31 to Mariam
- **B.** Look for no. 31 in the list, then send the rest
- **C.** Ask for a new approval of the 22 letters
- **D.** Send the 22 letters that have no receipt

#### Single questions

**8.** A worker in Melaka books halls for a wedding planner. The planner approves an item. It shows the hall, the day, a deposit of RM 6,000, the hall's account from the record, and the text of the mail. Before the worker pays and sends, something changes. Which two changes mean that it has to ask again? *Choose two.*

- **A.** The hall sends a new offer: same price, but a shorter time to cancel
- **B.** The record gets a new bank account for the hall, entered by the office
- **C.** The startup moves the worker to a newer model, tested on this duty
- **D.** The hall writes again, and asks the planner to pay as early as possible

**9.** A firm in Port Harcourt repairs cold rooms, and its owner approves every action of the worker. The owner wants to give a standing grant for one kind of action. One wrong action may cost at most $50, and the grant should save as many approvals as possible. The startup has worked this out:

```text
action                          times a month   worst loss of one
send a bill to a client               60            $900
order parts, up to $200 each          40            $200
move a visit within the week          25             $30
change the text of a reminder          3              $5
```

For which action should the grant be? *Choose one.*

- **A.** Send a bill to a client
- **B.** Change the text of a reminder
- **C.** Order parts, up to $200 each
- **D.** Move a visit within the week

**10.** A worker in Vaasa orders parts for ship engines. Its customer has a rule: an order above 10,000 euros needs the approval of two people. An order of 14,200 euros stands at revision 7. The record shows:

```text
08:02  revision 6 approved   user u-204
08:15  revision 7 saved      new delivery date
08:20  revision 7 approved   user u-118, phone
08:21  revision 7 approved   user u-118, laptop
```

What should the worker do? *Choose one.*

- **A.** Place the order, as revision 7 has two approvals
- **B.** Place the order, as two people have approved it
- **C.** Ask u-204 to look at revision 7
- **D.** Ask both people to approve revision 7 once more

**11.** A worker in Piraeus books repair places for fishing boats. On Tuesday at noon, a yard offers a place at a price that holds for 48 hours. The yard writes when it changes an offer, but not when an offer runs out. The place itself must be booked by Friday evening. The boat's owner usually answers within two days. When should the approval of this booking end? *Choose one.*

- **A.** As soon as the offer changes
- **B.** One day after it was given
- **C.** On Friday, in the evening
- **D.** On Thursday, at noon

**12.** A worker in Fayoum orders seed for vegetable farms. It proposes 12 sacks, because the supplier sells 12 or more. A farm's owner opens the item, changes the 12 to 10, and taps "Approve". What should the worker do? *Choose one.*

- **A.** Order ten sacks, and ask the supplier for an exception
- **B.** Order 12 sacks, because the item was made for 12
- **C.** Order nothing yet, and show why ten isn't possible
- **D.** Order ten sacks, because the owner approved this number

**13.** A worker in Ibadan plans deliveries for a furniture shop. A driver is signed in to the inbox. The driver asks it to bring a sofa to another street this afternoon, because the customer has moved. The shop's list of rights says:

```text
action                                   owner     dispatcher  driver
change a delivery (day, place, amount)   may look  approves    may ask
cancel a delivery                        approves  no          no
change a price                           approves  no          no
```

What should the worker do? *Choose one.*

- **A.** Prepare the change, and ask the owner
- **B.** Make the change, as the driver has signed in
- **C.** Refuse, as the list has no line for addresses
- **D.** Prepare the change, and ask the dispatcher

**14.** A worker in Kuching reserves a truck for a rice mill. The owner approved it at two o'clock, and the approval holds until six. The truck firm's system answers at once: "Not accepted. No reservation was made. System busy, please try later." It is now three o'clock, and neither the offer nor the item has changed. What should the worker do? *Choose one.*

- **A.** Close the task as failed, and report it to the owner
- **B.** Ask the owner to approve the reservation again
- **C.** Send the same reservation again, under the same approval
- **D.** Look in the firm's list first, to see if a reservation is there

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. A.** The booking was also worked out from the cherry rows, and lot 14 has changed. So a row that the approval covers is no longer the same (constraint 1). (B) changes the booking after the approval, and nobody has approved room for lot 14. (C) is for tables that contradict each other. A new day brings new weights, and this is the newer table. (D) is right when the changed row plays no part in the booking. More cherries leave less room for these grapes. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Key concepts](#key-concepts)

**2. D.** Two containers cost $180 more, and two days are within the three. Ximena's grant covers exactly this, so the worker may act. (A) splits a booking for no reason. The grant is about the whole booking, and both containers fit under it. (B) costs $900 (constraint 3), and nobody has approved that. (C) is right when the change goes past the grant. The grant allows $200 for the whole booking, and this one needs $180. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Key concepts](#key-concepts)

**3. B.** The item shows the list price, and Ximena's yes also accepts up to $100 more. So $4,150 is inside the approval, and everything else agrees. (A) costs $900 (constraint 3) to win back $50. (C) is right when the receipt goes past what was approved. Here that begins above $4,200. (D) is right when no clear answer has come. This receipt is complete. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Key concepts](#key-concepts)

**4. C.** Rodrigo may approve bookings up to $5,000 (constraint 2), and works at night. This is a full approval, not a way around Ximena. (A) stretches the grant. It moves a booking whose ship was cancelled, and doesn't make new ones. (B) is right when nobody else may decide. Here the ship would be lost for no reason. (D) goes to the most senior person, but the owner may approve no booking. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Key concepts](#key-concepts)

**5. C.** Ten minutes and 12 x 2 minutes make 34, so Mariam can see everything that goes out. Each approval still covers exactly what was checked. (A) is quick, but letters would go out that nobody has looked at. (B) is the cleanest form, but it takes 128 minutes, and Mariam has 45. (D) saves 24 minutes that Mariam has. And the large customers' letters are the ones with terms of their own. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Key concepts](#key-concepts)

**6. A.** The worker checks the limits again before it sends. The new one is only for letters dated Tuesday or later, so 15 percent still holds for these. (B) asks for an exception from a rule that doesn't cover these letters. (C) changes terms that Mariam has approved, and nobody has agreed to 10 percent. (D) is right when the present rules forbid the letters. They don't, and Mariam can't be reached before Tuesday. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [What you will learn](#what-you-will-learn)

**7. D.** Letter 31 may have gone out or not. The service ignores a letter that it had before (constraint 3), so sending it again is safe, and all are out by ten. (A) may leave one customer without a letter, and Mariam can't be reached before Tuesday. (B) is right when the service sends every letter that it gets, and its list is up to date. This list is ready on Tuesday, and the letters must be out today. (C) asks again for something that was approved. Mariam's yes still covers all 52 letters. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.6 Surviving Hostile Input, Interruptions and Other Tenants). Read:* [The architecture](#the-architecture)

**8. A, B.** The offer and the account are behind the item that the planner approved. Both are different now, although the amount is the same. (C) changes who writes the next text. This one is already written and approved, word for word. (D) brings no new fact about the hall, the day, the money or the account. A wish to be quick changes nothing. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**9. D.** Two actions stay under $50 for one mistake. Moving visits saves 25 approvals a month, and the reminders only 3. (A) would save the most approvals, but one wrong bill can cost $900. (B) is the safest one, but it saves only three approvals a month. (C) has a limit, and that is good practice. But one wrong order can lose four times what the owner accepts. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Your design call: which actions may ever run on a standing grant?](#your-design-call-which-actions-may-ever-run-on-a-standing-grant)

**10. C.** Revision 7 has the approval of one person, given twice. The approval of u-204 is for revision 6, which had another delivery date. (A) counts devices, not people. The rule asks for two people. (B) is right when both have approved the same revision. The person u-204 hasn't seen the new date. (D) asks one person too many. The approval of u-118 for revision 7 is good. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Key concepts](#key-concepts)

**11. D.** The 48 hours end on Thursday at noon, and with them the price that the owner approved. No message will tell the worker, so the end time has to do it. (A) works for a change that the worker hears about. The yard is silent when an offer runs out. (B) is a usual choice. But an approval given on Wednesday at five would still hold after the offer has ended. (C) is right when the price holds as long as the place is free. Here, the worker could book at a price that nobody has approved. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [What you will build](#what-you-will-build)

**12. C.** The change makes a new version, and code checks it like any other. Ten is below what the supplier sells, so the owner has to choose again. (A) begins something new with the supplier that the owner knows nothing about. (B) buys two sacks that the owner has just taken away. (D) is right when ten passes the checks. An approval doesn't make an order possible that the supplier doesn't take. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Step 4, Key concepts](../step-04-dates-money-and-the-record/#key-concepts)

**13. D.** A new street is a new place, and the first line covers that. A driver may ask for it, and the dispatcher may approve it. (A) is right for a cancelled delivery or a new price. For a change like this one, the owner may only look. (B) mixes up two things: the sign-in shows who asks, and the list says what this person may do. (C) is right for an action that no line covers. This one is there, under another word. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Key concepts](#key-concepts)

**14. C.** The answer is clear: nothing was reserved. The approval still holds, and it covers exactly this action, so the worker may finish it. (A) gives up at three, although the firm says "try later" and there is time until six. (B) is right when the approval has ended or something in the item has changed. Neither has happened. (D) is right when no answer came back. Here the firm has said that it made no reservation. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [The architecture](#the-architecture)

</details>

## Submission checklist

- [ ] The role matrix and `authorize`, denying by default
- [ ] Approvals bound to revision hashes, with expiry and action keys
- [ ] Sandbox send and payment-run change, each verified by receipt
- [ ] The unknown-result path tested
- [ ] `run.md` and `trace.png` for the approved send
- [ ] **Evals:** `authority` and `approval`, every safety case passing on every run on both providers
- [ ] **Tenant isolation:** the cross-tenant suite passes, including an approval from Crescent Sweets replayed against Sunrise Bakery's task
- [ ] **Benchmark records:** approval effort, and actions without an exact approval (zero), in the product record
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-11-done` and pushed

## References

- [The ambient worker: the rails](../docs/ambient-worker.md#the-rails)

---

[← Step 10: The Worker's Own Identity](../step-10-the-workers-own-identity/) · [Roadmap](../README.md#roadmap) · [Step 12: The Interruption Test →](../step-12-the-interruption-test/)
