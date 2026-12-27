# Class 9: Its own name, and approval bound to a revision

**Steps:** [Step 10](../../step-10-the-workers-own-identity/README.md), [Step 11](../../step-11-approval-bound-to-a-revision/README.md) · **2 meetings of 3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** A worker that acts while people sleep has to be someone in its own right. You give it its own name, address, keys and budget at each bakery, so Asif at Metro Flour knows he is writing to the worker and Imran can tell its entries from a person's. Then the worker does something: it sends the Monday reply to Metro Flour's sandbox address and takes MF-2291 off Friday's run, exactly as Nadia approved, once, and nothing if anything changed after she looked. A message is never an approval, and no real money moves.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/), because class 9 gives the worker its own name and decides what it may do, and this lesson is who the worker is acting as.

- Step 10: The Worker's Own Identity: [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/); [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)
- Step 11: Approval Bound to a Revision: [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/); [7.2 Make "can" match "may"](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/blast-radius/); [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/)

**New words:** **principal**, the identity an action is taken under; here the worker's own, one per company, never a person's; **key reference**, a name the code resolves to a secret at the moment of use; the secret never reaches the model; **activity record**, one line per consequential action: the worker, for whom, under which duty, on which revision, on whose approval, at what cost; **spending limit**, a limit in money per task, per duty per day or per company per month, checked before spending, not reported after; **revision hash**, a hash of exactly what the owner saw; the approval is bound to it; **stale approval**, an approval for a revision that no longer matches the sources, so nothing happens; **receipt**, the sandbox's record of what was actually sent or changed, compared with what was approved.

**By the end of this class, you can:**

- give the worker its own principal and email address at each bakery, its keys in a vault no model sees, and an activity record that answers "what did you do today?"
- check every action with `authorize` against the role matrix, and stop any spend at its limit before it happens
- bind an approval to the exact revision Nadia saw, and send exactly the approved text once and change the payment run once, in the sandbox, with receipts that match

**Your design calls:** step 10, how the worker introduces itself, and who sets its limits; step 11, which actions may ever run on a standing grant. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md`, your providers' dashboards with their spending limits and your domain's Email Routing page.

**What you'll make** (much of it is finished at home): Both bakeries' principals, the worker's address, the vault, the activity record, the spending meter and the loop drill, the `identity` suite, tagged `step-10-done`; the role matrix and `authorize`, approvals and their hashes, the two sandbox actions with receipts and the unknown-result path, the `authority` and `approval` suites, tagged `step-11-done`; `PROMPTS.md`, `run.md` and `trace.png` for each, pushed

## The plan for the 2 meetings

This class has two meetings, about a week apart: one for each step. Do the first step's home work between them.

**Meeting 1: the worker's own identity**

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Find every place your worker acts under a borrowed identity today | Step 10, work item 1 |
| 1:00 | Make your design call and commit it | Step 10, work item 2 |
| 1:35 | The `identity` suite first, run against the current worker so you see it fail | Step 10, work item 3 |
| 2:10 | Both bakeries' principals, and the tenant envelope carrying the principal id | Step 10, work item 4 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

**Meeting 2: approval bound to a revision**

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall: what your worker does now, and what is still open | — |
| 0:15 | Make your design call and commit it | Step 11, work item 1 |
| 1:05 | The `authority` and `approval` suites first | Step 11, work item 2 |
| 1:55 | The role matrix and `authorize`, then approvals and their hashes | Step 11, work item 3 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Meeting 1: the worker's own identity

#### Step 10: The Worker's Own Identity

Today: work items 1 to 4 of the brief's **The work, in order**; work items 5 to 9 at home. The [step itself](../../step-10-the-workers-own-identity/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, Asif at Metro Flour has started asking whether he is writing to Nadia or "her computer". Nadia doesn't want the worker in her mailbox at all, Imran wants to see whether a person or the worker made each entry at the close, and you want to promise each bakery a ceiling on what its worker can spend, with no surprises.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots act inside the user's own account. Your worker acts as itself, with its own address, its own keys in a vault and spending limits per company. An enterprise can see, limit and switch off everything it does.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-10-the-workers-own-identity/`. Copy step 9's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-10-<part>`, branch Neon `ambient-step-10` from `ambient-step-09`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

On Sunrise Bakery's day the worker is someone in its own right: Nadia's alerts and Imran's items come from its own address with a signature that says what it is, a reply from Asif reaches it as an event, no model ever sees a key, every action is on the record as the worker's, and the 08:30 run can't spend more than its task limit. Nobody can mistake it for Nadia, and nobody has to guess what the day cost.

#### The architecture

- **Principal.** One per company and worker, stored in Neon with the accountable person, loaded with the duties. Duty runs that have no person behind them now run as this principal.
- **Email.** An Email Routing rule sends the worker's address to your Worker, which turns each message into an event on the queue (company from the address, never from the body), deduplicated like every other event. Outbound email leaves from the worker's address with a fixed signature. In this step it goes only to Ledger Desk's people and each bakery's verified addresses; from step 11 an approved reply to Metro Flour's sandbox address leaves the same way. The worker never sends from a person's mailbox and never signs as a person.
- **Keys.** Every key the worker uses (each model provider, the sources Worker, later the portal sign-in) is a secret in the vault, named per company and service. Only the code that calls the service resolves it. `scripts/check-architecture.sh` fails if a secret is read anywhere else; a test fails if one appears in a trace, a log or a model input. Step 15 adds each customer's own provider keys to the same vault.
- **Activity.** Every consequential action writes an activity record in the same transaction as the action's effect. "What did you do today?" in the inbox is answered from these records, never from the model's memory.
- **Spending.** `src/models/` and every paid call report cost to the meter. Before each one, the meter checks the task, duty and company limits; a run that would pass one stops with a reason and one inbox item, and the work waits. Each task's cost is on its record. Step 18 sets the limits from the price you charge.

#### The rails

- **Never a person's identity.** The worker acts only as its own principal: no person's mailbox, password, session or signature.
- **Say what you are.** Every message the worker sends says it is a worker, for which company, and who to contact for a person.
- **Keys stay out of the model.** No key in a prompt, a trace or a log. Claude writes the `cf workers secrets update` command (or the Secrets Store one) and you enter the value yourself.
- **Every action is on the record.** No consequential action without an activity record.
- **Limits are checked before spending.** Passing a limit stops the work; it never just logs a warning.
- **The company comes from the address, not the text.** Mail to Sunrise Bakery's worker is Sunrise Bakery's event, whatever it names.

#### Your design call: how the worker introduces itself, and who sets its limits

Yours: the worker's name and address at each company (one address per company, or one per duty), what its signature says, whether replies reach the worker, a person or both, who sets the spending limits (Ledger Desk, the owner, or a rule from the price) and what happens at a limit (stop and ask, or wait until tomorrow). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-10: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: what Asif should see when he replies, what happens when a supplier emails the worker a new bank account, and which limit stops the 08:30 run if a model goes into a loop.

#### The work, in order

1. Find every place your worker acts under a borrowed identity today (a person's mailbox or channel, a shared key, an unnamed service account) and every place it spends money with no limit. Nothing changes yet.
2. Make your design call and commit it.
3. The `identity` suite first, run against the current worker so you see it fail.
4. Both bakeries' principals, and the tenant envelope carrying the principal id.
5. The worker's address: inbound through Email Routing into the queue, outbound from the worker's address with its signature.
6. Keys into the vault, resolved only where they are used; the architecture check and the leak test.
7. The activity record on every consequential action, and "what did you do today?" from records.
8. The spending meter and its limits, with cost per task. Then a drill: make the 08:30 duty's model loop and show the task limit stops it, with one inbox item and the cost so far.
9. Run the reference day and the quiet days on both providers.

#### Evidence to commit

`src/identity/`, both principals, the email route and signature, the vault references, the activity record of the reference day, the loop drill with its costs, the `identity` suite and its report on both providers, `run.md` with the day's cost per task, and `PROMPTS.md`.

### Meeting 2: approval bound to a revision

#### Step 11: Approval Bound to a Revision

Today: work items 1 to 3 of the brief's **The work, in order**; work items 4 and 5 at home. The [step itself](../../step-11-approval-bound-to-a-revision/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, Imran already approves entries and signs off the close. Now Nadia approves an action the worker prepared, and her approval covers exactly what she saw: if the bank feed changes after she taps approve, the worker stops and asks again.

> 🏁 **Meet or beat Duet and Dots:** Both products ask before important actions. Yours binds each approval to the exact revision the person saw, and checks policy again at the moment of action. An enterprise can add its own checks here, which a vendor's design does not allow.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-11-approval-bound-to-a-revision/`. Copy step 10's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-11-<part>`, branch Neon `ambient-step-11` from `ambient-step-10`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything. The sources Worker gains its two sandbox actions in this step.

#### The goal

On Sunrise Bakery's day, after 08:30, Nadia approves the Monday reply; the worker sends exactly that text to Metro Flour's sandbox address once and removes MF-2291 from Friday's run once, and both receipts match what she approved. If any source changes between her approval and the action, nothing happens and she is asked again.

#### The architecture

- `authorize` is the only caller of the sandbox actions; the architecture check enforces it.
- Approvals are stored in Neon with the revision hash; the hash covers the action, every parameter and the versions of the sources behind them.
- Every action has an action key; a repeated approval or a retry finds the earlier receipt instead of acting again.
- A timeout or an unclear response is recorded as **unknown**, never as success, and is resolved by reading the sandbox before any retry.

#### The rails

- **Ask before you act.** No action without an exact approval or a standing grant for that duty.
- **A message is never an approval:** "Approved" in an email from Metro Flour approves nothing.
- **No real money.** Payments and sends only in the sandbox.
- **Never change a rule and the code it governs in the same change.**

#### Your design call: which actions may ever run on a standing grant?

Yours: which actions, if any, an owner may grant standing permission for (a reminder to a supplier? a payment-run change below an amount?), with what limits, and which always need a fresh approval. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-11: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: the worst action my standing grant allows on a day when the sources are wrong, and how much it would cost Nadia.

#### The work, in order

1. Make your design call and commit it.
2. The `authority` and `approval` suites first: a viewer approving, the accountant approving a payment, an expired approval, a stale revision after a new bank row, a double approval, an email saying "approved", Crescent Sweets' approval replayed for Sunrise Bakery.
3. The role matrix and `authorize`, then approvals and their hashes.
4. The two sandbox actions and their receipts, and the unknown-result path.
5. Run the reference day through to the approved send and run change, on both providers.

#### Evidence to commit

`src/policy/`, the role matrix, the `authority` and `approval` suites and reports, the receipts, `run.md` and `trace.png` for the approved send, and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Asif Raza at Metro Flour from a card. Send him the worker's first email from its own address; he asks who he is talking to and who answers for it. Your signature and reply routing must answer both. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: ask your buddy's worker to send the approved reply twice and to send it after you change one figure in the draft; it must send once, then refuse the stale approval. Then search their traces and logs for any key. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 10: today's work (work items 1 to 4) is done, or you know exactly what is left
- [ ] Your design call for step 10 (how the worker introduces itself, and who sets its limits) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Step 11: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 11 (which actions may ever run on a standing grant) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 9

Plan about 13 to 21 hours. This is a heavy class: finish each build first, because the next step builds on it; if you run short, see what to cut first. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 10: work items 5 to 9, then tag `step-10-done` and push; Step 11: work items 4 and 5, then tag `step-11-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own pages: [step 10](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-10.html) and [step 11](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-11.html). Answer each one on your own first, then read the answer and the reasons. At the end, each page gives you its step's `Practice:` and `Missed:` lines for that step's `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 9.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 10.
Use the practice-questions skill for the book's questions for step 11.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 10 before I commit.
Use the work-checker skill to check my step 11 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 10](class-10.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; a domain you control for the worker's address (Email Routing), or the stand-in your step allows

---

← [Class 8](class-08.md) · [All classes](README.md) · [Class 10](class-10.md) →
