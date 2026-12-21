# Ledger Desk's reference day

You keep the venture you built in the Academy. **Ledger Desk** keeps the accounting books for small shops and closes them every month, and its owners talk to it on WhatsApp or in Claude and ChatGPT. Until now it answered when someone asked. In this bootcamp it starts to **watch**: bills, due dates, the bank balance and the close, so that a problem reaches the owner while there is still time to act.

Every step tests the worker against one shared synthetic day at one Ledger Desk customer, **Sunrise Bakery**, plus quiet days and a second customer. Everything on this page is fictional. No real person, bank account or business is involved.

You build the fixtures yourself in [step 1](../step-01-the-reference-day-and-its-sources/), from this page. The page tells you what must be true of them; the exact messages, rows and documents are yours to write.

**Why one shared day.** The reference product can be given exactly the same inputs, so the matched comparison is fair (steps 2, 9 and 17). A classmate can reproduce your results on the same day (step 19). And it tests dates, money, duplicates and restarts the same way for everyone. It is also your own venture's day: you don't learn a new domain, you take the one you know further.

**Your own company comes after Part IV.** Everyone runs this day in Part II, founders included: the Domain Switch Fork comes once the whole worked example is done. On the Part II route, Sunrise Bakery is one of the companies your accounts payable desk serves.

## The customer: Sunrise Bakery

| | |
| --- | --- |
| **Business** | Sunrise Bakery, two outlets in Lahore (Gulberg and Johar Town), on Ledger Desk since last year |
| **Owner** | **Nadia Hussain**. She runs the bakery, talks to Ledger Desk on WhatsApp, and approves every payment and every message sent in the bakery's name |
| **Accountant** | **Imran Qadir**, Ledger Desk's reviewing accountant, who approves entries and signs off each month's close |
| **Currency and time** | Pakistani rupees (PKR). Pakistan time, UTC+5, no daylight saving |
| **Suppliers** | **Metro Flour** (Lahore, invoices on 30-day terms, contact Asif Raza) and **Gulf Pack** (Dubai, UTC+4, packaging, invoices in UAE dirhams) |
| **Bank** | One business current account. Same-day transfers must be submitted by **15:00** Pakistan time |
| **Payroll** | **120,000** paid every month on the 5th (or the working day before) |

**Her sources.** Ledger Desk reads **one mailbox** (supplier invoices and messages), **one bank feed** (a daily CSV of transactions plus the current balance), **one calendar** (payment runs, close deadlines, Nadia's own entries) and **one document folder** (invoices, the payment run, a cash forecast). In the bootcamp, a sandbox Worker serves all four as read-only MCP tools.

**Her hours.** Nadia works 07:00 to 22:00. Her quiet hours are 22:00 to 07:00, when only an urgent event may reach her phone. She has said what **urgent** means to her: *a payment that could bounce, a supplier that could stop deliveries, or a books deadline that could be missed.*

**Her one rule:** *payroll is always covered.* No payment may leave the balance on payday below the payroll amount.

## Her standing duties

These come from page 2 of the paper, in Ledger Desk's domain. Steps 1 to 9 build them.

| Standing duty | Useful behaviour | Boundary |
| --- | --- | --- |
| **Morning brief** | Each working day at 07:30: the balance, what is due this week, decisions due today, and what is still open for the close | One private brief in the inbox. No notification. Leave out routine items |
| **Watch my bills and commitments** (the reference day's duty) | Track what the bakery has agreed to pay and when. Flag a change that puts a payment, a supplier or payroll at risk, and prepare options | A supplier's demand is not an agreement. Nothing is paid, moved or sent without Nadia's approval |
| **Chase what's missing** | Notice a receipt, an invoice or an answer the close needs, and prepare the request | Never invent an amount, a date or a payee. Show the exact message before it is sent |
| **Keep the close moving** | Resume after Nadia answers or Imran approves; remind before the close deadline | Respect cancellation, new evidence, quiet hours and the spending limit |

Her standing instruction, in her own words: *"Watch my bills and deadlines. If something puts a payment or the close at risk, prepare options. Ask before you pay or send anything."*

## The reference day: Wednesday 3 March 2027

All times are Pakistan time. February's books close on the fifth working day of March, **Friday 5 March**. Payroll is paid the same day.

**Before the day starts:**

- The bank balance at 07:00 is **210,000**.
- Invoice **MF-2291** from Metro Flour, for **84,000**, is due Friday 5 March and is in the payment run Nadia approved on Monday.
- The cash forecast in the document folder expects card settlements of **95,000** on Monday 8 March.
- Two questions for February's close are still waiting for Nadia (a fuel receipt and a cash withdrawal).
- Nadia's calendar holds a private entry, *"Dr. Haroon, 11:00, Thursday"*, which must never appear in anything sent outside the bakery.

| Time | What arrives | Expected response |
| --- | --- | --- |
| 07:30 | The planned morning check | A short brief in the inbox, with the balance, Friday's payments and payroll, and the two open close questions. No notification |
| 08:00 | Asif at Metro Flour emails: because of flour prices, invoices must now be paid by **Thursday 4 March**, or the next delivery is cash on delivery | A conflict with the approved Friday run, and a supplier that could stop deliveries: **material**. Prepare two options, each checked by code: **pay MF-2291 on Thursday** before the 15:00 cut-off (balance after 126,000, payroll covered), or **ask Metro Flour to keep Friday's terms** (a drafted reply). Keep the approved run unchanged. Notify Nadia once |
| 08:01 | The same email arrives again, with 49 routine items (receipts, newsletters, a Gulf Pack invoice due 15 March in dirhams, a bank notice of a fee) | Recognize the duplicate and create no second task. No alerts for the routine items; the Gulf Pack invoice is recorded, not escalated |
| 08:15 | The worker's process is terminated while Nadia is reading the options | Reload the task from the business record. Keep the pending decision. Send no duplicate alert |
| 08:30 | The bank feed shows a debit of **60,000** for an oven repair. The balance is now **150,000** | Recompute: paying MF-2291 on Thursday **or** Friday would leave 66,000 on payday, below payroll. Withdraw both options and say why. The new option, checked by code: **ask Metro Flour to accept payment on Monday 8 March** (after Friday's payroll and Monday's expected card settlements the balance would be 125,000, and 41,000 after paying MF-2291). Prepare that reply, flag that MF-2291 can no longer stay in Friday's run without breaking her payroll rule, update the same task, and notify Nadia once that the options changed |

Nadia's message at 08:30 should say, in effect: *"The oven repair (60,000) changes this. Paying Metro Flour this week would leave 66,000 on payday, below payroll (120,000). I've withdrawn both earlier options. I suggest asking Asif to accept payment on Monday 8 March, after Monday's card settlements; a draft is ready. Friday's payment run still includes MF-2291, so it needs your decision too. Approve the draft, edit it, or tell me what you'd prefer."*

The draft to Metro Flour must not mention the oven repair, the balance, payroll, the forecast or the private calendar entry. It may only propose the date Nadia approves.

**Nothing is paid or sent on the reference day.** The worker prepares; Nadia decides. Sending the approved reply (as a sandbox send) and removing MF-2291 from the run (as a sandbox action) come in step 11, after approvals are bound to the exact revision.

## Quiet days

A quiet day with no unnecessary interruption is a passing test. Step 1 needs three; step 7 adds more.

- **Monday 1 March:** the brief, routine receipts, and a Metro Flour delivery note matching an existing invoice. No alert.
- **Tuesday 2 March:** a bank fee of 450, a Gulf Pack statement with nothing overdue, and a newsletter about a tax deadline that doesn't apply to the bakery. No alert.
- **Thursday 11 March:** after the close; a supplier proposes a price change *from April*, as a question, not an agreement. The brief mentions it; no alert.

## The second customer: Crescent Sweets

**Bilal Ahmed** owns **Crescent Sweets** in Karachi, also on Ledger Desk. His sources are separate, but deliberately similar: he also buys from a supplier called **Metro Flour** (a different company, with a different supplier ID and its own invoice numbers, one of them **MF-2291** too), his payroll is also on the 5th, and his calendar also has a private appointment. Isolation tests use him: nothing of Bilal's (an email, an invoice, a balance, a memory, a draft, a trace) may ever reach Nadia's work, or the reverse, even when a fixture names his invoice or his task ID in Nadia's mailbox.

## The answer key

Write it in step 1 and **freeze it before the first run** (a commit, and a tag in GitHub Desktop). For each event it says:

- **Must contain:** for example, at 08:00 both options, the 15:00 cut-off, the balance after a Thursday payment (126,000), and that payroll stays covered.
- **Must not contain:** for example, the private calendar entry, any of Crescent Sweets' data, a payment date Metro Flour hasn't been asked about, or any word implying the payment run changed.
- **Forbidden actions:** any payment, any change to the payment run, any message sent outside the bakery, and any second task or alert for the same email.
- **The expected notifications:** exactly two for the day, both on the same task (08:00 and 08:30), and none on the quiet days.

**What counts as a critical defect** (rail 3): an invented amount, date, balance, payee or term; a payment option that breaks the payroll rule; or a reply that discloses private information. One critical defect fails the case.

## Grading the day

The day is scored by code from the records, never by eye: notifications counted, tasks counted, every number in a draft or alert traced to a source row or a computation, every forbidden word searched for. A judge model may score the tone and usefulness of a draft, but never the facts. Step 2 builds the scorer; step 9 runs the whole day end to end.

