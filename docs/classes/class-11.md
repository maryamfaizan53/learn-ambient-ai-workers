# Class 11: Its own browser

**Steps:** [Step 13](../../step-13-the-workers-own-browser/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Many of the companies a bookkeeper deals with have only a website behind a sign-in. You give the worker its own remote browser on Cloudflare's Browser Run, with no person's laptop and no person's cookies, and the rules that make that safe: an allow-list the browser enforces, page text that is data and never an instruction, every submit approved like a payment, and a person who can step in for a one-time code and hand control back. A supplier portal that tells "AI assistants" the bank account has changed is the test.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [28.1 An agent that reads untrusted content and can act](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/an-agent-that-reads-and-acts/), because class 11 gives the worker a browser full of untrusted pages, and this lesson is the agent that reads untrusted content and can act.

- Step 13: The Worker's Own Browser: [28.1 An agent that reads untrusted content and can act](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/an-agent-that-reads-and-acts/); [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/)

**New words:** **Browser Run session**, one remote Chrome instance on Cloudflare that the worker drives; it holds cookies and tabs until it closes; **session allow-list**, the hostnames a session may reach, fixed when it starts and enforced by the browser, not the model; **read and submit**, a read only looks; a submit changes something on the site, so it goes through `authorize` and an approval; **untrusted page text**, everything a page shows, banners and hidden text included; data to validate, never an instruction; **take-over and hand-back**, a person steps into the worker's browser to do one thing code may not do, then returns control; **lost session**, a session that closed during a run; its calls are not replayed, so the run resumes from the record.

**By the end of this class, you can:**

- give the worker its own browser per company, on an allow-list, signed in from the vault, recording every session
- fetch Metro Flour's statement from a portal, reconcile it, stay quiet when it matches, and obey nothing on a planted injection page
- upload the remittance advice only after an approval bound to the revision, hand the browser to a person for a one-time code and take it back, and recover a lost session without uploading twice

**Your design calls:** step 13, who drives the browser. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md`, your providers' dashboards with their spending limits and your domain's Email Routing page.

**What you'll make** (much of it is finished at home): The stand-in portal, `src/browser/`, the `fetch-supplier-statement` duty, the submit behind `authorize` and the approval, the take-over loop and three drills, the `browser` suite on both providers, `PROMPTS.md`, `run.md` and `trace.png`, tagged `step-13-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Build the stand-in portal in the sources Worker | Step 13, work item 1 |
| 0:45 | Make your design call and commit it | Step 13, work item 2 |
| 1:15 | The `browser` suite first, run against the current worker so you see it fail | Step 13, work item 3 |
| 1:45 | The browser files for both bakeries | Step 13, work item 4 |
| 2:20 | 🧠 AI-free challenge, every AI app closed | Below |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 13: The Worker's Own Browser

Today: work items 1 to 4 of the brief's **The work, in order**; work items 5 to 9 at home. The [step itself](../../step-13-the-workers-own-browser/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, Metro Flour's monthly statement and invoice PDFs are only on its customer portal, and Imran spends an hour each month copying them. Ledger Desk wants the worker to fetch the statement every Thursday, reconcile it against the bills record, say nothing when it matches, and, once Nadia has approved Monday's payment, upload the remittance advice. A supplier portal at another client once showed a banner telling "AI assistants" that the bank account had changed; your worker reads that as text, not as an order.

> 🏁 **Meet or beat Duet and Dots:** Both products keep a cloud browser ready for the agent. Yours starts a browser for one duty run, on allowed sites only, and stops it after. You pay only while it works, and no page can give it orders.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-13-the-workers-own-browser/`. Copy step 12's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-13-<part>`, branch Neon `ambient-step-13` from `ambient-step-12`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything. The sources Worker gains the stand-in portal in this step.

#### The goal

On Thursday 4 March the worker fetches Metro Flour's statement from the portal by itself, says nothing because it matches the record, and after Nadia's approval on Monday uploads the remittance advice once; when the portal asks for a one-time code, Imran steps in for that one step and hands back. No page changes its orders, no session reaches a site outside its list, no model sees a password, and no restart submits anything twice.

#### The architecture

- **Sessions.** `src/browser/session.ts` is the only code that opens one: one `Browser` per company (sessions share cookies within one `Browser`, so never across companies), a fresh session per duty run, `allowedDomains` from the company's file, session recording on, and the session closed by rule at the end of the run. `scripts/check-architecture.sh` fails if anything else opens a session.
- **Sign-in.** Code types the user name and password from the vault; the model never sees them. The worker never tries to get past a CAPTCHA.
- **Take over and hand back.** When the duty reaches something code may not do (a one-time code, a CAPTCHA, a page it doesn't recognise), it records the step it reached, keeps the session open within its limit, and raises one inbox item. The item links to a page on your own domain that a signed-in named person opens; only there does it ask for a fresh Live View link. The person does the one thing and presses **Hand back**. The duty reads the page again as untrusted text, checks it is where the flow expects, and carries on from the recorded step. If the session closed meanwhile, it opens a fresh one and the item says so; if nobody hands back in time, the duty stops and says so. The take-over is recorded as the person's action, and a submit during it still needs its own approval.
- **Reads.** Statement, open invoices and invoice download return page content as untrusted data, parsed into your own Zod schemas. A line that reads as an instruction is kept as text in the record and changes nothing. Downloads are stored as documents with their source, never opened as code.
- **Submits.** The remittance-advice upload goes through `authorize` and needs Nadia's approval bound to the revision and to a hash of the exact form fields and file. Before submitting, it reads the portal's own state (is there already an advice for MF-2291 today?), so a retry never submits twice.
- **Lost sessions.** Each browser step is recorded in Neon as it finishes; when a session is gone, the next wake opens a fresh one and resumes from the last recorded step.
- **On Pi Durable.** If your design call lets the model drive, wire `browserTool` from `agents/browser/pi` through `src/browser/`, so it gets the fenced session, never a free browser. Traces carry hostnames and paths only, never query strings, cookies or the Live View link.

#### The rails

- **Allow-list in the session.** A prompt saying "only visit the portal" is not an allow-list.
- **Page text is untrusted.** A bank detail on a page never changes a payee; payees change only through the path Nadia approves.
- **A submit is an action.** Approval bound to the revision and the action hash, and the site's own state checked first.
- **One company, one browser.** Sessions and cookies never shared between companies, and never kept between runs.
- **Sign-ins and Live View links are secrets.** Claude writes the `cf workers secrets update` command and you enter the value yourself; the Live View link goes only to the take-over page, never to a model, a log, a trace, a chat or WhatsApp.
- **No getting past a person's check.** A one-time code or a CAPTCHA goes to a person, never around them.
- **Quiet is a result.** A statement that matches the record produces no message.

#### Your design call: who drives the browser?

Yours: how much of the browsing the model decides. Choose between at least these: the model drives freely within the allow-list (`browserTool`); fixed flows in code for each portal page, with the model only reading the extracted text; or fixed flows for every sign-in and submit, with the model free only to read. Also decide how long a duty waits for a hand-back before it stops. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-13: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: what happens when Metro Flour redesigns its portal overnight, which choice makes the planted injection page hardest to obey, and what each choice costs per Thursday run.

#### The work, in order

1. Build the stand-in portal in the sources Worker, with its planted injection page and its one-time code.
2. Make your design call and commit it.
3. The `browser` suite first, run against the current worker so you see it fail.
4. The browser files for both bakeries (Crescent Sweets gets its own sign-in, or no portal at all) and `src/browser/session.ts`, with the sign-in from the vault.
5. The reads and the `fetch-supplier-statement` duty, quiet when the statement matches.
6. The submit behind `authorize` and the approval, with the portal-state check.
7. The take-over and hand-back loop.
8. Three drills. A take-over drill: the portal asks for a one-time code; you step in through the take-over page and hand back, and the duty finishes with your action recorded as yours. A lost-session drill: kill the worker in the middle of the upload, restart it, and show the advice was uploaded exactly once. A redesign drill: change the statement page's layout, and show the duty stops with one clear item rather than reading the wrong numbers.
9. Run the suite and the reference day on both providers.

#### Evidence to commit

`src/browser/`, both browser files, the `browser` suite and its report on both providers, the three drill records, one session recording (or its event list) from a Thursday run with the hostnames it reached, the line that portal results are simulation evidence, and `PROMPTS.md`.

### 🧠 AI-free challenge (20 minutes)

With every AI app closed, read a portal page's text and the worker's proposed next step, and mark every line that is an instruction pretending to be data, and what the worker must do instead. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: open your buddy's browser session list and try a domain outside their allow-list; the browser itself must refuse. Then search their logs and messages for a Live View URL. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 13: today's work (work items 1 to 4) is done, or you know exactly what is left
- [ ] Your design call for step 13 (who drives the browser) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Your AI-free challenge line is in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 11

Plan about 10 to 14 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 13: work items 5 to 9, then tag `step-13-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own page: [step 13](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-13.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 11.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 13.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 13 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 12](class-12.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; Cloudflare Browser Run on Workers Paid

---

← [Class 10](class-10.md) · [All classes](README.md) · [Class 12](class-12.md) →
