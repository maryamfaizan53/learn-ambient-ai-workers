# Class 7: The inbox in the chat

**Steps:** [Step 08](../../step-08-the-inbox-in-the-chat/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Nadia already talks to Ledger Desk in WhatsApp and in Claude or ChatGPT. You turn that into one private work list, where a WhatsApp alert is only a pointer and every decision happens signed in, against the item. The class measures whether the owner can understand an item and decide fast, because an ambient worker that saves her an hour and costs her twenty minutes of reading is not worth much.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/), because class 7 builds the inbox, and this lesson is who a click acts as.

- Step 08: The Inbox in the Chat: [20.2 When does a screen beat text?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/when-a-screen-beats-text/); [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/); [20.7 What if the data holds page code?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/untrusted-text-on-the-screen/); [6.3 Readers and the record](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/work-you-did-not-watch/); [9.4 Explain what runs, and who still checks](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/explaining-value-and-limits/)

**New words:** **work list**, one private list per person of what is running, waiting, done or blocked; **item view**, one item opened: its sources, the draft, the next decision and its history; **one decision**, an item asks the owner for one decision at a time, with the figures behind it; **review time**, how long a person takes to understand an item and decide, measured in a review session.

**By the end of this class, you can:**

- grow the Academy's MCP App and WhatsApp channel into one private work list per person, in Claude and ChatGPT
- show each person only what their role allows, and make a pause from the inbox really pause the duty
- measure review time in sessions with a classmate playing Nadia, against the target your design call set

**Your design calls:** step 08, what does an item show first. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md` and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): The work list, item view and actions, the `inbox` suite, three review sessions recorded, `PROMPTS.md`, `run.md` and screenshots in Claude and ChatGPT, tagged `step-08-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Make your design call and commit it | Step 08, work item 1 |
| 1:10 | The `inbox` suite first | Step 08, work item 2 |
| 1:55 | The work list and item view, then the actions | Step 08, work item 3 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 08: The Inbox in the Chat

Today: work items 1 to 3 of the brief's **The work, in order**; work item 4 at home. The [step itself](../../step-08-the-inbox-in-the-chat/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, Nadia asks Claude "what needs me today?" and sees one item: Metro Flour's demand, with the two options, the figures behind each and the drafted reply. Imran sees the same task from the accountant's side in ChatGPT, but not Nadia's private calendar. Neither has to learn a new app.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots have a finished inbox inside their own apps. Yours is an MCP App inside Claude or ChatGPT, one per person, walled per company, under your product's name. You meet them on one place to decide, and beat them because it is yours to brand and sell.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-08-the-inbox-in-the-chat/`. Copy step 7's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-08-<part>`, branch Neon `ambient-step-08` from `ambient-step-07`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

Nadia sees one item for Sunrise Bakery's day, opens it, understands it and decides in under the time your design call sets, in Claude or ChatGPT. Imran and a viewer see only what their roles allow. A pause from the inbox really pauses the duty.

#### The architecture

- The inbox reads tasks and revisions from Neon through the tenant module; it holds no state of its own.
- Widgets use standard MCP Apps APIs only and treat every source text as untrusted (escaped, never executed).
- Actions from the inbox call the same `src/duties/` and (from step 11) approval checks as everywhere else.

#### The rails

- **The tenant comes from identity:** a click acts as the person who clicked, in their company.
- **Outside text is data:** an invoice line shown in the inbox can't run code or change what the buttons do.
- **Keep the private private:** the private calendar entry is visible only to Nadia, and never in a WhatsApp message.

#### Your design call: what does an item show first?

Yours: the order and depth of what an item shows (the decision first, or the figures first?), what WhatsApp may carry, and what each role sees. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-08: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: what Nadia needs to see to say no safely, and whether my design makes yes easier than no.

#### The work, in order

1. Make your design call and commit it.
2. The `inbox` suite first: role views, a pause, a disconnect, an invoice with markup in its text, a WhatsApp alert carrying a figure (must fail).
3. The work list and item view, then the actions.
4. Review sessions with a classmate playing Nadia on three items; record the times.

#### Evidence to commit

`src/inbox/`, the widget code, the `inbox` suite and report, screenshots `claude.png` and `chatgpt.png`, review times in `NOTES.md`, `run.md` and `trace.png`, and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Nadia from a card, on her phone. She opens three items cold; you time her, say nothing, and write down where she hesitates. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: open one of your buddy's inbox items as Crescent Sweets' owner, and one by guessing its URL; both must fail. Then time yourself deciding one of their items cold. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 08: today's work (work items 1 to 3) is done, or you know exactly what is left
- [ ] Your design call for step 08 (what does an item show first) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 7

Plan about 6 to 10 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 08: work item 4, then tag `step-08-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own page: [step 8](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-08.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 7.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 8.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 8 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 8](class-08.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

---

← [Class 6](class-06.md) · [All classes](README.md) · [Class 8](class-08.md) →
