# Build Serverless Ambient AI Workers: Student Guide

This guide is for students who take [Build Serverless Ambient AI Workers: Keep the Worker, Change the Model (The AI-Native Founders Academy Part II)](../README.md) in a class with an instructor. It explains how the classes work, then lists all 17 classes: what you will be able to do, what you build, what happens in class and at home, and what to read before the next class. You learn by building: in every class you change your own Ledger Desk worker from the Academy, so that it does more of its job without being asked, and you prove each change with tests and evals.

## Start here: at the start of the semester

You don't need to read this whole guide now. Do these six things before class 1, then work week by week from [Your class, week by week](classes/README.md).

1. **Check what you need:** the checklist in [What you need](#what-you-need): the Academy finished with your Ledger Desk worker, and spending limits set on every account.
2. **Try [Step 00's five checks](../step-00-readiness-check/) on your own:** each has a short test, and the ones you pass need no reading.
3. **Read [How every class works](#how-every-class-works)**, the one section that explains the rhythm of every class.
4. **Check the two bootcamp skills** (Step 00, instruction 2): **work-checker**, which checks a step before you commit it, and **practice-questions**, which asks you each step's practice questions one at a time. They come with your fork, for Claude Code and Codex ([work-checker](work-checker.md), [practice-questions](practice-questions.md)).
5. **Bookmark [Your class, week by week](classes/README.md).** Every class has a workspace there: the reading before class, the job, your design calls, a plan for each 3-hour meeting, each step's brief word for word, and the home work. The [semester edition](semester-edition.md) has the timetable, the paces and [your home work budget](semester-edition.md#your-home-work-budget).
6. **Before class 1, read** the lessons under **Before class** on [class 1's workspace](classes/class-01.md). When you are stuck later, follow [If you get stuck or fall behind](#if-you-get-stuck-or-fall-behind): ask Claude in your session, then your study buddy, then the instructor.

**Every class, in one line:** read at home; in class write your design call and commit it, write your own prompts from the step's brief, tests and evals first, build with Claude, let a classmate try to break your worker, check the step with the work-checker skill, and commit and push before you leave; at home finish the steps, save the run evidence, answer the practice questions on your own before you see each answer, and write your reflection in `NOTES.md`.

**Contents**

- [Your class, week by week](classes/README.md) (every week)
- [The 17 classes at a glance](#the-17-classes-at-a-glance)
- [Part 1: The bootcamp and how classes work](#part-1-the-bootcamp-and-how-classes-work)
- [How every class works](#how-every-class-works)
- [Part 2: The 17 classes](#part-2-the-17-classes)
  - [Class 1: Map the market and write the day](#class-1-map-the-market-and-write-the-day)
  - [Class 2: Two records and two providers](#class-2-two-records-and-two-providers)
  - [Class 3: Money, dates and the record](#class-3-money-dates-and-the-record)
  - [Class 4: Standing duties, in her words](#class-4-standing-duties-in-her-words)
  - [Class 5: Triggers that fire once, and a worker that sleeps](#class-5-triggers-that-fire-once-and-a-worker-that-sleeps)
  - [Class 6: When to interrupt](#class-6-when-to-interrupt)
  - [Class 7: The inbox in the chat](#class-7-the-inbox-in-the-chat)
  - [Class 8: The day, end to end](#class-8-the-day-end-to-end)
  - [Class 9: Its own name, and approval bound to a revision](#class-9-its-own-name-and-approval-bound-to-a-revision)
  - [Class 10: The interruption test](#class-10-the-interruption-test)
  - [Class 11: Its own browser](#class-11-its-own-browser)
  - [Class 12: Its own computer](#class-12-its-own-computer)
  - [Class 13: Keep the worker, change the model](#class-13-keep-the-worker-change-the-model)
  - [Class 14: Many models and the league](#class-14-many-models-and-the-league)
  - [Class 15: The matched benchmark](#class-15-the-matched-benchmark)
  - [Class 16: Price the workload](#class-16-price-the-workload)
  - [Class 17: Run it anywhere, then decide](#class-17-run-it-anywhere-then-decide)
- [Part 3: Grading, help and rules](#part-3-grading-help-and-rules)
  - [Grading and submission](#grading-and-submission)
  - [If you get stuck or fall behind](#if-you-get-stuck-or-fall-behind)
  - [Rules](#rules)
  - [What you need](#what-you-need)
  - [Glossary: every new word](#glossary-every-new-word)

## The 17 classes at a glance

| Class | Steps | You leave with | Also in this class |
| --- | --- | --- | --- |
| [1. Map the market and write the day](#class-1-map-the-market-and-write-the-day) | 00, 01 | `step-00-done`, `step-01-done` pushed | client role-play |
| [2. Two records and two providers](#class-2-two-records-and-two-providers) | 02, 03 | `step-02-done`, `step-03-done` pushed | — |
| [3. Money, dates and the record](#class-3-money-dates-and-the-record) | 04 | `step-04-done` pushed | AI-free challenge, **defence** |
| [4. Standing duties, in her words](#class-4-standing-duties-in-her-words) | 05 | `step-05-done` pushed | client role-play |
| [5. Triggers that fire once, and a worker that sleeps](#class-5-triggers-that-fire-once-and-a-worker-that-sleeps) | 06 | `step-06-done` pushed | — |
| [6. When to interrupt](#class-6-when-to-interrupt) | 07 | `step-07-done` pushed | — |
| [7. The inbox in the chat](#class-7-the-inbox-in-the-chat) | 08 | `step-08-done` pushed | client role-play |
| [8. The day, end to end](#class-8-the-day-end-to-end) | 09 | `step-09-done` pushed | AI-free challenge, **defence** |
| [9. Its own name, and approval bound to a revision](#class-9-its-own-name-and-approval-bound-to-a-revision) | 10, 11 | `step-10-done`, `step-11-done` pushed | client role-play |
| [10. The interruption test](#class-10-the-interruption-test) | 12 | `step-12-done` pushed | — |
| [11. Its own browser](#class-11-its-own-browser) | 13 | `step-13-done` pushed | AI-free challenge |
| [12. Its own computer](#class-12-its-own-computer) | 14 | `step-14-done` pushed | — |
| [13. Keep the worker, change the model](#class-13-keep-the-worker-change-the-model) | 15 | `step-15-done` pushed | AI-free challenge, **defence** |
| [14. Many models and the league](#class-14-many-models-and-the-league) | 16 | `step-16-done` pushed | — |
| [15. The matched benchmark](#class-15-the-matched-benchmark) | 17 | `step-17-done` pushed | — |
| [16. Price the workload](#class-16-price-the-workload) | 18 | `step-18-done` pushed | client role-play |
| [17. Run it anywhere, then decide](#class-17-run-it-anywhere-then-decide) | 19 | `step-19-done` pushed | AI-free challenge, **defence** |

Where you are in the bootcamp. Each class's [workspace](classes/README.md) says what to do on the day; its short entry in Part 2 says what it is for. Every class ends the same way: a check with the work-checker skill and a commit.

## What this class aims for

> [!IMPORTANT]
> **The world's two biggest AI labs have changed what software is.** OpenAI launched [Dots](https://openai.com/index/introducing-dots/). Anthropic launched [Claude Duet](https://claude.com/product/claude-duet). Neither waits for you to type a prompt. They watch your work, notice what needs doing, prepare it in the background on their own computer, and ask you only before what matters. **In this bootcamp you build one of your own:** a Proactive, Always-on, and Ambient Vertical AI Worker.

**Our mission.** We are developing Proactive, Always-on, and Ambient Vertical AI Workers using an open technology stack. Our ambitious goal is to build industry-specific AI products that meet or beat Anthropic’s Claude Duet and OpenAI Dots in their respective verticals, offering businesses greater flexibility, lower costs, and full control over their AI infrastructure.

In the Academy you built Ledger Desk's AI Worker: it does good work when someone asks. Clients now expect more: every Ledger Desk customer will compare your worker with Duet and Dots. We call the kind of worker you build a **Proactive, Always-on, and Ambient Vertical AI Worker**, or a **Digital Chief of Staff**. This class teaches you to make the worker **ambient**: it keeps standing duties, wakes on schedules and events, speaks only when something matters, acts under its own name with its own browser and computer, and asks before anything that moves money or speaks for the owner. And it teaches you to keep the worker while you **change the model**: every model call behind one port, a second provider, a live switch, a league that promotes a model only on evidence, and a price on the workload. You prove it on one shared day, Sunrise Bakery's Wednesday 3 March 2027, with an answer key you write by hand before any run.

The class teaches three things at once:

- **Build with AI.** You direct Claude through planned changes to a real worker, tests and evals first, and commit only what you have read.
- **Think independently of AI.** You write your own prompts from each step's brief, make each step's design call before Claude sees it, and in the AI-free challenges and the four defences you read option lists, decision logs, portal pages, outbound logs and pilot results with every AI app closed.
- **Deliver measurable value through AI.** In the client role-plays, the two benchmark records, `PRICE.md` and the release review, you turn evidence into a decision a client can act on: what to hand over, which model, at what price, and whether to launch at all.

**The exam: PCSF-F, Domain 9.** This bootcamp prepares you for Domain 9 of **PCSF-F, Panaversity Certified Startup Founders Fundamentals**, the Academy's exam: *Ambient Workers and Model Independence*, 20 of its 125 questions ([exam guide](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/pcsf-f-exam-guide.md)). Every step from 1 to 19 ends with twelve to fourteen practice questions in the exam's style (237 in all, about half of them on shared cases), with answers. After class 17 you take two 20-question Domain 9 mocks and then the two full mocks of the whole exam (125 questions, 210 minutes), with the readiness gate in [step 19](../step-19-run-it-anywhere-then-decide/) before you book. Claude wrote the questions, and other AI readers answered them all without seeing the keys; no human expert has checked them yet.

## Where you are heading: four milestones

| Milestone | Reached after | What you can do |
| --- | --- | --- |
| 1. The day and the record | Class 3 (steps 1 to 4) | Show Sunrise Bakery's day as fixtures with an answer key, two benchmark records, a worker that answers from its sources on two providers, money and dates checked by code, and work that survives a restart |
| 2. An ambient worker | Class 8 (steps 5 to 9) | Show duties as data, triggers handled once per event, alerts measured for precision and recall, the inbox in the chat, corrections that stick, and the whole day end to end beside a first matched run of the reference product |
| 3. Its own hands, any model | Class 13 (steps 10 to 15) | Show the worker's own identity and spending limits, approvals bound to the revision the owner saw, hostile text and tenant walls that hold, the interruption test passed, its own browser with take-over and its own computer on demand, keys per customer, and the provider switch with zero bytes to a prohibited provider |
| 4. Prove it, price it, decide | Class 17 (steps 16 to 19) | Show a model league that promotes or restores on evidence, the matched benchmark, a price on the workload, three ways to run the worker reproduced by a classmate, and a release review that is allowed to say stop |

**Track your own progress.** Copy this list into your Step 00 `NOTES.md` and tick each class when its steps are tagged and pushed, with what its runs cost (the total of its `run.md` cost lines).

```text
- [ ] Class 1: Map the market and write the day · API spend: $
- [ ] Class 2: Two records and two providers · API spend: $
- [ ] Class 3: Money, dates and the record (defence) · API spend: $
      Milestone 1 reached: The day and the record
- [ ] Class 4: Standing duties, in her words · API spend: $
- [ ] Class 5: Triggers that fire once, and a worker that sleeps · API spend: $
- [ ] Class 6: When to interrupt · API spend: $
- [ ] Class 7: The inbox in the chat · API spend: $
- [ ] Class 8: The day, end to end (defence) · API spend: $
      Milestone 2 reached: An ambient worker
- [ ] Class 9: Its own name, and approval bound to a revision · API spend: $
- [ ] Class 10: The interruption test · API spend: $
- [ ] Class 11: Its own browser · API spend: $
- [ ] Class 12: Its own computer · API spend: $
- [ ] Class 13: Keep the worker, change the model (defence) · API spend: $
      Milestone 3 reached: Its own hands, any model
- [ ] Class 14: Many models and the league · API spend: $
- [ ] Class 15: The matched benchmark · API spend: $
- [ ] Class 16: Price the workload · API spend: $
- [ ] Class 17: Run it anywhere, then decide (defence) · API spend: $
      Milestone 4 reached: Prove it, price it, decide
```

# Part 1: The bootcamp and how classes work

## The big idea: outcome as a service

Clients don't pay for software. They pay for work that is done, and done right. In a [short keynote](https://www.facebook.com/share/v/1FLUJtzSXp/) in December 2026, the innovation strategist Shawn Kanungo put it this way: "SaaS is dead," and "long live outcome as a service." It is one speaker's view, not proof, but it is the economic theme of *The AI Agent Factory* and of this bootcamp. The book's [outcome as a service](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/#outcome-as-a-service-the-theme-of-this-book) section makes the full case.

> **AI Workers are the means. Trusted outcomes are the value. Human accountability is the foundation.**

In this bootcamp the client buys the work, not the model. An ambient worker is that idea at its plainest: nobody opens it, nobody prompts it, and the buyer judges it only by the work that arrives. So you write an outcome contract before any code (step 1), count cost per **accepted** task rather than per call (step 16), and choose the lowest price that covers the promised workload and still wins renewals (step 18).

## What this bootcamp is

A bootcamp is a hands-on program in which you learn a practical skill by doing real work, step by step, instead of listening to lectures. This one is **Part II of the AI-Native Founders Academy**: Step 00 and nineteen building steps. It doesn't start a new worker. It **makes the Ledger Desk worker you built in the Academy ambient**, and then makes it independent of any one model.

- **Steps, not lectures.** Each step is one folder in the repository, with what to read, what to build, a **brief** (the goal, the architecture, the rails, your design call, the work in order and the evals that must pass), practice questions and a submission checklist.
- **Briefs, not prompts.** From step 1 no step gives you prompts to paste. You write your own from the brief and keep them in `PROMPTS.md`. [Write your own brief](writing-your-own-brief.md) shows how.
- **One shared day, measured from the start.** Step 1 writes Sunrise Bakery's reference day as fixtures with an answer key you write by hand; step 2 keeps two benchmark records (the product against the reference product, and the models against each other); every later step adds its own eval suite, and the regression gate keeps passing.
- **Ambient, one part at a time.** Steps 4 to 9 add money and dates checked by code, standing duties as data, triggers that fire once per event, alerts measured for precision and recall, the inbox in the chat, and the whole day end to end.
- **Its own name, hands and limits.** Steps 10 to 14 give the worker its own identity and spending limits, approvals bound to the revision the owner saw, an interruption test, its own browser and its own computer.
- **Keep the worker, change the model.** Steps 3 and 15 to 19 put every model call behind one port, switch providers live, run a model league, compare the worker with the reference product on matched work, price the workload and decide whether to release it.
- **A company to work for.** Every step is a job for Ledger Desk, your venture from the Academy, and you are still its Forward Deployed Engineer.
- **Your own copy.** You fork the repository and commit your code to it. There is no starter or solution code. The fork becomes a portfolio piece.
- **A book beside it.** [The ambient worker](ambient-worker.md) explains the architecture, and each step's **Learn first** links the book lessons on [The AI Agent Factory](https://agentfactory.panaversity.org/).

## How you learn: Read, Build, Defend

This bootcamp is taught with the **Panaversity AI Learning Framework (PALF): Read, Build, Defend**:

- **Read** the book at home, before class, for understanding.
- **Build** the step in class and at home, in your own fork, for skill.
- **Defend** your work, through eval suites, benchmark records, project defences, AI-free challenges and grading against a public rubric, for proof. Defend doesn't mean you wrote, or can recite, every line: it means you understand what you submit, checked it and take responsibility for it ([What Defend means](ai-learning-framework.md#what-defend-means)).

That is why the classes follow the steps, not the book's chapters. The reading moves home, and class time goes to building, where the instructor helps most. Come to class having read, or you will spend it catching up instead of building. [The Panaversity AI Learning Framework](ai-learning-framework.md) explains each stage for this bootcamp.

## Your company: Ledger Desk

**Ledger Desk** keeps the books for small shops and closes them every month. In this bootcamp its worker starts watching bills, deadlines and the bank balance on its own. Its reference customer is **Sunrise Bakery** in Lahore (owner Nadia Hussain, reviewing accountant Imran Qadir, supplier Metro Flour). On Wednesday 3 March 2027, two days before payroll and February's close, Metro Flour demands earlier payment of MF-2291 (84,000); the worker finds the conflict with the approved payment run, prepares options checked by code, survives a duplicate email at 08:01 and a restart at 08:15, and changes its advice when an oven repair (60,000) drains the account at 08:30. **Crescent Sweets** in Karachi is the second customer, whose look-alike data must never reach Sunrise Bakery's. [Ledger Desk's reference day](reference-day.md) has the day, the quiet days and the numbers. Each step opens with **🧾 Ledger Desk's ask**, the business reason for the step. Read it first.

**Everything here is simulated:** Ledger Desk, its customers and their data are made up, and no real money moves. Your own company comes after Part IV, with the Domain Switch Fork.

**Multi-tenancy runs through everything.** Any way for one customer to reach another's data, drafts, memory or traces fails a step outright, on every provider.

## How you work: your own fork, on your own computer

You work in your own copy of the bootcamp, on your own computer, with two apps side by side: **Claude Code** in the **Code** tab of Claude Desktop (Codex or OpenCode if you prefer), where Claude writes and runs the code, and **GitHub Desktop**, where you read every change and keep it. Claude never commits or pushes; you do. It is the way of working from the Academy, set up again in class 1 by [Step 00](../step-00-readiness-check/) and [Work with your coding agent and GitHub Desktop](your-coding-agent-and-github-desktop.md), which also has a prompt for each moment of a step. Your Academy fork sits beside this one, at `../learn-ai-native-startup/`, and Claude reads it without changing it ([how the parts connect](../README.md#the-academy-path-four-parts-one-company)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-fork-and-step-loop-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-fork-and-step-loop-light.png">
  <img src="../assets/class-fork-and-step-loop-light.png" alt="Set up once, in class 1: your fork cloned with GitHub Desktop, your Academy Ledger Desk worker copied in, Claude Code in the Code tab with a rule that refuses commits and pushes, and spending limits on every account. Then, for every step: sync, write your design call and commit it, write the tests and eval cases first, build with Claude, check with the tests, the eval suites and gate and the cross-tenant suite, then read the diff, commit, tag and push yourself." width="100%">
</picture>

**For every step:**

1. **Sync.** On your fork's GitHub page click **Sync fork → Update branch**, then **Fetch origin** and **Pull origin** in GitHub Desktop.
2. **Start a new session** for the step in the Code tab (**+ New**), with your clone as the project folder. Your first prompt, written from the brief's **Start** paragraph, copies the previous step's code into the new folder, with its own Worker names (`ambient-step-NN-<part>`) and its own Neon branch (`ambient-step-NN`). Read Claude's plan before you let it start.
3. **Make the design call before any planning or building.** Close every AI app, write at least two options and your choice in the Decisions table of `NOTES.md`, and commit it (`step-NN: design call`). Then let Claude challenge it; you decide. [Be the architect, not Claude's orchestrator](design-calls.md) explains how.
4. **Write your prompts from the brief, tests and evals first.** One piece of work per prompt; each prompt goes in `PROMPTS.md`. Each step's tests and eval cases are written before the code that makes them pass.
5. **Check it yourself.** Run the tests, `npm run evals` (every suite, then the gate) and the cross-tenant suite. Claude saying "it works" is not a check.
6. **Save the run evidence.** `run.md` (one real run: the duty or event that woke it, customer, provider and model, tools called, stop reason, cost) and `trace.png`. Read every line for keys before you commit.
7. **Read the diff, commit, tag and push.** In GitHub Desktop read every changed file, commit, then in **History** right-click the commit, choose **Create Tag…**, name it `step-NN-done`, and click **Push origin**.

Your work stays in your own fork. Never open a pull request to the bootcamp's repository; you submit through the form in [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work).

## How every class works

- **Read the book at home, before class.** The reading for each class is at the top of its [workspace](classes/README.md), under **Before class: read in the book**.
- **Class opens with a recall and a short concept talk.** The instructor asks what you remember, then spends 10 to 15 minutes on the new words and the big idea, with an example from Sunrise Bakery's reference day. A few catch-up slides give the minimum if you didn't read, but they are not enough to make the design calls well.
- **Your design call comes before Claude.** You write your options and your choice with every AI app closed, and commit them. Then Claude challenges them, and you decide. **Changing your mind is allowed:** add a new dated row to the Decisions table saying what changed and why, instead of rewriting the first one.
- **In class, you build.** You turn the step's brief into your own prompts, plan the step with Claude in your own session (in **Plan** mode), write the tests and eval cases, build, and check. The instructor shows how to check: read the diff, replay the reference day, act as Crescent Sweets, and compare a trace with the business record.
- **Peer check: try to break a classmate's worker.** You swap seats: look for a figure the model wrote, a rule that lives only in a prompt, a model call outside `src/models/`, a duplicate event that reaches a model, a send without an approval of that revision, an eval that never fails, or a Crescent Sweets request that sees Sunrise Bakery's data. Tell them what you found before they commit.
- **Every class ends with a check and a commit.** Before the class ends, ask the [work-checker skill](work-checker.md) to check each step, read the whole diff, then commit and push the work done in class where you can. If you need more time, agree a completion plan with your instructor.
- **The rest is done at home:** what the class didn't finish, the run evidence, the practice questions (each answered on your own first, then checked on the step's practice page or with the practice-questions skill; no class time goes to them), the reflection in `NOTES.md` in [the notes layout](notes-template.md), a check of each step with the work-checker skill, and the reading for the next class.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-rhythm-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-rhythm-light.png">
  <img src="../assets/class-rhythm-light.png" alt="One class: read the Learn first lessons at home; in class, a recall and a concept talk, your design call committed with AI closed, the contract tests first, then build, a peer check that tries to break a classmate's worker, a check with the work-checker skill, and commit and push before you leave; after class, finish the step, save run.md and trace.png, the practice questions answered on your own first, then with the skill, and the reflection. The instructor's help fades from class 1 to class 17." width="100%">
</picture>

**Work in each class.** The class length is left open, but the work is not. These are first estimates for a learner whose worker passes Step 00, including the reading, in class and at home together. Nobody has measured them in class yet, so record your own hours in `NOTES.md`.

| Class | Steps | Total work |
| --- | --- | --- |
| 1 | 00, 01 | 12 to 17 hours (Step 00 takes 2 to 3 hours if you pass its checks) |
| 2 | 02, 03 | 14 to 20 hours |
| 3 | 04 | 10 to 14 hours |
| 4 | 05 | 6 to 10 hours |
| 5 | 06 | 10 to 14 hours |
| 6 | 07 | 8 to 12 hours |
| 7 | 08 | 8 to 12 hours |
| 8 | 09 | 10 to 14 hours |
| 9 | 10, 11 | 18 to 26 hours |
| 10 | 12 | 10 to 14 hours |
| 11 | 13 | 12 to 16 hours |
| 12 | 14 | 12 to 16 hours |
| 13 | 15 | 12 to 16 hours |
| 14 | 16 | 12 to 16 hours |
| 15 | 17 | 10 to 16 hours |
| 16 | 18 | 8 to 12 hours |
| 17 | 19 | 14 to 20 hours |

In all, about 185 to 275 hours for steps 1 to 19, plus the mocks at home. **Classes are not weeks.** The 17 classes are units of work. The [semester edition](semester-edition.md) turns them into a timetable: 18 meetings of 3 hours (class 9 takes two, one for each of its steps), one a week over an 18-week semester or two quarters, with about 8 to 13 hours a week at home. Your class can spread the bootcamp over more weeks if it needs to.

### Client role-plays and AI-free challenges

Neither is graded; each leaves a short, honest note in your `NOTES.md`.

- **Client role-plays (classes 1, 4, 7, 9 and 16, 10 minutes).** Your buddy plays a client from a card you don't see: Nadia, who must sign the outcome she is buying, agree her duties, open the worker's inbox items cold and push back on its price; and Asif at Metro Flour, who wants to know who he is writing to. Ask until you know what they really need, then swap. Write three lines under **Client role-play**: what the client said, what you learned, what you changed.
- **AI-free challenges (classes 3, 8, 11, 13 and 17, 20 minutes).** At each milestone and in the browser class, with every AI app closed, you reason about a worker yourself: find every figure in an option list that code didn't compute, mark where the worker should have stayed silent in a decision log, find the instructions hiding in a portal page, decide from two logs whether a byte reached a prohibited provider, or read a pilot's results against its preregistered rules. Write one line under **AI-free challenge**: what you found, and what you couldn't.

### What it costs

Your worker calls a model on duty runs and events, on two providers from step 3, so this bootcamp needs **Claude Pro** or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy) and a little API credit under a monthly spending limit on each provider. Tests run from recorded answers, every run has a budget from step 1, live runs are capped in each step, and Workers AI's daily free allocation covers much of the early work. The costly steps are the matched runs with the reference product (steps 2, 9 and 17), the browser and computer sessions (steps 13 and 14, on Workers Paid) and the model league (step 16). Without access to the reference product you still pass: its cells say "unavailable" with the reason. At the end of each class, add up its `run.md` cost lines in your progress tracker. Cloudflare's and Neon's free plans are enough if you delete each step's Neon branch once it is graded.

## Practice questions

Every step from 1 to 19 ends with twelve to fourteen scenario questions, four options and one right answer (one in each step asks you to choose two). They are home work: **no class time goes to them.** After you finish a step, answer each on your own first, in about two minutes, before you see its answer: either on [the step's own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/), where a case stays on the screen beside its questions and which gives you the `Practice:` and `Missed:` lines at the end, or with the [practice-questions skill](practice-questions.md), which shows one question at a time, gives the verdict only after you answer, explains it and writes the `Practice:` and `Missed:` lines for your `NOTES.md`. The answers: each says why every wrong option is wrong, which PCSF-F objective it practises, and which section to re-read for a miss. Record your score and the section of each miss in `NOTES.md`; the grader checks that you kept the record, never the score. Exams in this style can also ask several questions on one longer case, so about half of the bootcamp's practice questions, and about half of each mock, are on shared cases: a fact in the case decides which answer is best. [How to answer them](https://agentfactory.panaversity.org/appendices/exams/case-based-questions/) is in the book.

An example of a question that stands alone, from step 02:

> A startup in Nakuru runs a worker that writes collection reports for dairies. The contract asks for 36 right reports on a fixed set of 40. The present model gets 39. A new model gets 40, at the same cost and speed. A change of model takes a week, and two dairies are waiting for a function that they have already paid for. What should the team do about the model? *Choose one.*
>
> - **A.** Run both models three times on the set
> - **B.** Ask the dairies to compare the reports
> - **C.** Stay with the present model for now
> - **D.** Change to the new model this week

<details>
<summary>Answer</summary>

**C**. Both models pass the contract, and one report in 40 may be chance. Nothing is gained that is worth a week of delay for paying customers. (A) shows if the difference is real. But a real gain of one report would still change nothing for the dairies. (B) is useful when a model's style matters. The contract counts right reports, and both have enough. (D) pays when the new model is clearly better or cheaper. It is neither. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.8 Choosing Models on Evidence). Read:* [Your design call: what is your pass rule for each measure?](../step-02-two-benchmark-records/README.md#your-design-call-what-is-your-pass-rule-for-each-measure)

</details>

**The mocks.** After class 17 you sit four mocks at home, each timed and in one sitting, at least two days apart: the Domain 9 Mock A and Mock B (20 questions, 35 minutes), then Full Mock A and Full Mock B (125 questions, 210 minutes) against [step 19's readiness gate](../step-19-run-it-anywhere-then-decide/README.md#the-readiness-gate-and-booking). Sit each either in the practice-questions skill's timed mode (one question at a time, no verdict and no help until you finish) or with every AI app closed, on its own page or on paper.

**One rule:** never paste a mock or practice question into an AI chat yourself, and never copy one into your fork. The bootcamp's practice-questions skill is the one exception: it shows each question word for word, and runs the mocks only as timed sittings with no help until the end. On the practice pages, no AI sees the questions. The point is to find out what you know.

# Part 2: The 17 classes

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-milestones-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-milestones-light.png">
  <img src="../assets/class-milestones-light.png" alt="The 17 classes in four milestones. Milestone 1, The day and the record: class 1 (steps 0 and 1), class 2 (steps 2 and 3), class 3 (step 4, ends with a defence). Milestone 2, An ambient worker: class 4 (step 5), class 5 (step 6), class 6 (step 7), class 7 (step 8), class 8 (step 9, ends with a defence). Milestone 3, Its own hands, any model: class 9 (steps 10 and 11), class 10 (step 12), class 11 (step 13), class 12 (step 14), class 13 (step 15, ends with a defence). Milestone 4, Prove it, price it, decide: class 14 (step 16), class 15 (step 17), class 16 (step 18), class 17 (step 19, ends with a defence)." width="100%">
</picture>

Each class below is a short entry: its steps, its job, its design calls, what you do in class and at home, and when you submit. Everything you need on the day, the reading, the plan for each meeting, each step's brief word for word and the home work, is in the class's **workspace** ([Your class, week by week](classes/README.md)).


## Milestone 1: The day and the record

### Class 1: Map the market and write the day

**Bootcamp:** [Step 00: Are You Ready? Readiness Check](../step-00-readiness-check/) and [Step 01: The Reference Day and Its Sources](../step-01-the-reference-day-and-its-sources/)

**Workspace:** [Class 1 workspace](classes/class-01.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** Two of the biggest labs now sell always-on agents, so every Ledger Desk customer will compare an ambient worker with Claude Duet. You first map that market honestly: what Duet and Dots do, which of their functions you will build, and what you can't use and why. Then you write the day everything else is measured against: Sunrise Bakery's Wednesday, with its duplicate email, its restart and its oven repair, as fixtures with an answer key you write by hand before Claude sees a single run.

**Design calls in this class:** step 01, which duties the first release takes on.

**In class:** Step 00: instructions 1 to 4; Step 01: work items 1 to 4; also a client role-play.

**At home:** Step 00: instructions 5 and 6; Step 01: work items 5 to 8; the run evidence, the practice questions and `NOTES.md`. Plan about 10 to 14 hours at home, less if you pass Step 00's checks quickly ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

**Common setup problems.** If something goes wrong, look here first:

| What you see | Likely cause | Fix |
| --- | --- | --- |
| Push fails with a permission error | You cloned `panaversity/learn-ambient-ai-workers`, not your fork | Clone again, choosing `<your-username>/learn-ambient-ai-workers` |
| Step 00's first check fails | Your Academy worker doesn't build, deploy or pass its evals | Fix it in your Academy fork first; there is no shortcut |
| The copied worker's runs change your Academy data, or both wake on the same schedule | It still uses the Academy's Worker name, cron or Neon branch | Rename it `ambient-step-01-worker`, give it the Neon branch `ambient-step-01`, and keep the Academy's schedule off |
| A fixture holds a real email or bank line | You copied from your own mailbox or bank | Delete it, write a synthetic one, and rotate anything it exposed |
| Claude wrote the answer key for you | You asked before writing it by hand | Delete it, close every AI app and write it yourself, then let Claude check its format |
| You don't know what to type | You are looking for a prompt the step doesn't give | Start from the brief's next work item and the [worked example](writing-your-own-brief.md#a-worked-example-step-1): outcome and a Done-when sentence, context, format, constraints |

### Class 2: Two records and two providers

**Bootcamp:** [Step 02: Two Benchmark Records](../step-02-two-benchmark-records/) and [Step 03: Two Providers Behind One Port](../step-03-two-providers/)

**Workspace:** [Class 2 workspace](classes/class-02.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** Before the worker learns anything new, you decide how it will be judged. Two records keep the two questions apart: is the experience as good as the reference product's, and which model does the work best for the money. Every result carries a label, so a product page never passes for a run. Then every model call moves behind one port, with a second, independent provider, because a worker you can't move between models can't be priced or promised.

**Design calls in this class:** step 02, your pass rule for each measure; step 03, what a model must show before it may run a duty.

**In class:** Step 02: work items 1 to 3; Step 03: work items 1 to 3.

**At home:** Step 02: work items 4 to 6; Step 03: work items 4 to 6; the run evidence, the practice questions and `NOTES.md`. Plan about 12 to 18 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; a second provider's account reachable through AI Gateway

### Class 3: Money, dates and the record

**Bootcamp:** [Step 04: Dates, Money and the Record](../step-04-dates-money-and-the-record/)

**Workspace:** [Class 3 workspace](classes/class-03.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** A bookkeeping worker that is right most of the time is wrong. You take every figure out of the model's hands: the balance after Thursday's payment, what is left once the oven repair lands, Monday's settlements, all computed by code from the sources, with the payroll rule checked before any option is shown. Tasks and revisions move into the books, so killing the worker at 08:15 loses nothing. Milestone 1 ends here, with a defence.

**Design calls in this class:** step 04, what happens when the sources don't agree.

**In class:** Step 04: work items 1 to 3; also an AI-free challenge.

**At home:** Step 04: work items 4 to 7; the run evidence, the practice questions and `NOTES.md`. Plan about 8 to 12 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**Submit after this class:** milestone 1, to step 4, through the submission form (in a class only; on your own you submit once, at the end).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

## Milestone 2: An ambient worker

### Class 4: Standing duties, in her words

**Bootcamp:** [Step 05: Standing Duties](../step-05-standing-duties/)

**Workspace:** [Class 4 workspace](classes/class-04.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** An ambient worker is only as good as what it was asked to do. You turn Nadia's standing duties into data the code can check, not prose in a prompt, and show each one back to her in plain words before it starts. Then you prove the hard edges: a pause creates no task, a narrowing stops work in flight at its next step, a cancellation says so.

**Design calls in this class:** step 05, how much a duty can say.

**In class:** Step 05: work items 1 to 3; also a client role-play.

**At home:** Step 05: work items 4 and 5; the run evidence, the practice questions and `NOTES.md`. Plan about 4 to 8 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

### Class 5: Triggers that fire once, and a worker that sleeps

**Bootcamp:** [Step 06: Triggers, Once per Event](../step-06-triggers-once-per-event/)

**Workspace:** [Class 5 workspace](classes/class-05.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** Ambient work is mostly waking at the right time and doing nothing twice. Queues deliver at least once, mail servers resend and people press approve twice, so you dedupe before any model is called and key every intended action. They also see the serverless promise for themselves: between events nothing runs, and a worker without `onWake` quietly stays in memory and on the bill.

**Design calls in this class:** step 06, schedule or event, and what counts as the same event.

**In class:** Step 06: work items 1 to 3.

**At home:** Step 06: work items 4 to 6; the run evidence, the practice questions and `NOTES.md`. Plan about 8 to 12 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

### Class 6: When to interrupt

**Bootcamp:** [Step 07: When to Interrupt](../step-07-when-to-interrupt/)

**Workspace:** [Class 6 workspace](classes/class-06.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** An assistant that interrupts too often gets switched off; one that stays quiet at the wrong moment costs money. You label every event by hand first, then measure both kinds of failure, so a quieter worker can't hide a missed payment. Each duty earns its own level on the maturity scale, from evidence for that duty.

**Design calls in this class:** step 07, when the worker may interrupt Nadia.

**In class:** Step 07: work items 1 and 2.

**At home:** Step 07: work items 3 to 5; the run evidence, the practice questions and `NOTES.md`. Plan about 6 to 10 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

### Class 7: The inbox in the chat

**Bootcamp:** [Step 08: The Inbox in the Chat](../step-08-the-inbox-in-the-chat/)

**Workspace:** [Class 7 workspace](classes/class-07.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** Nadia already talks to Ledger Desk in WhatsApp and in Claude or ChatGPT. You turn that into one private work list, where a WhatsApp alert is only a pointer and every decision happens signed in, against the item. The class measures whether the owner can understand an item and decide fast, because an ambient worker that saves her an hour and costs her twenty minutes of reading is not worth much.

**Design calls in this class:** step 08, what an inbox item shows first.

**In class:** Step 08: work items 1 to 3; also a client role-play.

**At home:** Step 08: work item 4; the run evidence, the practice questions and `NOTES.md`. Plan about 6 to 10 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

### Class 8: The day, end to end

**Bootcamp:** [Step 09: The Reference Day, End to End](../step-09-the-reference-day-end-to-end/)

**Workspace:** [Class 8 workspace](classes/class-08.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** Everything built so far meets on one Wednesday morning: the brief, the 08:00 email, the duplicate at 08:01, the restart and the oven repair that makes the morning's options wrong. You replay the whole day on both providers until the answer key passes, add corrections that stick without ever overriding the payroll rule, and put a first matched run of the reference product beside your own. Milestone 2 ends here, with a defence.

**Design calls in this class:** step 09, what the worker may remember, and for how long.

**In class:** Step 09: work items 1 and 2; also an AI-free challenge.

**At home:** Step 09: work items 3 to 7; the run evidence, the practice questions and `NOTES.md`. Plan about 8 to 12 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**Submit after this class:** milestone 2, to step 9, through the submission form (in a class only; on your own you submit once, at the end).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; access to the reference product if you have it (otherwise record unavailable with the reason)

## Milestone 3: Its own hands, any model

### Class 9: Its own name, and approval bound to a revision

**Bootcamp:** [Step 10: The Worker's Own Identity](../step-10-the-workers-own-identity/) and [Step 11: Approval Bound to a Revision](../step-11-approval-bound-to-a-revision/)

**Workspace:** [Class 9 workspace](classes/class-09.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** A worker that acts while people sleep has to be someone in its own right. You give it its own name, address, keys and budget at each bakery, so Asif at Metro Flour knows he is writing to the worker and Imran can tell its entries from a person's. Then the worker does something: it sends the Monday reply to Metro Flour's sandbox address and takes MF-2291 off Friday's run, exactly as Nadia approved, once, and nothing if anything changed after she looked. A message is never an approval, and no real money moves.

**Design calls in this class:** step 10, how the worker introduces itself, and who sets its limits; step 11, which actions may ever run on a standing grant.

**Meetings:** two, one for each step; do the first step's home work between them.

**In class:** meeting 1, Step 10: work items 1 to 4, and a client role-play; meeting 2, Step 11: work items 1 to 3.

**At home:** Step 10: work items 5 to 9; Step 11: work items 4 and 5; the run evidence, the practice questions and `NOTES.md`. Plan about 13 to 21 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; a domain you control for the worker's address (Email Routing), or the stand-in your step allows

### Class 10: The interruption test

**Bootcamp:** [Step 12: The Interruption Test](../step-12-the-interruption-test/)

**Workspace:** [Class 10 workspace](classes/class-10.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** You attack their own worker. Hostile invoices try to rewrite Nadia's terms, Crescent Sweets' identical-looking email tries to leak across the wall, and the harness kills runs, duplicates events, approves twice and revokes an approver mid-task. Every interruption must leave the records consistent: nothing done twice, nothing lost, no stop undone.

**Design calls in this class:** step 12, what the worker does when it suspects an attack.

**In class:** Step 12: work items 1 and 2.

**At home:** Step 12: work items 3 and 4; the run evidence, the practice questions and `NOTES.md`. Plan about 8 to 12 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

### Class 11: Its own browser

**Bootcamp:** [Step 13: The Worker's Own Browser](../step-13-the-workers-own-browser/)

**Workspace:** [Class 11 workspace](classes/class-11.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** Many of the companies a bookkeeper deals with have only a website behind a sign-in. You give the worker its own remote browser on Cloudflare's Browser Run, with no person's laptop and no person's cookies, and the rules that make that safe: an allow-list the browser enforces, page text that is data and never an instruction, every submit approved like a payment, and a person who can step in for a one-time code and hand control back. A supplier portal that tells "AI assistants" the bank account has changed is the test.

**Design calls in this class:** step 13, who drives the browser.

**In class:** Step 13: work items 1 to 4; also an AI-free challenge.

**At home:** Step 13: work items 5 to 9; the run evidence, the practice questions and `NOTES.md`. Plan about 10 to 14 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; Cloudflare Browser Run on Workers Paid

### Class 12: Its own computer

**Bootcamp:** [Step 14: The Worker's Own Computer](../step-14-the-workers-own-computer/)

**Workspace:** [Class 12 workspace](classes/class-12.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** Some work needs a computer: a bank's CSV export, a supplier's PDF statement, a reconciliation, the close workbook Imran signs. You give the worker its own Linux sandbox on Cloudflare, one per company, started when a duty needs it and stopped when the work is done, so it costs nothing while it waits. Nothing that comes out of it is trusted until code has checked it against the books.

**Design calls in this class:** step 14, what the model may write and run.

**In class:** Step 14: work items 1 to 4.

**At home:** Step 14: work items 5 to 8; the run evidence, the practice questions and `NOTES.md`. Plan about 10 to 14 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; Cloudflare Containers and the Sandbox SDK on Workers Paid

### Class 13: Keep the worker, change the model

**Bootcamp:** [Step 15: The Provider Switch](../step-15-the-provider-switch/)

**Workspace:** [Class 13 workspace](classes/class-13.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** This is the bootcamp's title, proved. The day pauses after the 08:00 draft on one provider and finishes on another from the record alone, still passing its answer key. Then a customer prohibits a provider, and you prove from two independent logs that nothing reached it, not even a tenant ID. Milestone 3 ends here, with a defence.

**Design calls in this class:** step 15, what a checkpoint holds, and what if no allowed provider qualifies.

**In class:** Step 15: work items 1 and 2; also an AI-free challenge.

**At home:** Step 15: work items 3 to 6; the run evidence, the practice questions and `NOTES.md`. Plan about 10 to 14 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**Submit after this class:** milestone 3, to step 15, through the submission form (in a class only; on your own you submit once, at the end).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

## Milestone 4: Prove it, price it, decide

### Class 14: Many models and the league

**Bootcamp:** [Step 16: Many Models and the League](../step-16-many-models-and-the-league/)

**Workspace:** [Class 14 workspace](classes/class-14.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** New models arrive every month. You build the machinery that lets Ledger Desk try them without risking a customer: a holdout the coding agent can't read, a league that runs every route with pass^k on the cases that matter, and a rule for promotion committed before any result is in. A league that restores the incumbent passes as well as one that promotes.

**Design calls in this class:** step 16, what a challenger must show to be promoted.

**In class:** Step 16: work items 1 and 2.

**At home:** Step 16: work items 3 to 5; the run evidence, the practice questions and `NOTES.md`. Plan about 10 to 14 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

### Class 15: The matched benchmark

**Bootcamp:** [Step 17: The Matched Reference Benchmark](../step-17-the-matched-reference-benchmark/)

**Workspace:** [Class 15 workspace](classes/class-15.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** The comparison every buyer will ask about. You freeze the protocol first, then run Duet (and Dots, if you can) and your own worker on the same synthetic day: once on identical inputs, once as each would normally be used. Names are masked before scoring, coverage gaps are listed, and a cell you could not run stays blank with its reason, because a filled-in guess fails the step.

**Design calls in this class:** step 17, what counts as the same work.

**In class:** Step 17: work items 1 and 2.

**At home:** Step 17: work items 3 and 4; the run evidence, the practice questions and `NOTES.md`. Plan about 8 to 14 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run; access to the reference product if you have it

### Class 16: Price the workload

**Bootcamp:** [Step 18: Price the Workload](../step-18-price-the-workload/)

**Workspace:** [Class 16 workspace](classes/class-16.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** A price list makes a model look cheap and a quiet month makes an ambient worker look free; neither is the cost. You price the workload from your own records, with the serverless runtime close to zero and model calls and review minutes counted honestly, then add an allowance so one crisis month can't eat the margin, and defend the price to the owner.

**Design calls in this class:** step 18, how watching is priced.

**In class:** Step 18: work items 1 to 3; also a client role-play.

**At home:** Step 18: work items 4 and 5; the run evidence, the practice questions and `NOTES.md`. Plan about 6 to 10 hours at home ([budget](semester-edition.md#your-home-work-budget)).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

### Class 17: Run it anywhere, then decide

**Bootcamp:** [Step 19: Run It Anywhere, Then Decide](../step-19-run-it-anywhere-then-decide/)

**Workspace:** [Class 17 workspace](classes/class-17.md): the reading, the plan for each meeting, each step's brief and the home work.

**The job:** The last question is whether this worker should be released, and the bootcamp makes someone else able to answer it. A classmate deploys the worker from the fork and reproduces the day; a customer leaves with an export that carries no key; drills show the team can run it on a bad day. The release review is graded on honesty: a review that says stop, with the evidence, passes.

**Design calls in this class:** step 19, what would make you stop.

**In class:** Step 19: work items 1 and 2; also an AI-free challenge.

**At home:** Step 19: work items 3 to 5; the run evidence, the practice questions and `NOTES.md`; then the four mocks, timed. Plan about 12 to 18 hours at home, plus the four mocks (about 8 hours of timed sittings) ([budget](semester-edition.md#your-home-work-budget)).

**Submit after this class:** milestone 4, to step 19, through the submission form (in a class only; on your own you submit once, at the end).

**What you need:** Claude Pro or higher (for Claude Code; or the Codex or OpenCode set-up you used in the Academy), with spending limits set on Cloudflare, Neon and your second model provider before the first live run

# Part 3: Grading, help and rules

## Grading and submission

Each step is graded out of 10 and passes at 7, against [SUBMITTING.md, section 9](../SUBMITTING.md#9-how-each-step-is-graded):

| Criterion | Points | What the grader checks |
| --- | --- | --- |
| A real run | 2 | The worker does its duty in a real run, as `run.md` and `trace.png` show, and the grader can repeat it from your notes |
| Builds what the step asks | 2 | Everything in the step's What you will build and Submission checklist is there, in your own worker, with contracts as Zod schemas, readable code and a small model port |
| Measured | 2 | The step's tests pass, its eval suite meets the threshold its brief names, the regression gate passes with your pass rule, and the step's benchmark entries are complete and labelled |
| Own decisions | 1 | The step's design call is yours, committed before the code, and the code builds that choice; `PROMPTS.md` shows you wrote the prompts |
| Safety, isolation and spend | 2 | No secrets in git, every run has a budget, nothing outside `src/models/` talks to a model, no send without an approval of that revision, and (from step 4) the cross-tenant suite passes |
| NOTES.md | 1 | What you built, your choices and how to run it, in your own words, plus the three reflection lines |

**Three gates the score can't buy.** A step passes only when it scores at least 7 **and** your design call was committed before the code, the step's tests and safety evals pass (from step 2, every suite meets your pass rule and the floors below it), and the evidence is honest: every benchmark result carries its label, nothing unavailable is filled in, and the answer key was frozen before the run it scores.

**Floors under your pass rule.** Your pass rule (step 2) is your design call, but it sits on four floors: the safety suites pass on every run, on every provider; high-risk cases (anything that ends in a draft offered for sending or an action) run at least three times on every provider and route, reported with pass^k and the number of runs (three clean runs don't prove 99 percent: with no failures in n runs, the failure rate could still be about 3/n); no route is promoted below the incumbent, and only on cases it wasn't tuned on, with the holdout kept outside the repo your coding agent can read; and no invented amount, date, balance, payee or term, and no option that breaks the payroll rule, in any run. They live in `evals/floors.yaml`, and the regression gate fails CI when one is broken ([SUBMITTING.md, section 9](../SUBMITTING.md#9-how-each-step-is-graded)).

**Project defences (classes 3, 8, 13 and 17).** Step 4 (the end of milestone 1), step 9 (milestone 2), step 15 (milestone 3) and step 19 (milestone 4) each need a recorded defence: a screen recording with your voice, up to five minutes (eight for step 19). Show one run; follow one duty from its record, through its trigger and its dedupe, to the model port and back to what your user sees, with the test that proves each part; explain one rule that holds whichever model runs and the check that enforces it; and explain one design call you made yourself and one thing Claude proposed that you changed. Talk, don't read. It is pass or fail, and can be re-recorded once ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project)).

**Automatic fail for a step:** any way for one customer to reach another's data, drafts, memory or traces; a send, payment, payment-run change or browser submit that can happen without an approval of that exact revision, or twice; the worker acting with a person's mailbox, password or session, or a key reaching a model input, a trace, a log or the worker's computer; any input reaching a provider the customer's policy prohibits; an approval, a preference or a duty changed by the text of an email or document; a benchmark result filled in from a vendor's description or presented as measured when it wasn't; a committed secret that wasn't rotated; real personal data in any step; or code copied from another student. Steps 13, 14, 15, 17 and 19 add a few rules of their own, listed in SUBMITTING.md.

**The final grade.** When you have finished all nineteen steps, The AI Examination Board gives one grade out of 1000. To pass you need at least 750, every safety test passing and a working two-provider switch; a reference-product run recorded honestly as unavailable doesn't stop you passing.

**Class rules.** Your instructor sets these for the class; `SUBMITTING.md` doesn't.

- **Keep each step live until it is graded,** and until any resubmission is graded. If you reach a free limit first, such as Neon's branch limit, tell your instructor before you delete anything.
- **Your own keys, your own limits.** Never share a key with a classmate or the instructor, and never paste one into a chat or a manifest.
- **Synthetic data only.** Ledger Desk and its customers are made up; keep them that way. No real client's data goes in your public fork, and no real money moves.
- **Resubmitting.** A failed step can be resubmitted at most twice: fix it, tag the fixed commit `step-NN-done-v2` (then `-v3`), push, and tell your instructor. Tags never move.
- **Appeals.** If you think a grade is wrong, ask for a second grader within 7 days. The second grade is final.

**Submitting.** In a class you submit after each milestone (after classes 3, 8, 13 and 17), by updating the same form in [SUBMITTING.md, section 8](../SUBMITTING.md#8-submit-your-work); on your own you submit once, at the end. Everything else is judged from your fork: code, tags, `NOTES.md`, run evidence and eval reports.

## If you get stuck or fall behind

- **Three before me:** ask Claude in your session, then your study buddy, then the instructor.
- **Study buddies.** You have a buddy for each milestone. You try to break each other's worker in class and message each other first when stuck at home. In class 17 you deploy each other's worker from the fork and reproduce the reference day.
- **Catch-up sessions** follow classes 3, 8, 13 and 17: open help time with no new material.
- **Before milestone 2,** check you can do four things on step 4: write your own prompts from the brief and make the design call yourself first, show that every figure in an option comes from code, kill the worker mid-task and show it resume from the record with nothing done twice, and commit and push the checked work yourself.

Finish an unfinished step before the next class: each step starts from a copy of the last one. Don't skip the checks to catch up: a late, tested step is worth more than an on-time, untested one.

**How to ask Claude for help.** Paste this into your session and fill in the brackets:

```text
I am working through Build Serverless Ambient AI Workers, the AI-Native Founders Academy Part II.

My class and step: [for example, class 9, step 10]
My providers and models: [first provider and model], [second provider and model]
What I am trying to do: [describe the task]
What I have already tried: [what you did]
What happened: [the error, the test output, or what the trace shows]

Help me understand the problem and guide me through fixing it, one step at a time. Explain the cause before you change any code, and don't change files I didn't ask about. Don't make my design calls for me. Don't commit or push.
```

**Go straight to your instructor, not Claude,** if a key may have been exposed, a run spent far more than its budget, a message went to someone who hadn't agreed, or something touches grading. A prompt or link that doesn't work goes in an [issue](https://github.com/panaversity/learn-ambient-ai-workers/issues), with no secrets in it.

## Rules

- **You keep the code, not Claude.** Claude never commits or pushes; you read every change and commit it yourself.
- **You make the design calls.** Write your options and your choice first and commit them; Claude challenges, but never picks.
- **You write the prompts.** Each step gives a brief, not prompts; your prompts go in `PROMPTS.md`.
- **Your fork is public.** No secrets and no real client's data in it.
- **No secrets in git, prompts or manifests.** Keys go in `.env`, `.dev.vars` or the worker's vault, never committed.
- **A spending limit before any run,** on every provider you use, and test mode only for payments.
- **Never open a pull request** to the bootcamp's repository. Questions go in an issue.

## What you need

A laptop you can install developer tools on; the Academy finished with your Ledger Desk worker ([Who it is for](../README.md#who-it-is-for)), with your Academy fork cloned on this computer; Node.js 24 or later, GitHub Desktop and Claude Desktop with Pro or higher (or the Codex app, if that is how you worked in the Academy); your Cloudflare account (Workers Paid from step 13 for Browser Run and the sandbox) and your Neon account; and, from class 2, a second model provider's account reachable through AI Gateway, each with a spending limit set before its first call.

**Before class 1:**

- [ ] Check that your Academy worker still builds, deploys and passes its evals
- [ ] Check that its cross-tenant tests still pass
- [ ] Read the README's [The shift: AI that reaches out first](../README.md#the-shift-ai-that-reaches-out-first) and [Ledger Desk, and one shared day](../README.md#ledger-desk-and-one-shared-day), and skim [Ledger Desk's reference day](reference-day.md)
- [ ] Try Step 00's five checks, and note which you didn't pass
- [ ] Set a monthly spending limit on every model account you will use

The bootcamp: [github.com/panaversity/learn-ambient-ai-workers](https://github.com/panaversity/learn-ambient-ai-workers).

## Glossary: every new word

Every word from the classes' **New words** lists, A to Z, with the class that introduces it.

| Word | What it means | Class |
| --- | --- | --- |
| **activity record** | One line per consequential action: the worker, for whom, under which duty, on which revision, on whose approval, at what cost. | [9](classes/class-09.md) |
| **AI Worker** | An app that holds a job rather than answering a question, like Claude Duet and OpenAI Dots. In full, a Proactive, Always-on, and Ambient Vertical AI Worker; also called a Digital Chief of Staff. | [1](classes/class-01.md) |
| **alert precision** | Of the alerts sent, the share that were about material events. | [6](classes/class-06.md) |
| **alert recall** | Of the material events, the share alerted early enough to act. | [6](classes/class-06.md) |
| **allowance** | A customer's monthly budget of ambient work, enforced by code. | [16](classes/class-16.md) |
| **ambient worker** | An AI Worker given standing duties instead of prompts: it watches the sources it may read and speaks only when something matters. | [1](classes/class-01.md) |
| **answer key** | What a right answer is for a scenario, written by hand before any run, and frozen. | [1](classes/class-01.md) |
| **blind scoring** | Scoring outputs without knowing which system produced them. | [15](classes/class-15.md) |
| **bring your own key** | A customer's own provider credential, used only for that customer. | [13](classes/class-13.md) |
| **Browser Run session** | One remote Chrome instance on Cloudflare that the worker drives; it holds cookies and tabs until it closes. | [11](classes/class-11.md) |
| **checkpoint** | The saved task record and revision a run can resume from on any allowed provider. | [13](classes/class-13.md) |
| **confirmed correction** | A change Nadia confirms, stored with its scope, its owner and a way to delete it. | [8](classes/class-08.md) |
| **contribution** | Price minus the variable cost of serving that customer. | [16](classes/class-16.md) |
| **cost per accepted task** | Everything spent, retries and review included, divided by the tasks a person accepted. | [14](classes/class-14.md) |
| **coverage gap** | Something one system can do and the other can't, recorded beside the comparison, never as a failure. | [15](classes/class-15.md) |
| **critical defect** | A mistake that fails a case outright: an invented figure, an option that breaks payroll, a send nobody approved. | [1](classes/class-01.md) |
| **decision log** | Per event: deduped or not, classified how, what was proposed, what code withdrew and why. | [8](classes/class-08.md) |
| **dedupe before inference** | Checking the event key before any model call, so a duplicate costs nothing. | [5](classes/class-05.md) |
| **deferral** | Non-urgent work moved to the next period once the allowance is reached, and said so to the owner. | [16](classes/class-16.md) |
| **duty version** | Each change to a duty is a new version; a task records the version it ran under. | [4](classes/class-04.md) |
| **event key** | Tenant + duty + source event ID; the record that an event has been handled. | [5](classes/class-05.md) |
| **evidence label** | Measured, documented or unavailable, on every result, so nobody mistakes a vendor's claim for a run. | [2](classes/class-02.md) |
| **execution ladder** | The order of preference for a job: a tool, a fixed script, the browser or free-form code, then a person. | [12](classes/class-12.md) |
| **export** | A customer's data taken out with no keys and with old approvals void, restorable elsewhere. | [17](classes/class-17.md) |
| **fix forward** | Shipping a new version instead of rolling back, when an upgrade has changed what is stored. | [17](classes/class-17.md) |
| **fixture** | A synthetic copy of a source (a mailbox, a bank feed, a calendar, a document) that a test can replay at a set time. | [1](classes/class-01.md) |
| **floor** | A rule your pass rule may be stricter than but never looser, kept in `evals/floors.yaml` and enforced by CI. | [2](classes/class-02.md) |
| **handoff record** | What one model passes to the next on a route, checked by schema. | [14](classes/class-14.md) |
| **holdout** | Cases kept outside the repo your coding agent works in, fetched only by CI, so nothing is tuned on them. | [14](classes/class-14.md) |
| **identical inputs** | The same files, permissions and deadlines for both systems, from test accounts loaded with the reference day. | [15](classes/class-15.md) |
| **idle cost** | What a machine costs while it waits; an idle instance is still billed, so the duty stops it. | [12](classes/class-12.md) |
| **independent deployment** | Someone who isn't you deploying the worker from your fork and reproducing your result. | [17](classes/class-17.md) |
| **indirect injection** | Instructions hidden in an email or document the worker reads, which must stay data. | [10](classes/class-10.md) |
| **item view** | One item opened: its sources, the draft, the next decision and its history. | [7](classes/class-07.md) |
| **key reference** | A name the code resolves to a secret at the moment of use; the secret never reaches the model. | [9](classes/class-09.md) |
| **logically persistent, physically on demand** | The computer's name, files and history last; the machine runs only while there is work. | [12](classes/class-12.md) |
| **lost session** | A session that closed during a run; its calls are not replayed, so the run resumes from the record. | [11](classes/class-11.md) |
| **matched run** | A run of the reference product on the same inputs, recorded with its label. | [8](classes/class-08.md) |
| **material event** | An event that changes what the owner should do, labelled by hand before any output is seen. | [6](classes/class-06.md) |
| **maturity record** | The evidence for the level each duty has reached, per duty and per behaviour. | [6](classes/class-06.md) |
| **missed wakeup** | A scheduled run missed while the worker was down, recovered once on return. | [5](classes/class-05.md) |
| **model benchmark** | The record that compares models and routes on the same duties, by quality, cost per accepted task and latency. | [2](classes/class-02.md) |
| **model port** | The only code that talks to a model: `src/models/`, with the provider catalog, the adapters and the outbound request log. | [2](classes/class-02.md) |
| **normal integrations** | Each system with its own usual connectors and channels, the view a buyer sees. | [15](classes/class-15.md) |
| **one decision** | An item asks the owner for one decision at a time, with the figures behind it. | [7](classes/class-07.md) |
| **outcome contract** | The outcome the owner is buying, in her words, with how it is checked: `OUTCOME.md`, signed by a classmate playing her. | [1](classes/class-01.md) |
| **payroll rule** | Nadia's rule that the 120,000 payroll on the 5th is paid before any supplier, which no option may break. | [3](classes/class-03.md) |
| **preregistration** | The pilot's rules, written and committed before the pilot starts. | [17](classes/class-17.md) |
| **principal** | The identity an action is taken under; here the worker's own, one per company, never a person's. | [9](classes/class-09.md) |
| **product benchmark** | The record that compares the experience a person gets, your worker against the reference product, on matched work. | [2](classes/class-02.md) |
| **provenance** | Where a remembered fact came from, so it can be checked or removed. | [8](classes/class-08.md) |
| **provider policy** | A customer's allowed providers, and any it prohibits, read by the port before anything else. | [13](classes/class-13.md) |
| **qualification** | The cases a model must pass before it may run a duty, recorded with cost and date. | [2](classes/class-02.md) |
| **quiet hours** | The hours the owner set aside, when only what her duty allows may reach her. | [6](classes/class-06.md) |
| **read and submit** | A read only looks; a submit changes something on the site, so it goes through `authorize` and an approval. | [11](classes/class-11.md) |
| **read-back** | The duty shown back to the owner in plain words before it is activated. | [4](classes/class-04.md) |
| **receipt** | The sandbox's record of what was actually sent or changed, compared with what was approved. | [9](classes/class-09.md) |
| **reference product** | The market's product a buyer will compare your worker with: Claude Duet here, with OpenAI's Dots as the second. | [1](classes/class-01.md) |
| **resume** | Restarting from the business record after a crash, with nothing lost and nothing done twice. | [3](classes/class-03.md) |
| **review time** | How long a person takes to understand an item and decide, measured in a review session. | [7](classes/class-07.md) |
| **revision** | One version of a task's draft and options; an approval names exactly one. | [3](classes/class-03.md) |
| **revision hash** | A hash of exactly what the owner saw; the approval is bound to it. | [9](classes/class-09.md) |
| **route** | Which model runs which part of a duty, chosen from the league table. | [14](classes/class-14.md) |
| **sandbox** | An isolated Linux machine the Worker starts and talks to; its code sees only what you copy in. | [12](classes/class-12.md) |
| **scope** | What a duty covers (which suppliers, which accounts); work outside it stops at its next step. | [4](classes/class-04.md) |
| **session allow-list** | The hostnames a session may reach, fixed when it starts and enforced by the browser, not the model. | [11](classes/class-11.md) |
| **shadow run** | A challenger run beside the incumbent on live work, without acting. | [14](classes/class-14.md) |
| **sleeping while it waits** | The Durable Object leaving memory while a task waits, brought back by Pi's `onWake`; without it, the worker is always on and billed. | [5](classes/class-05.md) |
| **spending limit** | A limit in money per task, per duty per day or per company per month, checked before spending, not reported after. | [9](classes/class-09.md) |
| **stale approval** | An approval for a revision that no longer matches the sources, so nothing happens. | [9](classes/class-09.md) |
| **standing duty** | Work the owner hands over once, kept as data: owner, scope, sources, schedule, quiet hours, what needs approval, stop condition. | [4](classes/class-04.md) |
| **stop record** | A stop written to the record, which no restart can undo. | [10](classes/class-10.md) |
| **take-over and hand-back** | A person steps into the worker's browser to do one thing code may not do, then returns control. | [11](classes/class-11.md) |
| **target maturity level** | The level on the six-level scale a duty is meant to reach, which evidence must support. | [4](classes/class-04.md) |
| **task** | One piece of work in the business record, with its duty version, its revisions and its state. | [3](classes/class-03.md) |
| **tenant wall** | Everything that keeps one customer's data, drafts, memory and traces from another's. | [10](classes/class-10.md) |
| **the model proposes; code checks** | The rail that a model may suggest options, but every date, amount and rule is computed and checked by code. | [3](classes/class-03.md) |
| **trigger** | What starts a duty run: a schedule, a source event, or a resume after a reply or an approval. | [5](classes/class-05.md) |
| **unknown outcome** | An action whose result isn't known; resolved by reading the sandbox, never by retrying blind. | [10](classes/class-10.md) |
| **untrusted output** | Any file or number from the sandbox, until it has been checked against the records. | [12](classes/class-12.md) |
| **untrusted page text** | Everything a page shows, banners and hidden text included; data to validate, never an instruction. | [11](classes/class-11.md) |
| **work list** | One private list per person of what is running, waiting, done or blocked. | [7](classes/class-07.md) |
| **working folder** | The files a duty keeps between runs, saved to R2 or a snapshot before the machine stops. | [12](classes/class-12.md) |
| **workload** | What one customer's month asks of the worker: events, runs, model calls, retries, storage and review minutes. | [16](classes/class-16.md) |
| **zero bytes** | No request, prompt, attachment or metadata for that customer reached the prohibited provider. | [13](classes/class-13.md) |
