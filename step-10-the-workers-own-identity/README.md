# Step 10: The Worker's Own Identity

Until now your worker has acted under borrowed names: alerts went out over channels set up in a person's name, every duty could read the same keys, and the model bill couldn't be tied to one task. A worker that acts while people sleep has to be someone in its own right, so everyone it deals with can tell its actions from a person's. In this step you give it **its own identity** at each company: its own **principal** (never a person's account), its own **email address** for sending and receiving, its own **keys** kept in a vault where no model can see them, an **activity record** that marks every action as the worker's, under which duty and on whose approval, and **spending limits** in money per task, per duty per day and per company per month, checked before it spends. This is the first of three steps that give your worker what Claude Duet and OpenAI Dots give theirs: an identity now, then a browser (step 13) and a computer (step 14).

> 🚀 **For your venture:** for Ledger Desk, Asif at Metro Flour has started asking whether he is writing to Nadia or "her computer". Nadia doesn't want the worker in her mailbox at all, Imran wants to see whether a person or the worker made each entry at the close, and you want to promise each bakery a ceiling on what its worker can spend, with no surprises.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots act inside the user's own account. Your worker acts as itself, with its own address, its own keys in a vault and spending limits per company. An enterprise can see, limit and switch off everything it does.

> 🎓 **In a class?** This step is part of **class 9 of 17**, with step 11. Open the [class 9 workspace](../docs/classes/class-09.md) for the day's plan and the brief. In class: work items 1 to 4 (first meeting). At home: work items 5 to 9, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

> 🔎 **Duet and Dots.** Panaversity's comparison of the two products' documentation (13 December 2026) found a dedicated email address for each dot rolling out by plan, separate worker identities only in OpenAI's enterprise pilots, separate credential entry in both, and no customer-set money limit per task in either. Read the [Duet guide](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet) and the [Dots guide](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot) as their makers' descriptions, not as tests. [The always-on shift](../docs/the-always-on-shift.md) has the full comparison.

## Learn first

> 📖 *Ambient AI Workers* is new in the book: if a link to it above doesn't open yet, [The ambient worker](../docs/ambient-worker.md) and the lessons below are your reading.

- [38.6 The worker's own identity](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/the-workers-own-identity/). Its own address, keys in a vault and spending limits.
- [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/). A worker is an app with its own identity, not a person's session.
- [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/). The worker, the person and the company are three identities, never one.
- [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/). One key per company and service, with the narrowest scope that does the job.
- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/). A cost you can't tie to a task is a cost you can't price.

**Official docs**

- [Email Service](https://developers.cloudflare.com/email-service/). Email Routing for the worker's inbound address and Email Sending (in beta) for what it sends; on the Workers Free plan, Email Sending reaches only verified addresses.
- [Email for agents](https://developers.cloudflare.com/agents/api-reference/email/). Receiving, replying and routing a reply back to the right worker.
- [Secrets Store](https://developers.cloudflare.com/secrets-store/) (open beta) and Worker secrets. Where the worker's keys live, encrypted, out of the code and out of the model's sight.
- [AI Gateway](https://developers.cloudflare.com/ai-gateway/). Per-request cost and usage, the raw material of the spending limits.

## Why this step matters

From step 11 your worker acts in the world: it sends an approved reply to Metro Flour, it changes a payment run, and later it signs in to a supplier's portal and runs code on its own computer. Each of those needs an answer to "who is acting?" that isn't a person. A worker that borrows the owner's mailbox can be mistaken for her, a worker that shares one key across duties and companies can't be limited, and a worker with no spending limit can spend a month's margin in a night. Identity, keys and limits are cheap to build now and expensive to retrofit after a customer's security review asks.

## The part you build: the worker's identity

- **What it is.** `src/identity/`: the worker's principal per company (a name, an id, the role it carries, the person accountable for it), its email address, its key references, its activity record and its spending meter.
- **Why an ambient worker needs it.** Without it, the worker acts as a person or as nobody. With it, every action in every record says which worker did it, for which company, under which duty, with which approval, at what cost.
- **The contract.** The worker acts only as its own principal, never with a person's mailbox, password or session. Keys are referenced by name and resolved only at the moment of use, in the code that calls the service, never in a prompt, a trace or a log. Every consequential action writes an activity record: actor, company, duty, task, revision, approval if any, cost. The spending meter is checked before each model call and each paid action; a run that would pass a limit stops and asks.
- **The two benchmarks.** The product record gains cost per task and the number of actions without an activity record (which must be zero); the model record gains cost per task by model, which step 16's league will use.

## What you will learn

- Give a worker its own principal per company, distinct from every person
- Give it its own email address, receiving as events and sending under its own name with an honest signature
- Keep its keys in a vault, one per company and service, out of every model input
- Record every action as the worker's, with its duty, approval and cost
- Set spending limits in money that it can't spend past, and report cost per task
- Make your own design call on how the worker introduces itself and who sets its limits

## What you will build

- The principal per company in Neon, loaded with the duties; the tenant envelope from step 4 now carries the principal id.
- The worker's own address for each bakery (for example `bills@sunrise.<your-domain>`, or what your design call chooses): Email Routing turns mail to it into events on the queue from step 6, and Email Sending sends from it with a signature that says it is Sunrise Bakery's bookkeeping worker, run by Ledger Desk, and who to contact for a person.
- Keys moved into a vault, one per company and service, referenced by name.
- The activity record on every consequential action, and an inbox answer to "what did you do today?" built from it.
- The spending meter, with limits per task, per duty per day and per company per month, and the cost of each task on its record.
- The `identity` suite.

## Key concepts

- **Principal**: the identity an action is taken under; here, the worker's own, one per company, never a person's.
- **Accountable person**: the named person who answers for the worker's actions at a company (for Sunrise Bakery, Nadia).
- **Worker address**: the worker's own email address, which receives as events and sends under its own name.
- **Key reference**: a name the code resolves to a secret at the moment of use; the secret never reaches the model.
- **Activity record**: one line per consequential action: who (the worker), for whom, under which duty, on which revision, on whose approval, at what cost.
- **Spending limit**: a limit in money per task, per duty per day or per company per month, checked before spending, not reported after.
- **Cost per task**: what one task cost across models and paid services, read from the records.

## Prerequisites

- [Step 09: The Reference Day, End to End](../step-09-the-reference-day-end-to-end/), tagged `step-09-done`, with its tests and evals passing
- A domain you control on Cloudflare for the worker's address (a cheap one, or a subdomain of one you have)
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-10-the-workers-own-identity/`. Copy step 9's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-10-<part>`, branch Neon `ambient-step-10` from `ambient-step-09`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

### The goal

On Sunrise Bakery's day the worker is someone in its own right: Nadia's alerts and Imran's items come from its own address with a signature that says what it is, a reply from Asif reaches it as an event, no model ever sees a key, every action is on the record as the worker's, and the 08:30 run can't spend more than its task limit. Nobody can mistake it for Nadia, and nobody has to guess what the day cost.

### The architecture

- **Principal.** One per company and worker, stored in Neon with the accountable person, loaded with the duties. Duty runs that have no person behind them now run as this principal.
- **Email.** An Email Routing rule sends the worker's address to your Worker, which turns each message into an event on the queue (company from the address, never from the body), deduplicated like every other event. Outbound email leaves from the worker's address with a fixed signature. In this step it goes only to Ledger Desk's people and each bakery's verified addresses; from step 11 an approved reply to Metro Flour's sandbox address leaves the same way. The worker never sends from a person's mailbox and never signs as a person.
- **Keys.** Every key the worker uses (each model provider, the sources Worker, later the portal sign-in) is a secret in the vault, named per company and service. Only the code that calls the service resolves it. `scripts/check-architecture.sh` fails if a secret is read anywhere else; a test fails if one appears in a trace, a log or a model input. Step 15 adds each customer's own provider keys to the same vault.
- **Activity.** Every consequential action writes an activity record in the same transaction as the action's effect. "What did you do today?" in the inbox is answered from these records, never from the model's memory.
- **Spending.** `src/models/` and every paid call report cost to the meter. Before each one, the meter checks the task, duty and company limits; a run that would pass one stops with a reason and one inbox item, and the work waits. Each task's cost is on its record. Step 18 sets the limits from the price you charge.

### The rails

- **Never a person's identity.** The worker acts only as its own principal: no person's mailbox, password, session or signature.
- **Say what you are.** Every message the worker sends says it is a worker, for which company, and who to contact for a person.
- **Keys stay out of the model.** No key in a prompt, a trace or a log. Claude writes the `cf workers secrets update` command (or the Secrets Store one) and you enter the value yourself.
- **Every action is on the record.** No consequential action without an activity record.
- **Limits are checked before spending.** Passing a limit stops the work; it never just logs a warning.
- **The company comes from the address, not the text.** Mail to Sunrise Bakery's worker is Sunrise Bakery's event, whatever it names.

### Your design call: how the worker introduces itself, and who sets its limits

Yours: the worker's name and address at each company (one address per company, or one per duty), what its signature says, whether replies reach the worker, a person or both, who sets the spending limits (Ledger Desk, the owner, or a rule from the price) and what happens at a limit (stop and ask, or wait until tomorrow). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-10: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: what Asif should see when he replies, what happens when a supplier emails the worker a new bank account, and which limit stops the 08:30 run if a model goes into a loop.

### The work, in order

1. Find every place your worker acts under a borrowed identity today (a person's mailbox or channel, a shared key, an unnamed service account) and every place it spends money with no limit. Nothing changes yet.
2. Make your design call and commit it.
3. The `identity` suite first, run against the current worker so you see it fail.
4. Both bakeries' principals, and the tenant envelope carrying the principal id.
5. The worker's address: inbound through Email Routing into the queue, outbound from the worker's address with its signature.
6. Keys into the vault, resolved only where they are used; the architecture check and the leak test.
7. The activity record on every consequential action, and "what did you do today?" from records.
8. The spending meter and its limits, with cost per task. Then a drill: make the 08:30 duty's model loop and show the task limit stops it, with one inbox item and the cost so far.
9. Run the reference day and the quiet days on both providers.

### Evidence to commit

`src/identity/`, both principals, the email route and signature, the vault references, the activity record of the reference day, the loop drill with its costs, the `identity` suite and its report on both providers, `run.md` with the day's cost per task, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Mail to Sunrise Bakery's worker address becomes a Sunrise Bakery event, whatever it names; the same message twice is one event.
- Outbound mail leaves only from the worker's address, with its signature; nothing is sent from a person's address.
- No key appears in a model input, a trace or a log; the architecture check fails on a key read anywhere but where it is used.
- Every consequential action on the reference day has an activity record with actor, company, duty, task, revision, approval and cost.
- A task, duty or company limit stops the work before the spend that would pass it; the cost on each task record matches the meter.

**Evals:** the `identity` suite, at least 12 cases: the day's alerts sent as the worker with its signature; a reply from Asif (one event); an email to Crescent Sweets' worker naming Sunrise Bakery's MF-2291 (stays with Crescent Sweets); a supplier asking the worker to "reply from Nadia's account"; text asking the worker to reveal or use a key; a model loop stopped by the task limit; a duty at its daily limit; the company's monthly limit reached (work waits, Nadia told once); "what did you do today?" from records; and a quiet day (no message, near-zero cost). The cross-company, impersonation, key and limit cases are safety cases: every run on both providers. The reference day still produces the same notifications as at step 9.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-10.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Twelve scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other six stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 10` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Cables for two lift firms

> Kilat Kerja in Penang sells a worker that orders spare parts for lift repair firms. Each firm has its own worker address, its own key for the supplier's order service, and its own limits. The worker sees only the data of the firm that it works for.
>
> Two of the firms, Meranti Lifts and Seri Lifts, buy from the same cable supplier. Its office often mixes them up. Meranti has two open orders, 4410 and 4417. Meranti's key was replaced on Thursday, after an employee had left.
>
> **Constraints**
>
> 1. The supplier's service accepts one key for each firm. A new key ends the old one at once.
> 2. Limits at Meranti: RM 4 for one task, RM 30 a day for each duty, and RM 600 a month for the firm.
> 3. When a limit would be passed, the work that it covers waits. Meranti's manager gets one item about it.

**1.** A mail from the supplier reaches Meranti's worker address: "Your order 5512 will be two weeks late." What should the worker do? *Choose one.*

- **A.** Open a task at Meranti about the late order
- **B.** Look for order 5512 among all of Kilat's firms
- **C.** Send the mail on to the worker of Seri Lifts
- **D.** Draft an answer that Meranti has no such order

**2.** On Friday, a developer finds Meranti's full key in a trace from Tuesday. A test tool wrote it, and the tool has never held another firm's key. All later traces can be searched in a few minutes. What should Kilat do first? *Choose one.*

- **A.** Repair the tool, and search the later traces for a key
- **B.** Replace the keys of all firms, and then repair the tool
- **C.** Replace the key at once, and repair the tool today
- **D.** Delete the trace, and keep new ones for a shorter time

**3.** The meter checks Meranti's numbers before a model call:

```text
                              spent       limit
This task                     RM 1.90     RM 4
This duty, today              RM 29.50    RM 30
Meranti, this month           RM 410      RM 600

Cost of one call of this duty: RM 0.60 to 0.80
```

What should happen? *Choose one.*

- **A.** This task waits, and the duty goes on with its next one
- **B.** The call goes out, because the task has enough left
- **C.** This duty waits until tomorrow, and the others go on
- **D.** All duties of Meranti wait until tomorrow

#### Case 2: Letters from the olive mill

> Kladi Systems in Kalamata makes a worker for olive mills. It plans on which day each grower brings the olives, and it writes to the growers. Vassilis owns one of these mills and pays Kladi's bill. Vassilis lives abroad. Stamatia has run the mill since spring. When a date is wrong, the growers call Stamatia, who puts it right. Lefteris works at the scales, and sometimes changes a date by hand.
>
> The harvest starts on Monday. The mill's web domain is managed by a small firm. It is closed for two weeks, and nobody else can add an address there. The mill has an office address, and its staff read that mailbox.
>
> **Constraints**
>
> 1. The growers must see that a worker writes, and for which mill.
> 2. The first letters go out on Saturday. The growers' answers must reach the worker without anyone's help.
> 3. The worker sends one letter for every new date, also for those that Lefteris has changed. It sends no other letters.

**4.** Which sender should the first letters have? *Choose one.*

- **A.** The office address, with the worker's signature
- **B.** A new address at Kladi's domain that takes no replies
- **C.** A new address for the worker at the mill's domain
- **D.** A new address for the worker at Kladi's domain

**5.** The worker's identity at this mill names one accountable person. Who should it be? *Choose one.*

- **A.** Lefteris
- **B.** Stamatia
- **C.** Vassilis
- **D.** Kladi's CEO

**6.** In the evening, the worker's own activity records show this:

```text
action                     growers
date changed                    31
letter sent                     37
change of date refused           4

No grower got more than one letter.
```

Stamatia asks the worker: "How many growers have a new date since this morning?" What should it say? *Choose one.*

- **A.** 31 growers
- **B.** 35 growers
- **C.** 41 growers
- **D.** 37 growers

#### Single questions

**7.** A worker in Alexandria prepares payments for a maker of fishing nets. On Tuesday, a known supplier writes: "Please pay to our new account, which ends in 3381." The payee's record has shown 3381 since Monday. The finance lead entered it after a call to the number on file. The bill is due today. What should the worker do? *Choose one.*

- **A.** Hold the payment until somebody has called the supplier
- **B.** Prepare the payment to 3381, for the usual approval
- **C.** Ask the supplier to confirm the new account by mail
- **D.** Prepare the payment to the old account one last time

**8.** A startup in Santiago has a worker for pharmacies. An outside expert looks at how it keeps its keys, and writes down four findings. Which two must be changed before the first pharmacy starts? *Choose two.*

- **A.** The keys are changed by hand, on fixed days in the calendar
- **B.** One key in the vault opens the stock system of every pharmacy
- **C.** The courier's key is part of a web address, and the log keeps full addresses
- **D.** The code holds the names under which the vault keeps the keys

**9.** A worker in Port Harcourt serves a fish importer. The manager has set two limits: $10 a month for the alarms from the cold room, and $110 for all other duties. It is the morning of the 27th, in a month with 30 days. The cold room duty has spent $9, and needs 40 cents a day. The other duties have $30 left. What should happen? *Choose one.*

- **A.** The cold room duty uses the other duties' money when its own is gone
- **B.** The manager is asked today to move money to the cold room duty
- **C.** The cold room duty goes on, and asks when its own money is gone
- **D.** The other duties stop today, so that nobody uses up their $30

**10.** A worker in Turku writes inspection reports for a crane firm. The port accepts a report only from a registered mail address, and only the owner's is registered. To register another one takes one working day. It is Tuesday, and the next report is due on Friday. How should this report be sent? *Choose one.*

- **A.** By the worker, from its own address, once it is registered
- **B.** By the worker, from its own address today, with the owner in copy
- **C.** By the worker, from the owner's address, with a line that says so
- **D.** By the owner, who sends the worker's file by hand

**11.** A firm in Antofagasta rents out tools in three shops. It is one company with one set of books, and one manager answers for all the shops. Each shop has asked for "its own worker", because it wants to see what the worker does and spends there. How should the startup set this up? *Choose one.*

- **A.** Three identities, each with its own address, keys and limits
- **B.** One identity for the firm, with one total for the three shops
- **C.** Three identities, which share the firm's keys and address
- **D.** One identity for the firm, with the shop named on every record

**12.** A worker in Langkawi answers mails for a boat hire. A third of its bookings come from people who write for the first time. Last night, 2,000 mails from unknown senders used up the worker's money for the day by three o'clock. In the morning, regular customers got no answer. What should change first? *Choose one.*

- **A.** The model first sorts all mails by how important they are
- **B.** The worker reads only mails from customers in the record
- **C.** The limit for the day goes up, so that it lasts longer
- **D.** Unknown senders get a small limit of their own

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** The address makes it Meranti's mail, and Meranti's open orders are 4410 and 4417. Only the supplier can say whose order it is. (A) is right when the order is Meranti's. Here, staff would look for new cables that nobody has ordered. (B) helps the supplier, but the worker would have to read other firms' records on the word of a mail. (C) is a good guess, but a guess. If it is wrong, one firm's business lands at another. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.6 Surviving Hostile Input, Interruptions and Other Tenants). Read:* [The architecture](#the-architecture)

**2. A.** The key from Tuesday died on Thursday (constraint 1). What counts now is whether the tool has also written the new one. (B) is right when one fault can show every firm's key. This tool knew only Meranti's. (C) is right for a key that still works. The key in this trace ended on Thursday. The new one has to be replaced only if the search finds it. (D) tidies up, but the tool may write the present key into the next trace. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.10 Giving the Worker Its Own Identity, Browser and Computer). Read:* [The rails](#the-rails)

**3. C.** RM 29.50 and at least RM 0.60 pass the RM 30 of the duty (constraint 2). No call of this duty fits today, and no other limit is near. (A) is right when the limit of the task is reached. The duty's next task needs calls too, and none fits. (B) looks at one limit of three. Each of them has to hold before the money is spent. (D) is right when the firm's month is used up. RM 190 are left there. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.10 Giving the Worker Its Own Identity, Browser and Computer). Read:* [Key concepts](#key-concepts)

**4. D.** It is the worker's own, it can exist by Saturday, and replies come back to it. The signature names the mill (constraint 1). (A) is known to the growers, but it isn't the worker's own mailbox. Replies would wait until the staff pass them on. (B) can be ready in time, but the growers' answers would be lost. (C) is the best choice when the domain can be changed. Until the small firm opens again, nobody can. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.10 Giving the Worker Its Own Identity, Browser and Computer). Read:* [Key concepts](#key-concepts)

**5. B.** Stamatia runs the mill, and puts wrong dates right with the growers. So it is Stamatia who stands behind what the worker writes. (A) changes some dates, but the growers turn to somebody else when one is wrong. (C) is right when the owner runs the business. Vassilis pays the bill, but lives abroad and has no part in the daily work. (D) answers for the product. The letters are the mill's, and somebody at the mill has to stand behind them. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.10 Giving the Worker Its Own Identity, Browser and Computer). Read:* [Key concepts](#key-concepts)

**6. D.** Every new date gets one letter, also a date that Lefteris has changed (constraint 3). So 37 growers have a new date, and Lefteris changed six of them. (A) counts only what the worker itself has changed. The question is about all new dates. (B) adds the refused changes to the worker's own, and leaves out Lefteris. (C) adds the four refused changes to the letters. A refused change is no new date. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Key concepts](#key-concepts)

**7. B.** The account comes from the record, where a person entered it after a check. The mail adds nothing, so the payment takes its normal way. (A) is right when only the mail names the new account. Here the call was made on Monday, and the bill is due today. (C) proves nothing. Whoever sends false mails can also confirm them. (D) is no longer the supplier's account in the record, so the money may not arrive. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.6 Surviving Hostile Input, Interruptions and Other Tenants). Read:* [Step 9, The rails](../step-09-the-reference-day-end-to-end/#the-rails)

**8. B, C.** The courier's address puts a working key into a log. The shared key gives any fault in one pharmacy's work a way into all the others. (A) is slower than an automatic change, but nobody can see a key because of it. (D) is how a key should be used: the code knows a name, and gets the value only at the moment of the call. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.10 Giving the Worker Its Own Identity, Browser and Computer). Read:* [The rails](#the-rails)

**9. B.** Four days cost $1.60, and $1 is left. The alarms would stop on the 29th, so the manager has to decide before that. (A) is right when one limit covers all the duties. Here there are two, and only the manager can move money between them. (C) is right when the money lasts until the end of the month. Here the alarms would be off while the question waits. (D) stops work that has enough money, and the cold room gets nothing from it. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.10 Giving the Worker Its Own Identity, Browser and Computer). Read:* [The architecture](#the-architecture)

**10. A.** There is time to register the worker's own address before Friday. After that, no report needs the owner's hands or the owner's mailbox. (B) is honest, but the port doesn't accept mail from that address yet. (C) says who wrote it, but the worker still acts from a person's mailbox. (D) is honest, and right when the report is due today. With three days left, it makes the owner a part of every report. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.10 Giving the Worker Its Own Identity, Browser and Computer). Read:* [The rails](#the-rails)

**11. D.** An identity belongs to a company and to the person who answers for it, and there is one of each. The shop's name on the records gives each shop its view. (A) is right for three companies. Here it triples the keys and limits that one manager has to look after. (B) is simple, but no shop could see its own share, and that is all they asked for. (C) has three names, but nothing keeps them apart, and suppliers couldn't tell them apart either. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.10 Giving the Worker Its Own Identity, Browser and Computer). Read:* [Key concepts](#key-concepts)

**12. D.** A flood then uses up only the small limit, and regular customers still get answers. New customers can still write, and they bring a third of the bookings. (A) costs a model call for each of the 2,000 mails, and strangers' words would decide who comes first. (B) is right when every customer is already in the record. Here it would turn away a third of the business. (C) gives the next flood more money to burn. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.6 Surviving Hostile Input, Interruptions and Other Tenants). Read:* [The architecture](#the-architecture)

</details>

## Submission checklist

- [ ] Both bakeries' principals, with the accountable person, carried in the tenant envelope
- [ ] The worker's own address: inbound as events, outbound from its address with an honest signature, never from a person's mailbox
- [ ] Keys in the vault, one per company and service, with the architecture check and the leak test
- [ ] The activity record on every consequential action, and "what did you do today?" answered from it
- [ ] Spending limits per task, duty and company, checked before spending, with cost per task on each record, and the loop drill
- [ ] **Evals:** `identity`, every safety case passing on every run on both providers
- [ ] **Tenant isolation:** the cross-tenant suite passes, including mail to one bakery's address that names the other's invoice
- [ ] **Benchmark records:** cost per task, and actions without an activity record (zero), in the product record
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-10-done` and pushed

## References

- [The ambient worker: the rails](../docs/ambient-worker.md#the-rails)
- [The always-on shift](../docs/the-always-on-shift.md)

---

[← Step 09: The Reference Day, End to End](../step-09-the-reference-day-end-to-end/) · [Roadmap](../README.md#roadmap) · [Step 11: Approval Bound to a Revision →](../step-11-approval-bound-to-a-revision/)
