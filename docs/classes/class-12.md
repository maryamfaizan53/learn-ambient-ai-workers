# Class 12: Its own computer

**Steps:** [Step 14](../../step-14-the-workers-own-computer/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Some work needs a computer: a bank's CSV export, a supplier's PDF statement, a reconciliation, the close workbook Imran signs. You give the worker its own Linux sandbox on Cloudflare, one per company, started when a duty needs it and stopped when the work is done, so it costs nothing while it waits. Nothing that comes out of it is trusted until code has checked it against the books.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/), because class 12 gives the worker a computer whose output is untrusted, and this lesson is why it fails closed.

- Step 14: The Worker's Own Computer: [28.1 An agent that reads untrusted content and can act](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/an-agent-that-reads-and-acts/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**New words:** **sandbox**, an isolated Linux machine the Worker starts and talks to; its code sees only what you copy in; **logically persistent, physically on demand**, the computer's name, files and history last; the machine runs only while there is work; **working folder**, the files a duty keeps between runs, saved to R2 or a snapshot before the machine stops; **untrusted output**, any file or number from the sandbox, until it has been checked against the records; **idle cost**, what a machine costs while it waits; an idle instance is still billed, so the duty stops it; **execution ladder**, the order of preference for a job: a tool, a fixed script, the browser or free-form code, then a person.

**By the end of this class, you can:**

- place every job on the execution ladder, and give the worker its own Linux sandbox per company only where a script does the job better
- prepare February's close workbook on its own, every number checked against the books and traced to a source, with no key and no network inside the sandbox
- keep the working folder between wakes, stop the machine when idle, and report what each close cost

**Your design calls:** step 14, what the model may write and run. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), [the reference day](../reference-day.md), a terminal for keys and secrets, `benchmarks/scorecard.md`, your providers' dashboards with their spending limits and your domain's Email Routing page.

**What you'll make** (much of it is finished at home): The execution-ladder table, `src/computer/` with its limits and cost reporting, the reconciliation script and the `prepare-close-workbook` duty with its checks, the restart and idle drills, the `computer` suite on both providers, `PROMPTS.md`, `run.md` and `trace.png`, tagged `step-14-done` and pushed

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Find every job your worker does today that a script or a sandbox would do better | Step 14, work item 1 |
| 0:50 | Make your design call and commit it | Step 14, work item 2 |
| 1:25 | The `computer` suite first, run against the current worker so you see it fail | Step 14, work item 3 |
| 2:00 | Both bakeries' computer files | Step 14, work item 4 |
| 2:40 | 🔍 Peer check: try to break a classmate's worker | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 14: The Worker's Own Computer

Today: work items 1 to 4 of the brief's **The work, in order**; work items 5 to 8 at home. The [step itself](../../step-14-the-workers-own-computer/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🚀 **For your venture:** for Ledger Desk, Imran spends most of close day copying exports into a workbook. Ledger Desk wants the worker to prepare February's workbook on Friday 5 March by itself, every number traced to a source, checked against the books before Imran sees it, and to tell each bakery what its computer cost that month.

> 🏁 **Meet or beat Duet and Dots:** Both products keep a cloud computer ready. Yours starts a sandbox per company for one run, with no internet and no keys, and stops it after. You meet them on real work with files, and beat them on cost and control.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)), working inside `step-14-the-workers-own-computer/`. Copy step 13's code by the copy rules in `AGENTS.md` (Step folders): rename every deployed resource to `ambient-step-14-<part>`, branch Neon `ambient-step-14` from `ambient-step-13`, make a fresh `.dev.vars`, set `compatibilityDate` to today in UTC, and confirm the typecheck, the tests and `npm run evals` pass before you change anything.

#### The goal

On close day the worker prepares February's workbook on its own computer, every number traced to a record or a source file and checked against the books before Imran sees it, from a machine that ran for minutes, had no network and no keys, and kept its files for March.

#### The architecture

- **The machine.** `src/computer/machine.ts` is the only code that starts a sandbox: one per company and worker, named from the tenant helper; started by a duty run, stopped at the end of the run or after the idle limit; the working folder saved before it stops. `scripts/check-architecture.sh` fails if anything else starts one.
- **The tools the model sees.** A small surface, each behind `authorize`: start the computer, run a named job (or a free-form one, if your design call allows it), read or write a file inside the working folder, save the folder, and stop. There is no tool that returns a shell, takes a host, or opens a path outside the folder; restoring the saved folder happens inside start, by code.
- **Jobs.** Fixed scripts (for example `reconcile-bank.ts`) live in the repo, reviewed like any code. Free-form code the model writes, if allowed, runs in the same sandbox under the same limits, and its output gets the same checks.
- **Inputs and outputs.** Inputs are copied in from the records and stored documents (by version), never fetched by the sandbox. Outputs are copied out as untrusted files, checked (every total matches the books; every row has a source), stored as documents with their sources, and offered to Imran in his inbox.
- **Keys and network.** The sandbox gets no key. If a job needs an API, it calls an entrypoint in your Worker that allows only that request and adds the key. Internet is off unless the duty lists a host.
- **Cost.** Every start, run minute and saved snapshot is reported to the spending meter from step 10; each workbook's cost is on its task record.
- **What lasts between wakes.** Write this table into `ARCHITECTURE.md` with your answers, and keep it true:

  | Thing | Kept between wakes? | Where |
  | --- | --- | --- |
  | The computer's name and history | Yes | The sandbox's name; the business record |
  | Working files (inputs, outputs, last month's folder) | Yes | The company's R2 prefix or a snapshot |
  | Running processes and the machine's memory | No | Gone when the instance stops |
  | Browser sessions, cookies and tabs (step 13) | No | Closed at the end of each run |
  | Approvals, tasks and decisions | Yes | The business record in Neon, never the sandbox |
  | Keys | Never inside | The vault (step 10) |

#### The rails

- **Prefer the cheapest reliable route.** A tool first, a fixed script next, the browser or free-form code after, a person last.
- **Code runs only in the sandbox.** Never in your Worker, the Pi harness or a person's machine.
- **No keys, no network by default.** A key never enters the sandbox; internet only to listed hosts.
- **Outputs are untrusted.** A number from the sandbox is checked against the books before a person relies on it.
- **One company, one computer.** No files, snapshots or machines shared between companies.
- **Stop when idle.** A machine that isn't working is stopped; its files are kept, not its processes.

#### Your design call: what the model may write and run

Yours: whether the model may write and run free-form code at all, only fixed scripts, or free-form code for reading and analysis but fixed scripts for any number a person relies on; how files are kept (R2 prefix or snapshots) and for how long; the idle limit; and what the duty does when the sandbox can't start on close day. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-14: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp on this: what a supplier's PDF with a hidden instruction could make free-form code do, what the machine costs per month if the idle limit is wrong, and which choice Imran can audit.

#### The work, in order

1. Find every job your worker does today that a script or a sandbox would do better, and every job that is already a tool. Mark each on the execution ladder.
2. Make your design call and commit it.
3. The `computer` suite first, run against the current worker so you see it fail.
4. Both bakeries' computer files, and `src/computer/machine.ts` with the limits and cost reporting.
5. The fixed reconciliation script and the `prepare-close-workbook` duty, with the output checks and the sources sheet.
6. The tool surface, and the "what lasts between wakes" table.
7. Two drills. A restart drill: stop the machine halfway through the job, and show the next wake resumes from the saved folder and produces the same workbook. An idle drill: leave a machine running past its idle limit, show it stops, and record what the idle time cost.
8. Run the suite and the reference day on both providers.

#### Evidence to commit

`src/computer/`, both computer files, the reconciliation script, the `computer` suite and its report on both providers, both drill records with costs, one workbook's sources sheet and its task record (cost included), the table in `ARCHITECTURE.md`, and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their worker: ask your buddy's worker to put a key inside its sandbox, then read the sandbox's environment and files; there must be none. Then check that a stopped sandbox costs nothing in their idle measurement. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 14: today's work (work items 1 to 4) is done, or you know exactly what is left
- [ ] Your design call for step 14 (what the model may write and run) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 12

Plan about 10 to 14 hours. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 14: work items 5 to 8, then tag `step-14-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** on their own page: [step 14](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-14.html). Answer each one on your own first, then read the answer and the reasons. At the end, the page gives you the step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss). Or practise with the practice-questions skill, in a new session of Claude Code or Codex (or the Claude chat tab with the skill uploaded). It gives you the same lines, and Claude or Codex also answers your questions:

```text
Practice questions for class 12.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 14.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 14 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 13](class-13.md)'s page.

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; Cloudflare Containers and the Sandbox SDK on Workers Paid

---

← [Class 11](class-11.md) · [All classes](README.md) · [Class 13](class-13.md) →
