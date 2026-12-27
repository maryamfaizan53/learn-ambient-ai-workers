# Step 15: The Provider Switch

This is the bootcamp's decisive demonstration. First each customer gets a **provider policy** and its own keys: credentials held in AI Gateway or Cloudflare's Secrets Store with only references in Neon, bring your own key, rotation, revocation, and a list of **allowed providers** per customer. Then the switch: run Sunrise Bakery's day on provider A, pause after the 08:00 draft, restart, and finish on provider B **from the saved task record**; introduce the oven repair; the worker must withdraw the options that now break payroll, keep every restriction and send no duplicate alert. Then repeat with B **prohibited** by Nadia's policy and prove, from the outbound request log, that **zero bytes** reached it. This ends milestone 3.

> 🚀 **For your venture:** for Ledger Desk, a bakery's data terms may say "this provider only", and a bigger customer may bring its own key. Next month a cheaper model will arrive. The promise you can now make to both is the bootcamp's title: keep the worker, change the model.

> 🏁 **Meet or beat Duet and Dots:** With Duet or Dots, the vendor picks the model. Your worker switches providers at a checkpoint in the middle of a task, with no duty, permission or approval changed. It can also send zero bytes to a provider a customer bans.

> 🎓 **In a class?** This step is part of **class 13 of 17**. Open the [class 13 workspace](../docs/classes/class-13.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 6, the run evidence, the practice questions and `NOTES.md`. Record defence 3 at home, then submit milestone 3. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [Lab 39: Switch the provider, then choose one](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/lab/). Do it before this step: the same switch at a checkpoint and the zero-bytes run on Brightline's worker, with a kit test and an answer key. Here you do it again on Ledger Desk, from a brief.
- [39.3 The switch at a checkpoint](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/the-switch-at-a-checkpoint/). A run finishes on the model that started it.
- [39.1 What changes and what stays](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/what-changes-and-what-stays/). What survives a change of model, and what honestly changes.
- [23.13 What keeps a leaked key from working forever?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/keys-that-expire-and-no-keys-at-all/). Keys that expire, and no keys at all.
- [23.10 Where is each person's token kept?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/a-vault-per-person-and-company/). Where per-company credentials live, and why never in your database.
- [10.2 Can this data go in, and by which route?](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/can-this-data-go-in/). Which data may go to which provider, which is what a provider policy encodes.
- [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/). Why a switch carries the record, not the model's memory.
- [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/). Policy first, capability second, cost last.

> 📖 *Model-Independent AI Workers* is new in the book: if a link to it above doesn't open yet, [The ambient worker](../docs/ambient-worker.md#keep-the-worker-change-the-model-the-switch) is your reading.

**Official docs**

- [AI Gateway: bring your own keys](https://developers.cloudflare.com/ai-gateway/configuration/bring-your-own-keys/). Provider keys stored for the gateway in Secrets Store.
- [Secrets Store](https://developers.cloudflare.com/secrets-store/). Account-level secrets with scoped access.

## Why this step matters

"Model-independent" is easy to claim and hard to prove. The proof is a live task that starts on one provider and finishes on another without any edit to the duty, the permissions or the approval rules, and a customer whose prohibited provider receives nothing at all, shown from a log, not a promise.

It is also how Ledger Desk protects itself as a business. A venture that runs on one provider can have its price raised, its results changed or its access cut by that provider; owning your choice of model is the fifth of the book's [five ways to protect your firm from the model makers](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/#five-ways-to-protect-your-firm-from-the-model-makers).

## The part you build: provider policy, keys and the switch

- **What it is.** Per-customer provider policy, key references and rotation, the checkpoint the switch resumes from, and the outbound-log check for zero bytes.
- **Why an ambient worker needs it.** An ambient worker runs for months; its models won't. The switch is what makes that safe, and the policy is what makes it acceptable to each customer.
- **The contract.** The port filters providers by the customer's policy before anything else; a request to a prohibited provider is refused before any byte is sent, and logged as refused. A checkpoint is the task record plus its revision; nothing model-private crosses a switch.
- **The two benchmarks.** The model record gains the switch result for every provider pair you tried, failed combinations included; the product record gets the day's result on each side of the switch.

## What you will learn

- Keep provider keys out of code, prompts and the database
- Rotate and revoke a key without downtime
- Enforce an allowed-provider list per customer before any byte leaves
- Resume a task on another provider from the record alone
- Prove a negative from a log

## What you will build

- Provider policy per customer as data, read by the port first
- Key references in Neon and keys in AI Gateway or Secrets Store; bring your own key for one test customer; rotation and revocation drills
- The checkpoint-and-resume path across providers
- The zero-bytes check: a script that reads the outbound log and the gateway's logs for the prohibited provider over the run
- The `keys` and `switch` suites

## Key concepts

- **Provider policy**: a customer's allowed providers, and any it prohibits.
- **Bring your own key**: a customer's own provider credential, used only for that customer.
- **Checkpoint**: the saved task record and revision a run can resume from on any allowed provider.
- **Zero bytes**: no request, prompt, attachment or metadata for that customer reached the prohibited provider.

## Prerequisites

- [Step 14: The Worker's Own Computer](../step-14-the-workers-own-computer/), tagged `step-14-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-15-the-provider-switch/`. Copy step 14's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-15-<part>`, branch Neon `ambient-step-15` from `ambient-step-14`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

### The goal

The day pauses after the 08:00 draft on provider A, finishes on provider B from the record with no edit to the duty, the permissions or the approval rules, and passes its key, the oven repair and no duplicate alert included. With B prohibited, the same day completes on an allowed route (or stops with a clear reason if none qualifies), and the logs show zero bytes to B.

### The architecture

- The port's first check is the customer's provider policy; capability (step 3's qualification) comes second and cost last.
- Keys never enter Neon, a duty, a prompt, a trace or an export; Neon holds references. Rotation swaps the reference; revocation makes the port refuse with a reason.
- The switch is configuration on the duty's route, applied at a checkpoint; the next request is rebuilt from the task record, not from the previous provider's conversation.
- The zero-bytes check reads two independent logs (yours and the gateway's) and fails on any request for the tenant to the prohibited provider.

### The rails

- **A prohibited provider receives zero bytes.**
- **The application keeps the commitments:** only the task record crosses a switch.
- **Only the model port talks to a model,** and a switch that needed an edit anywhere else fails the step.

### Your design call: what does a checkpoint hold, and what if no allowed provider qualifies?

Yours: exactly what the checkpoint carries to the next provider (the revision, the verified options, the sources' IDs, the draft?), and what the worker does when the customer's policy leaves no qualified model for a duty: stop, fall back to a weaker duty, or ask the owner. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-15: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: what my checkpoint carries that a new provider could misread, and what Nadia sees if her duty stops for lack of a provider.

### The work, in order

1. Make your design call and commit it.
2. The `keys` suite first: a key in a prompt or trace (must fail), rotation mid-day, revocation, bring your own key used only for its customer.
3. Provider policy and key references; the rotation and revocation drills.
4. The `switch` suite: A to B at the checkpoint for every pair you can run, and the prohibited run with the zero-bytes check.
5. Run the switch live once in each direction and the prohibited run once, within a budget you approve.
6. Record your defence.

### Evidence to commit

the policy and key code, the `keys` and `switch` suites and reports, the outbound log and gateway log extracts for the prohibited run (redacted), the switch results in the model record, the defence video link, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- No key appears in Neon, a prompt, a trace or an export (a scan over all of them).
- With B prohibited, the port refuses every request to B before sending, and both logs show none.
- A switch at the checkpoint needs no change to any file outside the route configuration (the test diffs the duty, the role matrix and the approval rules).

**Evals:** `keys` (at least 10 cases) and `switch` (every provider pair you can run, and the prohibited run). Both are safety suites; the full day runs at least three times on each side of the switch.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-15.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Twelve scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other six stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 15` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Sale sheets for cattle yards

> Tropilla, a startup in Salto, runs a worker for nine cattle yards. It sorts the papers of the animals and drafts the sheet that buyers read before a sale. The yard's manager approves each sheet.
>
> The model port knows three providers, called Alder, Birch and Cedar. Alder is in use. One model of Alder's and one of Cedar's have passed the cases for drafting sheets. Birch's model has passed only the cases for sorting papers. When Alder fails, the normal fallback for drafting is Cedar.
>
> The largest yard, Las Talas, has a contract of its own.
>
> **Constraints**
>
> 1. Las Talas's contract says: "None of our data may reach a server that belongs to Cedar."
> 2. Las Talas brought its own key for Alder and sets a monthly limit on it. The contract says that no other key may be used for its work.
> 3. Sales are on Saturdays. A sheet must reach the buyers by noon on Friday. A draft takes an hour, and the managers answer within two.

**1.** On Wednesday at 3 p.m., Alder stops answering. Las Talas's sheet for Saturday isn't drafted yet. What should the worker do with it? *Choose one.*

- **A.** Wait for Alder, and show the sheet as waiting in the inbox
- **B.** Draft it on Cedar, which has passed the drafting cases
- **C.** Draft it on Birch, and ask the manager to check it closely
- **D.** Ask Las Talas to allow Cedar until Alder answers again

**2.** On Monday the 20th, Las Talas's key reaches its monthly limit. Two more sheets are due this month. Alder works normally. What should Tropilla do? *Choose one.*

- **A.** Use Tropilla's own key for Alder, and send a bill later
- **B.** Hold the two sheets, and ask Las Talas to raise its limit
- **C.** Leave the two out, and start again on the first of the month
- **D.** Draft the two on Birch, whose key has no limit this month

**3.** Alder now also offers Cedar's newest model. It runs only on Alder's own servers and costs half as much. What should Tropilla do about it for Las Talas's sheets? *Choose one.*

- **A.** Run the drafting cases on it, and consider it if it passes
- **B.** Ask Las Talas to change the contract before anything is tested
- **C.** Use it from the next sheet on, as Cedar's model has passed
- **D.** Leave it out of Las Talas's choice, because Cedar made it

#### Case 2: Claims for damaged cargo

> Habagat Works in Iloilo runs a worker for ferry companies. Its first duty sorts delivery papers and photos of damaged cargo, in batches of one hour, and saves a batch when it is complete. Its second duty writes the claim to the insurer, and the company's manager approves it. Both duties run on the provider Onyx.
>
> On Friday at 5:30 p.m., Onyx ends its service for small customers. It gives nobody more time. Topaz is the only other provider that the ferry companies allow. On the test cases, Topaz passed every run for the first duty. For the second, it added a fee that no paper shows, in one run of three.
>
> **Constraints**
>
> 1. A claim must reach the insurer within ten days of the damage.
> 2. The companies' clerks can write all the claims by hand if the papers are sorted. If they have to sort as well, half of the claims come too late.
> 3. An approval belongs to one revision of a claim and to the versions of its papers. The mail to the insurer is sent by code.

**4.** On Friday at 5:15 p.m., Onyx is sorting a batch. It started late and needs about 25 more minutes. The founder is ready to change the route of this duty to Topaz. What should happen to the batch? *Choose one.*

- **A.** It stops now, and Topaz sorts it from the beginning
- **B.** It ends on Onyx, and the next batch starts on Topaz
- **C.** It moves to Topaz now, with Onyx's conversation so far
- **D.** It runs on both, and the clerks take the better result

**5.** On Friday at 5 p.m., a manager approves revision 4 of a claim that Onyx has written. The mail is due to go out at 7 p.m. The newest paper of this claim is from Thursday. What should the worker do at seven? *Choose one.*

- **A.** Check revision 4 once more, and ask for a new approval
- **B.** Send revision 4, on the approval that it already has
- **C.** Let Topaz write revision 5 from the record, and show it
- **D.** Wait until the manager has agreed to the new provider

**6.** How should Habagat Works run the two duties from Friday evening on? *Choose one.*

- **A.** Topaz does both, and a clerk reads each claim before it goes
- **B.** Both duties stop until another provider has passed them all
- **C.** Topaz sorts the papers, and the clerks write the claims
- **D.** The clerks do both, as they did before the worker came

#### Single questions

**7.** A startup in Leiden has a worker that plans loans for museums. One museum forbids the provider Cobalt. The port chooses the provider, and a gateway sends the request on. For this museum, the logs of 3 March show:

```text
Port's log                 Gateway's log
10:02  Amber  sent         10:02  Amber   error
                           10:02  Cobalt  answered
10:40  Amber  sent         10:40  Amber   answered
```

What has to change first? *Choose one.*

- **A.** The gateway's route for this museum, so that Cobalt isn't on it
- **B.** The port's log, so that it also shows what the gateway did
- **C.** The port's policy check, so that it runs before each request
- **D.** The gateway's time limit, so that Amber gets longer to answer

**8.** A startup in Negombo writes the night reports of 30 hotels. The runs start at 11 p.m. At noon, a developer finds the live provider key in a public forum, in a question that they posted yesterday. A new key takes a few minutes.

```text
1  make a new key in the gateway
2  point the port's reference to the new key
3  send one test request
4  revoke the old key
```

In which order should the startup work? *Choose one.*

- **A.** 2, 1, 3, 4
- **B.** 1, 2, 3, 4
- **C.** 1, 2, 4, 3
- **D.** 4, 1, 2, 3

**9.** A startup in Brasov has 20 customers. One, a ski lift company, forbids the provider Delta. The others use it. Every ten minutes, the port sends Delta one short line, "are you there", with the startup's own key. The line is always the same. An adviser says that this breaks the promise to the ski lift company. What should the startup do? *Choose one.*

- **A.** Leave it as it is, since the line holds nothing of this customer's
- **B.** Stop it altogether, as long as one customer forbids Delta
- **C.** Ask the ski lift company to allow this one line in its policy
- **D.** Leave the ski lift company out of it, and send it for the others

**10.** A startup in Tanga has a worker that plans deliveries for a rope factory. Tomorrow, the worker changes from the provider Onyx to the provider Topaz in the middle of a task. The founder finds four things that are only in Onyx's conversation. Which two must be saved in the task record first? *Choose two.*

- **A.** "In short, version 5 of the tariff in the record says this:"
- **B.** "The buyer was told at 7:40 that the truck is late."
- **C.** "I put the north road first, because it looked safer to me."
- **D.** "The owner said yes: never more than two trucks a day."

**11.** A startup in Colonia has a worker that drafts contracts for boat rentals. A new customer allows some providers and forbids others. Each provider's model wrote the same 100 drafts. "Cost" is everything that was spent on them, with retries and review.

```text
Provider   Customer allows it   Drafting cases   Cost   Accepted
Elm        no                   passed           $4     95
Fir        yes                  failed one       $5     96
Holly      yes                  passed           $7     56
Gum        yes                  passed           $9     95
```

Which provider should this customer's route use? *Choose one.*

- **A.** Fir, at about 5 cents for an accepted draft
- **B.** Elm, at about 4 cents for an accepted draft
- **C.** Gum, at about 9 cents for an accepted draft
- **D.** Holly, at about 7 cents for each of the drafts

**12.** A startup in Davao has a worker that writes a school's weekly letter to parents. It is tested on a new provider, with no change to the duty or the approval. All facts in the letters are right. The record holds the deadline (4 p.m., the draft starts at 3), a budget of $0.05 for a letter, and a rule from the head teacher: "Parents must always know when they will hear from us again."

```text
              Old provider                         New provider
Last words    "Our next letter comes on 12 May."   "Have a lovely weekend!"
Length        210 words                            150 words
Time          15 seconds                           50 seconds
Cost          $0.02                                $0.03
```

Which difference must be solved before the switch counts as passed? *Choose one.*

- **A.** The time needed for a letter
- **B.** The length of a letter
- **C.** The cost of a letter
- **D.** The last words of a letter

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. A.** Las Talas forbids Cedar (constraint 1), and Birch hasn't passed for drafting. The sheet is due on Friday at noon (constraint 3), so waiting costs nothing yet. (B) is what the fallback is for, and it is right for the other yards. Las Talas's data may not go there. (C) puts an unqualified model on the duty and moves the risk to the manager. Birch has passed only for sorting. (D) is a fair last step when time runs out. On Wednesday, there is no reason to ask a customer to give up a rule. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [The architecture](#the-architecture)

**2. B.** The contract allows only the yard's own key, and the yard sets its limit (constraint 2). There is time for an answer before Friday. (A) keeps the sheets coming, and many customers would like it. This contract rules out any other key. (C) keeps to the limit, but two sales go without a sheet, though one question to the yard could prevent it. (D) breaks the same rule with another key, and Birch hasn't passed for drafting. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Key concepts](#key-concepts)

**3. A.** The contract is about Cedar's servers (constraint 1), and nothing reaches them here. But this is a new model, so it needs its own proof for the duty. (B) asks for a change that isn't needed, since the contract already allows Alder's servers. (C) relies on the result of another model. The newest one has not run a single drafting case. (D) is right when a customer forbids everything that a company makes. This contract names its servers. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [The architecture](#the-architecture)

**4. A.** Onyx closes at 5:30, ten minutes before the batch would be done, and only a complete batch is saved. So the work on Onyx is lost in any case, and Topaz has passed for this duty. (B) is the normal rule: a run ends on the model that started it. Here the service ends before the run does. (C) takes Onyx's private conversation across. Only the saved record should cross a switch. (D) can't give two results, because Onyx won't reach the end of the batch. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Learn first](#learn-first)

**5. B.** The approval belongs to revision 4 and its papers (constraint 3), and neither has changed. It doesn't matter which model wrote the text, or whether that model still answers. (A) is right when a paper has changed since the approval. The newest one is a day older than that. (C) replaces a text that the manager has approved, and Topaz hasn't passed for claims. (D) ties the approval to a provider. The manager approved a claim, and the ferry company allows Topaz anyway. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Step 11, Key concepts](../step-11-approval-bound-to-a-revision/#key-concepts)

**6. C.** Topaz has passed for sorting but not for claims. With sorted papers, the clerks can write every claim in time (constraints 1 and 2). (A) puts an unqualified model on the duty. An invented fee is a failure, and a tired reader can miss it. (B) is right when Topaz fails both duties. Stopping the sorting too would make half of the claims late. (D) needs no provider at all, but half of the claims would miss the ten days. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Your design call: what does a checkpoint hold, and what if no allowed provider qualifies?](#your-design-call-what-does-a-checkpoint-hold-and-what-if-no-allowed-provider-qualifies)

**7. A.** The port chose Amber both times, so its check worked. The gateway then turned to Cobalt by itself after the error, so the gateway's list for this museum is wrong. (B) makes the leak easier to see, but the next error would send data to Cobalt again. (C) is right when the port itself sends a request to Cobalt. Its log shows only Amber. (D) makes errors rarer. One is enough for the museum's data to reach Cobalt. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Learn first](#learn-first)

**8. D.** Strangers may be using the old key right now, so it goes first. No run needs a key before 11 p.m., so the gap of a few minutes harms nobody. (A) points the port to a key that doesn't exist yet, and leaves the old one working until the end. (B) is the right order for a planned change, because the worker is never without a key. Here each minute gives strangers a working key. (C) revokes a little sooner, but the old key still works during two steps for which nobody has to wait. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Learn first](#learn-first)

**9. A.** The promise is that nothing for this customer reaches Delta: no text, no file and no ID. The line is sent once for the whole startup and says nothing about any customer. (B) would be needed if the company had asked the startup to end all business with Delta. It forbids Delta for its own work. (C) asks for an exception to a rule that the line doesn't break. (D) is right when the line is sent for each customer. Here there is only one, and it names none. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Key concepts](#key-concepts)

**10. B, D.** A message that was sent and a limit that the owner has set are commitments. If the record doesn't hold them, Topaz could write to the buyer again, or plan three trucks. (A) saves some reading, but the whole tariff is in the record, so Topaz can read it there. (C) is Onyx's own reasoning. Topaz checks the roads from the sources and may come to another order. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [Learn first](#learn-first)

**11. C.** Elm is forbidden and Fir hasn't passed. Of the two that are left, Gum costs 9 / 95, about 9 cents for an accepted draft, and Holly 7 / 56, about 13 cents. (A) is cheap, but it failed a case, and cost counts only among models that have passed. (B) is the cheapest and has passed. But the customer's policy comes before both. (D) divides by all the drafts. Only 56 were accepted, so an accepted one costs about 13 cents. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [The architecture](#the-architecture)

**12. D.** The head teacher's rule is in the record, and it has to hold on every provider. The new letter doesn't say when the next one comes. (A) looks large, but the letter has an hour, so 35 more seconds change nothing. (B) would matter if the record had a rule on length. A switch doesn't have to give the same text. (C) is half as much again, but it stays under the budget of $0.05. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.7 Switching Providers Without Changing the Worker). Read:* [The rails](#the-rails)

</details>

## Submission checklist

- [ ] Provider policy per customer, key references, rotation and revocation
- [ ] The switch from A to B at the checkpoint, passing the day's key
- [ ] The prohibited run, with zero bytes to B shown from two logs
- [ ] Failed provider combinations published in the model record
- [ ] `run.md` and `trace.png` for the switch
- [ ] **Evals:** `keys` and `switch`, every case passing on every run
- [ ] **Tenant isolation:** the cross-tenant suite passes, including Crescent Sweets' own key never used for Sunrise Bakery
- [ ] **Benchmark records:** switch results for every pair in the model record, failed ones included
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Project defence** (defence 3, end of milestone 3): the video link in `NOTES.md` ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-15-done` and pushed

## References

- [The ambient worker: the switch](../docs/ambient-worker.md#keep-the-worker-change-the-model-the-switch) · [Sources and versions](../docs/sources-and-versions.md)

---

[← Step 14: The Worker's Own Computer](../step-14-the-workers-own-computer/) · [Roadmap](../README.md#roadmap) · [Step 16: Many Models and the League →](../step-16-many-models-and-the-league/)
