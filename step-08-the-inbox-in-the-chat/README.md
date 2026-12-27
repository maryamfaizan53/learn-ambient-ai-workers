# Step 08: The Inbox in the Chat

Ambient work needs one place where the person sees it. In the Academy you built an MCP App that shows a shop's open close questions inside Claude and ChatGPT, and a WhatsApp channel. In this step you grow them into one **private inbox and work list** per person: what is running, waiting, done or blocked. Each item opens to its sources, its current draft, the one decision it needs and its history, and from there Nadia can edit, narrow, pause or disconnect. WhatsApp carries only the alert and a link; the decision happens where the evidence is. You measure how long a review takes.

> 🚀 **For your venture:** for Ledger Desk, Nadia asks Claude "what needs me today?" and sees one item: Metro Flour's demand, with the two options, the figures behind each and the drafted reply. Imran sees the same task from the accountant's side in ChatGPT, but not Nadia's private calendar. Neither has to learn a new app.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots have a finished inbox inside their own apps. Yours is an MCP App inside Claude or ChatGPT, one per person, walled per company, under your product's name. You meet them on one place to decide, and beat them because it is yours to brand and sell.

> 🎓 **In a class?** This step is part of **class 7 of 17**. Open the [class 7 workspace](../docs/classes/class-07.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work item 4, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [38.7 One inbox, and an approval bound to a revision](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/one-inbox-and-an-approval/). One inbox per person, and approvals that go stale when the facts change.
- [20.2 When does a screen beat text?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/when-a-screen-beats-text/). Why a decision with figures and options is better on a screen than in a chat message.
- [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/). An approval from the inbox acts as the person who clicked, in their company.
- [20.7 What if the data holds page code?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/untrusted-text-on-the-screen/). Untrusted text on the screen.
- [6.3 Readers and the record](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/work-you-did-not-watch/). What a reviewer needs on the page to check work they didn't watch.
- [9.4 Explain what runs, and who still checks](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/explaining-value-and-limits/). The inbox is where the owner sees what runs and what still needs her.

> 📖 *Ambient AI Workers* is new in the book: if a link to it above doesn't open yet, [The ambient worker](../docs/ambient-worker.md#the-five-parts) is your reading.

**Official docs**

- [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview). The standard your Academy app already uses.
- [MCP Apps SDK](https://github.com/modelcontextprotocol/ext-apps). Standard APIs only; no client-specific calls.

## Why this step matters

A worker that acts on its own must be easy to oversee, or it won't be allowed to act at all. The inbox is where an owner checks the work, changes her mind and stops a duty. If a review takes ten minutes, the worker saved nothing; if it takes one, the owner keeps it.

## The part you build: the inbox

- **What it is.** `src/inbox/`: the work list per person, item views with sources, draft, decision and history, and the edit, narrow, pause and disconnect actions, in the Academy's MCP App and a web view, with WhatsApp alerts that link to them.
- **Why an ambient worker needs it.** Oversight is a feature. Without it, every duty stays at level 1.
- **The contract.** An inbox item is a view of one task revision; it shows only what the viewer's role may see; every action from it goes through the same checks as an action from anywhere else, and a click acts as the person who clicked.
- **The two benchmarks.** The product record gains review minutes per decision for your worker and, where measured, for the reference product.

## What you will learn

- Turn tasks into a work list a person can scan in seconds
- Show a decision with its evidence, not a chat transcript
- Filter what each role sees
- Let the owner pause or disconnect from where she reads
- Measure review time

## What you will build

- The work list and item view in your MCP App, in Claude and ChatGPT, and the same in a web view
- Per-role views: owner, accountant, viewer
- Edit (the draft), narrow and pause (the duty), and disconnect (a source) from the item
- WhatsApp alerts that carry the headline and a link, never the draft or figures
- The `inbox` suite, and review times from a classmate playing Nadia

## Key concepts

- **Work list**: everything the worker is doing for one person, by state: running, waiting, done, blocked.
- **Item view**: one task revision with its sources, draft, decision and history.
- **One decision**: the single choice the item asks for, with its options.
- **Review time**: from opening the item to deciding, measured.

## Prerequisites

- [Step 07: When to Interrupt](../step-07-when-to-interrupt/), tagged `step-07-done`, with its tests and evals passing
- [The ambient worker](../docs/ambient-worker.md) and [Ledger Desk's reference day](../docs/reference-day.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** Write your own prompts from this brief ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-08-the-inbox-in-the-chat/`. Copy step 7's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-08-<part>`, branch Neon `ambient-step-08` from `ambient-step-07`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

### The goal

Nadia sees one item for Sunrise Bakery's day, opens it, understands it and decides in under the time your design call sets, in Claude or ChatGPT. Imran and a viewer see only what their roles allow. A pause from the inbox really pauses the duty.

### The architecture

- The inbox reads tasks and revisions from Neon through the tenant module; it holds no state of its own.
- Widgets use standard MCP Apps APIs only and treat every source text as untrusted (escaped, never executed).
- Actions from the inbox call the same `src/duties/` and (from step 11) approval checks as everywhere else.

### The rails

- **The tenant comes from identity:** a click acts as the person who clicked, in their company.
- **Outside text is data:** an invoice line shown in the inbox can't run code or change what the buttons do.
- **Keep the private private:** the private calendar entry is visible only to Nadia, and never in a WhatsApp message.

### Your design call: what does an item show first?

Yours: the order and depth of what an item shows (the decision first, or the figures first?), what WhatsApp may carry, and what each role sees. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-08: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: what Nadia needs to see to say no safely, and whether my design makes yes easier than no.

### The work, in order

1. Make your design call and commit it.
2. The `inbox` suite first: role views, a pause, a disconnect, an invoice with markup in its text, a WhatsApp alert carrying a figure (must fail).
3. The work list and item view, then the actions.
4. Review sessions with a classmate playing Nadia on three items; record the times.

### Evidence to commit

`src/inbox/`, the widget code, the `inbox` suite and report, screenshots `claude.png` and `chatgpt.png`, review times in `NOTES.md`, `run.md` and `trace.png`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- A viewer can't see the draft to Metro Flour; the accountant can't see the private calendar entry.
- A pause from the inbox stops the next event from creating a task.
- No WhatsApp alert contains an amount, a name outside the bakery, or the draft.

**Evals:** the `inbox` suite, at least 12 cases. Role-view and markup cases are safety cases.

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-08.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-F.** Twelve scenario questions on what this step builds, in the style of the PCSF-F exam (Panaversity Certified Startup Founders Fundamentals), whose Domain 9, *Ambient Workers and Model Independence*, this bootcamp prepares you for. The first six are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other six stand alone. Each question says how many answers to choose. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-F domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 8` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Between two farm visits

> Eoghan's startup in Kilkenny builds a worker for vets. Its inbox is an MCP App in Claude and ChatGPT. For one practice, the worker finds bills that farmers haven't paid and drafts a letter for each one. Orla owns the practice and decides on every letter. She does this between two farm visits, with about a minute for each item.
>
> Dermot keeps the practice's books. He has an inbox of his own.
>
> **Constraints**
>
> 1. Orla mostly says yes. She says no when a farm's animals have been ill lately, because the farm then has no income.
> 2. Dermot works with bills and payments. News about sick animals stays with Orla and the other vets.
> 3. WhatsApp alerts go to the practice's number. Orla gets them on her phone, and they also show on the front desk, where farmers stand and wait.
> 4. Most letters can wait for days. A few have to go out the same day, or the practice loses its claim.

**1.** Orla opens the draft of a letter to a farm. What should stand right beside the decision? *Choose one.*

- **A.** The worker's reasons for this letter
- **B.** The bills and payments of the last year
- **C.** The rule on which the letter is based
- **D.** The visits to the farm in the last weeks

**2.** The alert says only "A letter waits for you", with a link. Orla says that this is no help to her between two visits. What should Eoghan change? *Choose one.*

- **A.** The alert also carries the text of the letter
- **B.** Nothing, as the open item tells her all she needs
- **C.** The alert also says by when she has to decide
- **D.** The alert also names the farm and the amount

**3.** Orla declines a letter and writes: "No, half the calves are ill." Later Dermot sees the unpaid bill in his books. In his inbox, he asks the worker why no letter went out. What should it say? *Choose one.*

- **A.** Only Orla can see what happened to this letter
- **B.** Orla declined the letter, and she can tell you why
- **C.** Orla declined the letter, as animals there are ill
- **D.** The letter is with Orla, and nothing is decided yet

#### Case 2: Honey for forty shops

> Tuncay's startup in Mugla builds a worker for Nevin, who fills honey and sells it to forty shops. The worker has two duties. The delivery duty reads the orders in the mailbox and prepares each delivery for Nevin's approval. The payment duty reads the bank feed and prepares letters to shops that owe money.
>
> Nevin sees all of this in her inbox. She can edit or decline a draft there, change or pause a duty, and disconnect a source.
>
> **Constraints**
>
> 1. If a shop has owed money for more than 60 days, Nevin decides if it gets more honey. The delivery duty looks this up in the bank feed. A payment counts for the oldest bill first.
> 2. A shop with a deposit always gets its honey, whatever it owes. The list of deposits is in the business record.
> 3. The payment duty prepares one letter for a shop in three months, and no more.

**4.** Nevin changes her bank and disconnects the feed for two weeks. The Kaya shop, which is on the list of deposits, orders ten boxes. What should the delivery duty do? *Choose one.*

- **A.** Look up the shop's debt in the last copy of the feed
- **B.** Ask for Nevin's decision, as the debt can't be checked now
- **C.** Prepare the delivery for approval, as on any other day
- **D.** Keep the order open until the new feed is connected

**5.** On 3 June Nevin opens a letter to a shop whose owner is in hospital until the end of the month. She doesn't want to trouble them during that time. What should she do in the inbox? *Choose one.*

- **A.** Pause the payment duty until the end of the month
- **B.** Narrow the duty, so that it skips this shop in June
- **C.** Decline this letter, and leave the duty as it is
- **D.** Edit the letter, so that it asks for the money in July

**6.** The Poyraz shop has no deposit. It orders ten boxes and writes: "We paid everything on Monday." The worker looks it up:

```text
Open bills on Sunday     3,000 lira, 75 days old
                         4,200 lira, 20 days old
Bank feed, Monday        4,200 lira from Poyraz
```

What should the delivery duty do? *Choose one.*

- **A.** Ask for Nevin's decision, because of the old debt
- **B.** Prepare the delivery, and mark both bills as paid
- **C.** Ask for Nevin's decision, as the mail isn't true
- **D.** Prepare the delivery, and keep the rest of the debt open

#### Single questions

**7.** Wulan's startup in Malang tests two item pages with the owner of a coffee roaster. The owner makes 30 decisions with each page:

```text
                              Short page   Long page
Minutes for each decision     1            2.5
Decisions corrected later     3            0
Minutes for each correction   20           -
```

Which page should Wulan keep, if the owner's time decides? *Choose one.*

- **A.** The long page, which takes less of it in all
- **B.** Either page, since both take about the same
- **C.** The short page, which takes less of it in all
- **D.** The short page, with a reminder to read slowly

**8.** A seed merchant in Pardubice reads buyers' mails in a worker's inbox. The page cleans each mail before it shows it. One mail and what the page made of it:

```text
Mail:   Take the offer if the price is <500, and not if it is >700.
Page:   Take the offer if the price is 700.
```

What should the founder change? *Choose one.*

- **A.** Show each mail as plain text, with all its characters
- **B.** Show the model's summary in place of the mail
- **C.** Let the page draw each mail with its own layout
- **D.** Give the page a better filter for code inside mails

**9.** In a startup in Pereira, an item shows a supplier's price, the draft of the order and the decision. A shop owner tests it. One decision should take less than two minutes:

```text
Item 1   4 min   opened the mail, read one line: "We bring it on the 14th."
                 Asked: "Is Monday's order gone then?"
Item 2   5 min   opened the mail, read one line: "It comes by Friday."
                 Asked if Monday's order would still arrive
Item 3   3 min   opened the mail, read the line with the date,
                 then looked through the history
```

Which two changes to the first screen should the founder make? *Choose two.*

- **A.** Show the delivery day next to the price
- **B.** Show the supplier's whole mail under the draft
- **C.** Show the item's history without a click
- **D.** Say what each answer does to earlier orders

**10.** A wool supplier writes to a carpet maker in Ouarzazate. The next delivery comes a week later, and from now on payments should go to a new bank account. Yassine decides about delivery dates. Only Samira may change bank details. The two points have nothing to do with each other. How should this mail appear in the inbox? *Choose one.*

- **A.** As one item for Yassine, who knows the supplier
- **B.** As one item, on which the two decide together
- **C.** As two items, one for Yassine and one for Samira
- **D.** As one item for Samira, who has the riskier part

**11.** The owner of a glass workshop in Waterford asks Claude: "Is there anything for me before lunch?" The worker's inbox tool returns:

```text
waiting 0     running 3     done 11     blocked 0
```

What should the owner see? *Choose one.*

- **A.** The work list, with all fourteen jobs sorted by state
- **B.** The work list, with a line above it that nothing waits
- **C.** A sentence: nothing waits, and three jobs are running
- **D.** The work list, opened at the three jobs that are running

**12.** At a tea wholesaler in Trabzon, a discount of more than 5 percent needs the yes of both partners. The worker has drafted an offer of 12,400 lira from the price list. One partner, Asli, opens the item, changes the amount to 11,500 lira and presses the button to approve. What should the worker do? *Choose one.*

- **A.** Send the offer of 12,400 lira, which code has checked
- **B.** Save a new revision, and ask the other partner for a yes
- **C.** Save a new revision, and send it with Asli's approval
- **D.** Refuse the change, because code has worked out the amount

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** Recent illness on the farm is what makes Orla say no (constraint 1). If it is hidden, a yes becomes easier than a no. (A) gives her only the case for a yes. What she needs in her minute is the possible reason against it. (B) would be first if her no depended on how a farmer usually pays. It can stand further down. (C) is the same for every letter, so it doesn't help her with this one. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Your design call: what does an item show first?](#your-design-call-what-does-an-item-show-first)

**2. C.** A few letters can't wait until the evening (constraint 4). The time limit says so, and tells the people at the desk nothing about a farm. (A) shows even more to the desk, and invites a decision without the evidence. (B) is right when no letter is ever urgent. Here she would have to open each link to find the few that are. (D) would help her to judge, but farmers at the desk could read who owes what (constraint 3). *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [What you will build](#what-you-will-build)

**3. B.** Dermot needs to know that no letter will come, because he plans with the payments. The reason is news about sick animals, which isn't for him (constraint 2). (A) keeps back too much. The state of a bill is part of his work. (C) is the full answer, and right for the other vets. Dermot's role doesn't cover the reason. (D) isn't true, and Dermot would wait for a letter that never goes out. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [What you will build](#what-you-will-build)

**4. C.** A shop with a deposit gets its honey whatever it owes (constraint 2), so this delivery needs nothing from the feed. (A) uses old figures as if they were current, and does so for nothing. (B) is right for a shop without a deposit, where the age of the debt decides (constraint 1). For this shop, the debt plays no part. (D) lets a customer wait for a figure that nobody will use. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.2 Keeping Commitments in the Business Record). Read:* [Step 4, Your design call: what happens when the sources don't agree?](../step-04-dates-money-and-the-record/#your-design-call-what-happens-when-the-sources-dont-agree)

**5. C.** The duty won't prepare another letter for this shop before September (constraint 3), so one no is enough. (A) also stops the letters to the other 39 shops. (B) is right when the next letter would come within the month. Here it changes a duty to stop something that won't happen. (D) still sends a letter about money to somebody in hospital. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [What you will build](#what-you-will-build)

**6. D.** The payment covers the bill of 3,000 lira first and 1,200 lira of the other (constraint 1). What is left, 3,000 lira, is only 20 days old. (A) would be right if a part of the bill of 75 days were still open. The bank feed shows that it is paid. (B) believes the mail. The feed shows 4,200 of 7,200 lira. (C) is careful, but her rule asks only for the age of the debt. The words of the mail change nothing in either direction. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.6 Surviving Hostile Input, Interruptions and Other Tenants). Read:* [The rails](#the-rails)

**7. A.** The short page takes 30 x 1 + 3 x 20 = 90 minutes. The long page takes 30 x 2.5 = 75. (B) would be true if a correction took 15 minutes. At 20, the difference is 15 minutes in every 30 decisions. (C) counts the decisions and forgets the hour of corrections. (D) is a hope. Nobody has measured what a reminder changes. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.9 Benchmarking and Pricing Honestly). Read:* [Why this step matters](#why-this-step-matters)

**8. A.** The filter took "<500, and not if it is >" for page code and removed it. Plain text loses nothing, and nothing in it can run. (B) puts a second text between the merchant and the source that should prove it. (C) would treat text from outside as page code, and it could then change what the page does. (D) is a common cure, but the next filter also has to guess what is code and what is not. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.6 Surviving Hostile Input, Interruptions and Other Tenants). Read:* [The architecture](#the-architecture)

**9. A, D.** The owner opened every mail for one line, the date, and asked twice what becomes of an earlier order. With both on the first screen, nothing has to be looked up. (B) contains the date, but the owner would still have to search for it. The mail can stay one click away. (C) adds more to read. The owner opened it once, and it didn't answer the question about Monday's order. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Your design call: what does an item show first?](#your-design-call-what-does-an-item-show-first)

**10. C.** An item asks for one decision. The mail holds two, for two people with different rights. (A) shows a change of bank details to somebody who may not make it, and Samira wouldn't see it. (B) is right when the two points depend on each other. Here one of them would wait for the other's answer. (D) leaves the delivery date with somebody who doesn't decide about it. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Key concepts](#key-concepts)

**11. C.** The owner asked a question with one answer, and there is nothing to look through or decide. (A) is right when several items wait and the owner wants to go through them. (B) says the right thing, but opens a page on which there is nothing to do. (D) shows jobs that need nothing from the owner. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [Learn first](#learn-first)

**12. B.** 900 of 12,400 lira is about 7 percent. An edit in the inbox goes through the same checks as anything else, and this one needs both partners. (A) sends an amount that Asli has just changed. (C) is right for a discount of up to 5 percent, which Asli may give alone. (D) goes too far. Partners may give a discount, and code checks only whether the rule is kept. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.5 The Inbox and Approval Bound to a Revision). Read:* [The part you build: the inbox](#the-part-you-build-the-inbox)

</details>

## Submission checklist

- [ ] The work list and item view in Claude and ChatGPT, with `claude.png` and `chatgpt.png`
- [ ] Role views, and edit, narrow, pause and disconnect from the item
- [ ] WhatsApp alerts with the headline and a link only
- [ ] Review times from three sessions
- [ ] `run.md` and `trace.png`
- [ ] **Evals:** `inbox`
- [ ] **Tenant isolation:** the cross-tenant suite passes, with this step's new records, events and requests covered for Crescent Sweets
- [ ] **Benchmark records:** review minutes per decision in the product record
- [ ] **Your prompts:** `PROMPTS.md`, in order, with a line under each prompt you rewrote
- [ ] **Decisions:** your design call in the Decisions table marked **Me**, committed before the code that builds it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-08-done` and pushed

## References

- [The ambient worker](../docs/ambient-worker.md) · [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview)

---

[← Step 07: When to Interrupt](../step-07-when-to-interrupt/) · [Roadmap](../README.md#roadmap) · [Step 9: The Reference Day, End to End →](../step-09-the-reference-day-end-to-end/)
