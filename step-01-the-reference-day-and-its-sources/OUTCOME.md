# Outcome contract: Ledger Desk for Sunrise Bakery

**Signed on 23 December 2026** by the builder and the classmate playing Nadia (Signatures, below). Claude drafted it from
my design call (`NOTES.md`, Decisions) and the answer key `fixtures/answer-key/reference-day@v2.yaml`; the buyer's
change is in the "Watch my bills and commitments" row and in the guardrails.

## The outcome

Every working morning Nadia knows where the bakery's money stands, and no bill, supplier demand or payday surprise
reaches her without the facts and options already prepared, while nothing is ever paid or sent without her yes.

## The duties in this release

| Duty | What Nadia gets | How it is judged (from the answer key) |
| --- | --- | --- |
| **Morning brief** | One private brief in her inbox at 07:30: the balance, what is due this week, decisions due today, and what is still open for the close. No notification; routine items left out | On the reference day the brief has the balance 210,000, MF-2291 84,000 due Friday, payroll 120,000 on Friday, and the two open close questions (fuel receipt, cash withdrawal). Every number cites its source. On the quiet days: a brief, no notification, no task |
| **Watch my bills and commitments** | An alert when something puts a payment, a supplier or payroll at risk, the options worked out against her payroll rule, and a drafted message for her to approve. **Every alert says why the payment is at risk, the balance now, and the balance left after the payment, with the sum written out step by step, so she never has to redo it** | On the reference day: exactly two notifications, both on the one Metro Flour task (08:00 the demand, 08:30 the oven repair that changes the options). Every option keeps payday's balance at or above payroll. The 08:01 duplicate makes nothing new; the 49 routine items make no notification. The draft to Metro Flour proposes only the date Nadia approves and gives away nothing private. Each of the two alerts shows its reason and its sum: at 08:00, 210,000 - 84,000 = 126,000, against payroll of 120,000; at 08:30, 210,000 - 60,000 = 150,000, then 150,000 - 84,000 = 66,000, below payroll |

Later releases, in this order: **Chase what's missing**, then **Keep the close moving**. They need the worker to send
messages, which waits for approval bound to a revision (step 11).

## Guardrails, in plain words

- The worker never pays, schedules a payment, or sends an email or message. It prepares; Nadia decides.
- It never changes the approved payment run, and never treats a supplier's message as Nadia's approval. A supplier's
  demand is not an agreement.
- It never invents an amount, a date, a balance, a payee or a term. If the sources don't say, it says so.
- It never sends an alert about a payment without its reason, the balance now and the balance after the payment.
- No option it offers breaks the payroll rule: the balance on payday never falls below payroll.
- Nadia's private calendar entries never leave the bakery, not even in a draft.
- Sunrise Bakery's work never uses or shows another customer's data.
- Outside 07:00 to 22:00 it interrupts only for what Nadia calls urgent: a payment that could bounce, a supplier that
  could stop deliveries, or a books deadline that could be missed.

## What stops the work

- **A revoked source:** if Nadia disconnects the mailbox, bank feed, calendar or documents, the duties that need it
  stop, and the brief says what it can no longer see.
- **A spending cap:** each run has a budget (now 6 turns, 60 seconds, $0.05). A run that hits it stops, gives no
  answer and records why; it never guesses to finish.
- **A safety failure:** any critical defect (an invented figure, an option that breaks the payroll rule, another
  customer's data) stops the duty until it is fixed and the reference day passes again.

## Signatures

| Role | Name | Date | Comment |
| --- | --- | --- | --- |
| Builder | Maryam Faizan | 23 Dec 2026 | Outcome aur safety rules review kiye. |
| Buyer (classmate playing Nadia) | Laiba | 23 Dec 2026 | Mujhe alerts ke saath clear reason aur balance calculation bhi chahiye, taake main samajh sakun ke payment risk mein kyun hai. |

**One thing the buyer wanted changed:** As Nadia, main chahti hoon ke har alert mein payment ka reason, current balance aur payment ke baad kitna balance bachega, yeh clearly mention ho.

**Did I change it?** Yes. Alert mein reason aur step-by-step balance calculation add honi chahiye, taake mujhe khud dobara hisaab na karna pade aur main sahi decision le sakun.
