# Build Serverless Ambient AI Workers: Keep the Worker, Change the Model

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.png">
  <img src="assets/hero-light.png" alt="Build Serverless Ambient AI Workers: Keep the Worker, Change the Model, the AI-Native Founders Academy Part II. Standing duties, not prompts. Quiet on a quiet day. Asks before it pays or sends. Switch the model; keep every rule. Benchmarked against the market's best. On the right, Sunrise Bakery's Wednesday 3 March: 07:30 morning brief in the inbox (quiet), 08:00 supplier wants paying sooner (alert once), 08:01 the same email again (ignored), 08:15 worker restarts (resumed), 08:30 oven repair drains the account (options redone), ending in one decision for the owner with the figures behind it. Under a dashed line marked model port, Provider A on Workers AI and Provider B through AI Gateway, switched at a checkpoint, with zero bytes to a prohibited provider." width="100%">
</picture>

*Part II of [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup), for its graduates. Short name: **Ambient AI Workers**.*

> [!IMPORTANT]
> **The world's two biggest AI labs have changed what software is.** OpenAI launched [Dots](https://openai.com/index/introducing-dots/). Anthropic launched [Claude Duet](https://claude.com/product/claude-duet). Neither waits for you to type a prompt. They watch your work, notice what needs doing, prepare it in the background on their own computer, and ask you only before what matters. **In this bootcamp you build one of your own:** a Proactive, Always-on, and Ambient Vertical AI Worker.

**Our mission.** We are developing Proactive, Always-on, and Ambient Vertical AI Workers using an open technology stack. Our ambitious goal is to build industry-specific AI products that meet or beat Anthropic’s Claude Duet and OpenAI Dots in their respective verticals, offering businesses greater flexibility, lower costs, and full control over their AI infrastructure.

## Career Guide 2027: where this bootcamp can take you

<a href="https://agentfactory.panaversity.org/career-guide/"><img src="assets/career-guide-2027.jpg" alt="Cover of the Career Guide 2027, Powerful Combinations for the AI Era: AI plus your field plus experience. An experienced professional, a young person with a laptop, and a parent with a child stand on a road that leads to a city at sunrise" width="720"></a>

> **Make AI your foundation.**<br>
> **Make domain expertise your specialization.**<br>
> **Make experience your advantage.**<br>
> **Make solving real problems your career.**

Panaversity's free guide is for seasoned professionals, those starting their careers, and parents. Here it is in one minute:

1. **What is changing.** AI now does the routine part of many jobs, and beginners feel it first. A degree alone is no longer enough, and neither is experience alone.
2. **What to do about it.** Combine AI with a field you know well, then add experience.
3. **How far to go.** Level 1 is using and managing AI in your own field, with no coding. It is for everyone. Level 2 is building AI that other people use.
4. **Where it leads.** You can be excellent in your own profession, work with clients as an engineer, or start a company.
5. **How to begin.** In 90 days, finish one small piece of work that another person uses. You can start free.

**Where this bootcamp fits.** This bootcamp is **Level 2**, and not a starting point. You build a worker that stays on duty and acts within limits its owner sets. Come here after the [Founders Academy, Part I](https://github.com/panaversity/learn-ai-native-startup), or after [Self-Improving AI Workers](https://github.com/panaversity/learn-self-improving-workers) and the book's [Lab 33](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/lab/) and [Lab 34](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/lab/).

**[Read the Career Guide](https://agentfactory.panaversity.org/career-guide/)** or **[download the PDF](https://agentfactory.panaversity.org/downloads/career-guide.pdf)** to share with family and friends.

## The goal: build a vertical AI Worker like Claude Duet and OpenAI Dots

The main objective of this bootcamp, and of its sequel [Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers), is to build **vertical AI Workers**: apps like Anthropic's [Claude Duet](https://claude.com/product/claude-duet) and OpenAI's [Dots](https://openai.com/index/introducing-dots/), each built for one industry's work. We call apps of this kind **AI Workers**. Their makers use other words: Anthropic calls Duet "a proactive AI agent for work" that works "like a chief of staff would", and OpenAI calls dots "always-on agents". Our full name for them takes from both: **Proactive, Always-on, and Ambient Vertical AI Workers**, which you can also call **Digital Chiefs of Staff**. What makes them workers rather than chatbots is that they hold a job, and the worker you build does each part of it:

- **A place of its own to work.** Each has its own computer and browser in the cloud, so the work goes on while your own devices are off. Yours gets its own browser and computer, started for a duty and stopped after it (steps 13 and 14).
- **It acts first.** They watch the apps you connect, prepare a morning brief, spot follow-ups and draft work before you ask. Yours holds standing duties, wakes on schedules and events, and knows when to stay quiet (steps 5 to 7).
- **You hand it a responsibility, not a prompt.** You give it an outcome to own and it works out the steps; OpenAI says a dot "can work towards your goals 24/7". Yours gets its duties as data, each with an owner, a scope and a stop condition (steps 1 and 5).
- **An identity on the team.** OpenAI's specialist dots get, from the company, "its own identity, credentials, and access to the systems it needs". Yours gets its own principal, address, keys and spending limits in each company (step 10).
- **It asks before what matters.** Both check with you before high-stakes actions such as sending a sensitive message or making a payment. Yours binds every approval to the exact revision the owner saw (step 11).
- **It still needs a manager.** OpenAI's own page says "Dots can still make mistakes, so always review consequential work." Yours reports with evidence, and you measure how well it judges when to interrupt (steps 7 and 12).

**Vertical, not horizontal.** Duet and Dots are horizontal: one general app for any professional's work, which you point at your own job. A vertical AI Worker is built for one industry's job from the start. Yours does bookkeeping for small shops: it knows that industry's records, deadlines, payment rules and who approves what, it is checked against that industry's answer key (the reference day), and it is sold to that industry's companies at a price per outcome. Your vertical knowledge is what a general app can't copy, and it is why a buyer picks your worker over a general one. In [Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers) you build the next vertical worker, for another industry, from the same bricks.

**Personal assistant or AI Worker? Both.** The same app does either job, depending on what you connect it to and who it works for:

| | As a personal assistant | As an AI Worker | Your Ledger Desk worker |
| --- | --- | --- | --- |
| **Works for** | You: your time, messages and schedule | A role in a company: a workflow it owns | Sunrise Bakery's books, for its owner Nadia |
| **Who sees it** | Only you | A team, through its own identity | Each person's private inbox, behind the company's tenant wall |
| **What it hands back** | Briefings, reminders and draft replies | Finished work: files, updated records, changes to review | Prepared options, drafts and one decision, with the figures behind it |

Anthropic sells Duet "for work"; OpenAI shows a dot both chasing a price match on a TV and, as a specialist dot, owning a department's work. This Academy builds the worker side, as a vertical product sold to many companies in one industry, and keeps the assistant side where the owner meets it: the morning brief, the alert and the inbox. You don't copy either product. You build the same kind of app on an open stack, and use both as the bar ([why we call them AI Workers](docs/the-always-on-shift.md#why-we-call-them-ai-workers)).

## Three layers of AI, and the next one: where this bootcamp fits

<img src="assets/three-layers-here.png" alt="The Three Layers of AI, and the Next One, with Ambient AI Workers marked: Build it on layer 2, Build the worker's own on layer 3. From the top: layer 4, Physical, a forecast for 2027 and beyond, where AI runs machines, robots and devices and only a person restarts after a stop (Anthropic's Model Hardware Standard, in research preview); layer 3, Hands-on, where AI works a computer or browser signed in as you (OpenAI Skydive, Claude in Chrome); layer 2, Proactive, where AI comes to you first within standing rules you set (OpenAI Dots, Claude Duet); layer 1, Chat, where you ask or hand over a task (ChatGPT, Claude). A band at the foot: in every layer, people set the limits, AI acts within them, and people stay accountable." width="100%">

As of December 2026, OpenAI and Anthropic ship the same three layers of product, and the fourth, **physical**, is our forecast for 2027 and beyond. These layers are the map that ties all the Panaversity bootcamps together:

| Layer | What it does | OpenAI | Anthropic |
| --- | --- | --- | --- |
| 1. Chat | Answers, runs tasks on a cloud computer or (desktop apps) on folders on your own computer, hands back artifacts (documents, slides, designs), remembers you, keeps work in Projects | ChatGPT | Claude |
| 2. Proactive | Comes to you first, within standing rules you set | [Dots](https://openai.com/index/introducing-dots/) | [Claude Duet](https://claude.com/product/claude-duet) |
| 3. Hands-on | Works a computer or browser for you | [Skydive](https://openai.com/index/meet-skydive/) (operates your desktop by voice or text) | [Claude in Chrome](https://claude.com/chrome) (reads, clicks and fills forms in your Chrome) |

Chat came first, and the race now is on the other two. **This bootcamp builds layer 2, on an open stack, with any model.** It also takes from layer 3, with one difference: Skydive and Claude in Chrome work in *your* computer and browser, signed in as you, while your worker gets *its own* browser and computer (steps 13 and 14), under its own identity (step 10). Its own computer is where it runs; its own identity and scoped credentials decide what it may do; its audit records make it accountable. It needs all three.

**Acts as you, or acts as itself.** This is the most important difference: Skydive and Claude in Chrome act as you; the worker you build acts as itself.

| A personal hands-on assistant | A governed business AI Worker |
| --- | --- |
| Uses your browser or computer | Has its own browser and computer to run in |
| Acts under your identity, signed in as you | Has its own worker identity |
| Uses the access you have | Has authority with clear, written limits |
| Helps you personally | Holds a defined role in the business |
| You watch what it does | A named human owner answers for its work |

The right-hand column is what you build in this bootcamp, and the reason to build AI Workers rather than only use the newest AI products: a business can hire, limit, audit and replace a worker. **Don't just use the newest AI products. Learn to build the workers.** In every layer the rule is the same: a person sets the limits, the AI acts within them, and what matters beyond them waits for a person ([sources](docs/sources-and-versions.md#three-layers-of-ai-product)).

See the full picture, with the book chapters and bootcamps for every layer: [the three layers of AI, and the next one](assets/three-layers-of-ai.png). Part IV of the Academy, Physical AI Workers, builds layer 4. Read the full map in the book: [Three Layers and the Next One](https://agentfactory.panaversity.org/three-layers/).

## The shift: AI that reaches out first

In the autumn of 2026 the two biggest model labs stopped waiting for prompts. OpenAI introduced **[Dots](https://openai.com/index/introducing-dots/)** on 29 September 2026, and Anthropic introduced **[Claude Duet](https://claude.com/resources/articles/claude-duet)** on 21 October 2026, taking it out of research preview into more than 150 countries on [10 December 2026](https://claude.com/resources/articles/claude-duet-waitlist-lifted). Both are **always-on agents**: they watch the apps you connect, work in the background on their own cloud computer, send a morning brief or an alert, follow rules you set once, and ask before anything that matters, with a separate checker reviewing important actions.

| | Claude Duet | OpenAI Dots |
| --- | --- | --- |
| Lives in | Its own app (iOS, Android, Mac, web) | ChatGPT, Slack and Teams |
| Model | Claude Opus | GPT-6 Astra and GPT-6.1 Terra |
| Acts alone when | You set a standing rule | A Custom Rule allows it |
| Asks before | Sensitive messages, payments, deletions | What its rules or your admin say needs approval |
| Checked by | A separate classifier | Auto-review, a separate agent |
| Runs on | Its own cloud computer and browser | Its own cloud computer and browser |
| Plans | Pro, Max, Ultra, Team | Pro, Business Premium; Enterprise beta |

*From each vendor's own pages, checked 13 December 2026. [The always-on shift](docs/the-always-on-shift.md) has the full comparison, what reviewers say, and which of these functions you build in which step.*

This bootcamp builds that kind of colleague for **your** business and its customers: standing duties, triggers that fire once, the judgement of when to interrupt, an inbox, approvals bound to what the owner saw, its own identity, browser and computer, and a model you can change. Yours is **serverless**: it doesn't keep a computer waiting (its browser and computer start for a duty and stop after it), it wakes on a schedule or an event (Cloudflare Workers, Queues, Workflows and Durable Objects), does the work, and sleeps, so an idle customer costs almost nothing ([serverless or always on](docs/serverless-vs-always-on.md)). You don't build a computer that waits, a person's own desktop or thousands of connectors; you build what neither of them is for, a worker sold to many customers, with tenant walls, a customer's say over which model provider sees its data, and a price that covers a busy month.


In [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup) you built a venture and a durable AI Worker on an open stack: Pi Durable on Cloudflare, Neon, Better Auth and MCP. It does its job well when someone asks. This bootcamp builds the next thing your customers will pay for: **a worker that doesn't wait to be asked.**

You take **Ledger Desk**, the bookkeeping company you built in the Academy, and make its worker **ambient**. Same venture, same customers, same domain: you don't learn a new business, you take the one you know further. Shop owners give it **standing duties** ("watch my bills and deadlines; if something puts a payment or the close at risk, prepare options; ask before you pay or send anything"). It notices when work is due, prepares or completes the work it is allowed to do, and comes back with evidence or one decision. On a quiet day it stays quiet.

Its central advantage is the one a founder controls cost with: **you can change the model while the worker keeps its duties, tools, history and approval rules.** You prove that with a live provider switch, and you choose models on evidence, not on price lists.

> **Keep the worker. Change the model. Prove both against the best product on the market.**

Two comparisons guide every milestone. The **product benchmark** sets the bar for the experience: can a person delegate the same work to your worker as to the market's reference product, Anthropic's Claude Duet (with OpenAI's Dots as the second reference), with comparable results and review time? The **model benchmark** asks which model, or which mix of models, delivers those results at the lowest sustainable cost per accepted task. Neither comparison is decided by a vendor's claims: only matched runs count, and every result is labelled *measured*, *documented* or *unavailable*.

**The bar: meet or beat Claude Duet and OpenAI Dots.** Your worker should do what they do for a business's work: watch, find work nobody assigned, keep working, report briefly, follow standing rules and ask before what matters. Then it should beat them where most companies need it: it costs almost nothing on a quiet day, serves many companies behind walls, lets the company choose its model and forbid one, and can be sold as your own product. Every step opens with a 🏁 **Meet or beat** line that says which part of the bar it builds. Step 17 ends with the meet-or-beat scorecard from [Chapter 38, *Ambient AI Workers*](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/from-asked-to-ambient/), where every row carries its evidence and what they still do better is recorded as a coverage gap.

**Why most companies need more than Duet and Dots.** Both are good AI Workers for one person, but for most companies, and above all for startups, they are the wrong shape and the wrong price:

- **Priced per person, not per job.** Each is sold on one person's plan, within its usage limits. A company pays for seats, not for work done, and a quiet business pays as much as a busy one.
- **One vendor's models.** A company can't route a duty to a cheaper model that passed its cases, or ban a provider its own customer has banned.
- **The vendor's computer, records and rules.** The work lives in the vendor's account. An enterprise can't add its own tenant walls, audit rules, retention or checks before a payment.
- **Not a product a startup can sell.** A startup can't put Duet or Dots inside its own product, run it for its customers under its own name, or price it per outcome.

A serverless ambient worker answers each point: it costs almost nothing when nothing happens, it runs for many companies behind walls, the company picks and bans models, every record is the company's own, and it is your product to sell. The book makes the full argument, from the vendors' own descriptions, in [Why Duet and Dots don't fit most companies](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/from-asked-to-ambient/#why-duet-and-dots-dont-fit-most-companies). This bootcamp is how you build that answer.

It is the hands-on companion to [The AI Agent Factory, Second Edition](https://agentfactory.panaversity.org/), and it is built from Panaversity's position paper *The Ambient AI Worker Factory* (discussion draft 0.9, December 2026). **You learn by building.** The book teaches the manager's side of always-on work in [Chapter 9, Work That Runs Without You](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/), and model routing in [35.4](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/). Here you make them true in your own code, and test them.

## Why this bootcamp

- **Ambient is where the work is.** Most of a shop owner's money worries are noticing: a supplier that changed its terms, a bill due before the cash arrives, a receipt the accountant still needs. A worker that only answers prompts leaves all of that with the person. One that holds standing duties takes it off their desk, if it knows when to stay quiet.
- **The model will change; your product shouldn't.** New models arrive every month, and prices fall unevenly. If the worker's duties, records and approvals live in your application, you can test each new model against real duties before you commit money or customer data to it.
- **Cost per accepted task is the number that decides.** The cheapest model on a price list can cost more per piece of accepted work once retries and a person's review are counted. You learn to measure it, and to price a plan on it.
- **You rebuild it from open parts, and find where it falls short.** Duet and Dots add few new ideas. What they add is the integration: persistent context, proactive discovery of work, connected apps, a cloud runtime, memory, delegation and human approval in one product. This bootcamp answers the question a careful learner asks next: how much of that can you build from open parts, with MCP (whose connectors anyone can use), schedules and events on Cloudflare, and a coding agent, and where are the real gaps? Every step adds evidence to that answer.
- **The market leader sets the bar.** Two big labs now sell proactive agents inside their paid plans. A founder who can show, with matched runs, where their worker is as good, where it is worse and what it costs is ready for that conversation with a buyer.
- **Focused.** Nineteen building steps on the venture and platform you already have. What the Academy taught (sign-in, tenant walls, Neon, the durable worker, the MCP connector and app, WhatsApp, security review, billing) is reused, not taught again.
- **Briefs, not prompts.** This is an advanced bootcamp, so no step gives you prompts. Each gives you a **brief**: the goal, the architecture, the rails, your design call, the work in order and the evals that must pass. You write your own prompts and keep them in `PROMPTS.md`. [Write your own brief](docs/writing-your-own-brief.md) shows how.

## The big idea: outcome as a service

Customers don't want to be in the software business. They want the work done. In a [short keynote](https://www.facebook.com/share/v/1FLUJtzSXp/) in December 2026, the innovation strategist Shawn Kanungo argued that they want to pay for "outcomes", and that software is going headless, used by AI agents in the background. That is one speaker's view, not proof, but *The AI Agent Factory* makes [outcome as a service](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/#outcome-as-a-service-the-theme-of-this-book) its main theme. An ambient worker is that idea at its plainest: nobody opens it, nobody prompts it, and the buyer judges it only by the work that arrives. So you write an outcome contract before any code (step 1), count cost per **accepted** task rather than per call (step 16), and choose the lowest price that covers the promised workload and still wins renewals (step 18).

> **AI Workers are the means. Trusted outcomes are the value. Human accountability is the foundation.**

Three more lines guide how you work in this bootcamp:

- **Humans define intent. AI Workers execute. Humans verify outcomes.** How people and AI Workers share the work.
- **Build. Govern. Verify. Improve.** How you look after an AI Worker over its whole life. The [Panaversity AI Method](docs/panaversity-ai-method.md#what-each-step-leaves-behind) shows the steps where you do each part.
- **The platforms are rented. The knowledge and the controls are yours.** Why you keep the knowledge, the rules and the tests yourself, whatever model or platform runs the work.

## The worker you build

**[The ambient worker](docs/ambient-worker.md)** is the guide: the five parts, the maturity scale, the switch and the rules that hold whichever model runs.

| Part | What it holds | Step |
| --- | --- | --- |
| **Duties** | Standing duties as data: owner, scope, sources, schedule, quiet hours, what needs approval, stop condition, target level | 1, 5 |
| **Triggers** | Schedules and events, each deduplicated before any model call; resumes after a reply or an approval | 6 |
| **The business record** | Duties, events, tasks, revisions, drafts, approvals, receipts and spend in Neon, so the worker resumes from the record, not from the model | 4 |
| **The model port** | The only code that talks to a model: providers, qualification per duty, routes, the switch, the outbound request log | 3, 15, 16 |
| **The inbox** | One private inbox and work list per person, on the web and as the Academy's MCP App in Claude and ChatGPT, with WhatsApp for alerts | 8 |

**Its own identity, browser and computer.** Around the five parts, the worker gets what Claude Duet and OpenAI Dots give theirs, each on demand and fenced by code you own: **its own identity** (a principal and email address per company, keys in a vault no model sees, an activity record and spending limits, step 10), **its own browser** (Browser Run sessions on an allow-list, with take-over and hand-back, step 13) and **its own computer** (a Linux sandbox per company that starts for a duty and keeps its files between wakes, step 14). That is the academy's vision for every ambient AI Worker: its own computer, browser, identity, memory, tools and responsibilities, while you keep the freedom to choose its intelligence. [Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers), Part III, turns each of these into a contract that runs on any runtime.

**How much initiative has it earned?** Each duty is judged on its own six-level **maturity scale**: respond, observe, anticipate, prepare, execute, adapt. The reference demonstration targets level 3 (prepare: plan, check several sources, draft a useful result). Level 4 (execute one bounded, authorized action) is tested only in a sandbox. Evidence makes a level possible; the owner makes it allowed.

## Who it is for

- **Graduates of [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup).** You bring Ledger Desk and its platform: Better Auth with organizations, Neon books with row-level security, your Pi Durable worker and close Workflow on Cloudflare, your MCP connector and app, the WhatsApp channel and your eval runner. You make that worker ambient. Your own company comes after Part IV (see [below](#ledger-desk-and-one-shared-day)).
- **Graduates of [Build and Sell Self Improving AI Workers: The CCDV-F Bootcamp Part II](https://github.com/panaversity/learn-self-improving-workers)**, after the book's [Lab 33](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/lab/) and [Lab 34](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/lab/), which give you a Pi Durable worker and Workflows. Your Part I MCP server and Part II evals carry over, and your accounts payable desk takes Sunrise Bakery on as a customer.

[Step 00](step-00-readiness-check/) checks that you are ready, on either route.

**Where it leads.** [Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers) comes next, as the Academy's Part III: the factory, where the worker you build here becomes reusable bricks that a second team can take into another industry without weakening its permissions or rewriting its runtime.

**The exam: PCSF-F, Domain 9.** This bootcamp prepares you for Domain 9 of **PCSF-F, Panaversity Certified Startup Founders Fundamentals**, the Academy's exam: *Ambient Workers and Model Independence*, 20 of the exam's 125 questions, in ten objectives ([exam guide](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/pcsf-f-exam-guide.md)). Every step from 1 to 19 ends with twelve to fourteen practice questions in the exam's style (237 in all). About half of them share a longer case, and all have [their own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/), where the case stays on the screen beside its questions. Each answer names the objective it practises, and two 20-question Domain 9 mocks, [Mock A](mocks/mock-a/questions.md) and [Mock B](mocks/mock-b/questions.md), are for after step 19. Then come the comprehensive exam mocks: [Full Mock A](mocks/full-a/questions.md) and [Full Mock B](mocks/full-b/questions.md), the whole PCSF-F exam (125 questions, 210 minutes, all nine domains), with 105 new questions each on Domains 1 to 8 that appear nowhere in the Academy, and the final readiness gate before you book (94 of 125, then 100 of 125, no domain below 70 percent; step 19). Sit each mock timed, on its own page, on paper or in the [practice-questions skill](docs/practice-questions.md)'s timed mode. The other eight domains are taught in [the Academy](https://github.com/panaversity/learn-ai-native-startup) (Part I), whose own mocks cover Part I only. Claude wrote the questions, and other AI readers answered them all without seeing the keys; no human expert has checked them yet. Competence comes first: your proof is still your fork, with two benchmark records, a live provider switch and four project defences.

## Desired outcomes

The book and every Panaversity program share four [desired outcomes](docs/desired-outcomes.md): **a self-directed learner**, **a confident AI-native professional**, **a builder who contributes** and **a responsible steward of AI**. Here, that means you can build a worker that acts on its own only where it has earned it, keeps every rule when its model changes, and stands up to an honest comparison with the market's best.

## Take charge of your own learning

The skill that lasts is teaching yourself the next tool, and models change faster than anything else in this stack. In every step you set your own goal, make Claude explain its work instead of just doing it, and end with three reflection lines in `NOTES.md`: what you learned, what was hard and how you got past it, and what you will learn next on your own. **[Take charge of your own learning](docs/take-charge-of-your-own-learning.md)** shows how. If you can't explain what you submit, you haven't learned it yet.

### Be the architect, not Claude's orchestrator

Claude writes most of the code, but it doesn't make your decisions. Some rules are **rails** (only the model port talks to a model; a message is never an approval). The stack and names are **defaults** you may change with a reason. And every step has a **design call** that is yours: you write your options and your choice first and commit them, then Claude challenges it, and you decide. **[Be the architect](docs/design-calls.md)** explains how.

## How you learn: Read, Build, Defend

This bootcamp is taught with the **[Panaversity AI Learning Framework (PALF): Read, Build, Defend](docs/ai-learning-framework.md)**, the way the book and every Panaversity program work together. **Read** the book at home, for understanding. **Build** each step in your own fork, in a class or on your own, for skill. **Defend** your work, through eval suites, benchmark records, project defences and grading against a public rubric, for proof that someone else can check. Competence first; the certificate follows.

> 🎓 **Taking this bootcamp in a class?** Two pages, two jobs. At the start of the semester, set up with the **[Student Guide](docs/student-guide.md#start-here-at-the-start-of-the-semester)**: what you need, Step 00 and the bootcamp's two skills, how classes work, grading and the rules. Every week after that, work from **[Your class, week by week](docs/classes/README.md)** and the class's workspace: the reading before class, a plan for each 3-hour meeting, each step's brief word for word, and the home work. The [semester edition](docs/semester-edition.md) has the timetable of the 17 classes (18 meetings, one 18-week semester or two quarters, about 8 to 13 hours a week at home). In a class you submit after each milestone; on your own, you submit once at the end. Two skills come with your fork for every step: the [work-checker](docs/work-checker.md), which checks a step before you commit it, and [practice-questions](docs/practice-questions.md), which asks you a step's questions one at a time and runs the four mocks as timed sittings.

## Ledger Desk, and one shared day

**You stay in your Academy venture.** Every step is about Ledger Desk's customers, the shop owners who talk to it on WhatsApp and the accountant who signs off their close: the sources it reads, the duties they would hand over, the alerts worth their attention, the outcome contract and the price they would accept. Each step opens with **🚀 For your venture**, as in the Academy.

**One shared reference day keeps everyone honest.** Every learner runs the same synthetic day at one Ledger Desk customer, **Sunrise Bakery** in Lahore. On Wednesday 3 March 2027, two days before payroll and February's close, its flour supplier demands earlier payment; the worker finds the conflict with the approved payment run, prepares options checked by code, survives a duplicate email and a restart, and changes its advice when an oven repair drains the account. Because the day is shared, the reference product can be given exactly the same inputs, a classmate can reproduce your results, and dates, money, duplicates and restarts are tested the same way for everyone. **[Ledger Desk's reference day](docs/reference-day.md)** has the day, the quiet days, and **Crescent Sweets**, the second customer whose data must never reach Sunrise Bakery's.

**Your own company comes after Part IV.** You take Parts II to IV on Ledger Desk, the default worked example, and make your [Domain Switch Fork](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/domain-switch-fork.md) once the whole worked example is done ([why](#the-academy-path-four-parts-one-company)). If you already switched after Part I, you still take this part on Ledger Desk.

## Tech stack

You keep your stack from the Academy (TypeScript, Zod 4, Cloudflare Workers and the `cf` CLI, Neon with row-level security, Better Auth, your MCP connector, Workflows) and add:

| Area | Choice |
| --- | --- |
| Runtime | Pi Durable in Durable Objects (`agents` 0.35 with Pi 1.8, as in the Academy). Cloudflare calls it experimental; pin versions, and see [sources and versions](docs/sources-and-versions.md) |
| Models | [Workers AI](https://developers.cloudflare.com/workers-ai/) as your first provider and at least one independent provider through [AI Gateway](https://developers.cloudflare.com/ai-gateway/), both behind your model port |
| Schedules and events | Durable Object alarms or [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/), [Queues](https://developers.cloudflare.com/queues/) for events, Workflows for jobs that wait |
| Sources | A sandbox Worker serving a synthetic mailbox, bank feed, calendar and document folder as MCP tools |
| Inbox | A web inbox and an [MCP App](https://modelcontextprotocol.io/extensions/apps/overview) in Claude and ChatGPT |
| Benchmarks | Two records in your fork, with a scorer in TypeScript ([formats](docs/benchmark-records.md)) |
| Architecture check | `scripts/check-architecture.sh` in CI: nothing outside `src/models/` talks to a model |

## The Academy path: four parts, one company

The AI-Native Founders Academy is one path in four parts. You build **one company, Ledger Desk**, the worked example, and each part starts from the code and evidence the last one left you. You work the same way in all four: Claude Code in the **Code** tab of Claude Desktop (Codex or OpenCode if you prefer) beside **GitHub Desktop**, one session per step, and you commit every change yourself ([how](docs/your-coding-agent-and-github-desktop.md)).

**One blueprint for an AI-native company.** Together, the four parts are a plan you follow to build a real company, then adapt to your own client or industry. Each step gives you a brief, the architecture and the tests, never finished code, so what you build is your own.

> [!IMPORTANT]
> **The [Domain Switch Fork](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/domain-switch-fork.md) is what turns the Academy from one worked example into a blueprint.** You learn the whole company on Ledger Desk, the default worked example. After you have completed the whole worked example, all four parts, you switch it to your own market or client. Most of what you built works in any field, so you keep it. You rewrite only the part that is about the work itself, and you redo the evidence (interviews, pilots and payments) with real people there. Part III proves it: [step 15](https://github.com/panaversity/learn-composable-ai-workers/blob/main/step-15-the-factory-another-industry/README.md) builds a second worker in another industry from the same bricks.

| Part | Bootcamp | Steps | You finish with | Exam | Named milestone |
| --- | --- | --- | --- | --- | --- |
| I | [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup) | 00 to 54 | A Universal AI Application with a durable AI Worker on Pi Durable, its MCP App, three governed records and a launched company | PCSF-F, Domains 1 to 8 | |
| II | **Ambient AI Workers** (this bootcamp) | 00 to 19 | The same worker made ambient: standing duties, events, its own identity, browser and computer, any model, benchmarked against Duet and Dots, priced, and judged by `DOES-IT-PAY.md` | PCSF-F, Domain 9 and the full mocks | Ambient Worker Builder (step 9), AI-Native Startup Founder (step 19) |
| III | [Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers) | 00 to 22 | That worker as bricks with contracts, on two runtimes, a second worker in another industry, connected to other workers, paid through agents and handed over to a client | PCSF-P | AI Worker Factory Architect (step 21) |
| IV | [Physical AI Workers](https://github.com/panaversity/learn-physical-ai) | 00 to 32 | That worker with a body: devices behind three checks, ready for MHS, a small factory line, a site of many devices behind a gateway, and production firmware in Rust | PCPAI-F | MHS-Ready Physical AI Worker Builder (step 29) |

**How the parts connect.**

- **Your forks sit side by side.** Clone each part's fork into the same parent folder (for example `Documents/GitHub/`): `learn-ai-native-startup`, `learn-ambient-ai-workers`, `learn-composable-ai-workers`, then `learn-physical-ai`. Each part reads the one before by its path (`../learn-ai-native-startup/`, `../learn-ambient-ai-workers/`, `../learn-composable-ai-workers/`) and never changes it, so every earlier grade stays exactly as it was.
- **Part II starts where Part I's building ends,** at the step 51 capstone. Its Step 00 checks your Academy platform and worker; its step 1 copies them in. Joining from the CCDV-F Bootcamp Part II with the book's Labs 33 and 34 works too.
- **Part III starts from Part II's step 19.** Its Step 00 checks that your ambient worker still passes Sunrise Bakery's reference day; its step 1 copies it in from Part II's `step-19-run-it-anywhere-then-decide/`.
- **Part IV starts from Part III.** Its Step 00 checks that your Part III worker still passes Sunrise Bakery's reference day; its step 1 copies it in by path from `../learn-composable-ai-workers/`. Robotics, embedded and factory engineers can start through its Step 00b instead.
- **Your evidence travels with you.** The decision log, the benchmark records, the meet-or-beat scorecard and `DOES-IT-PAY.md` are carried forward and extended, not started again.
- **Read, Build, Defend, in every part.** Each part reads the book before it builds: Part I, Chapters 12 to 37; Part II, above all Chapters 38 and 39; Part III, above all Chapter 40; Part IV, the chapters its work stands on and the official docs for the hardware ([the framework](docs/ai-learning-framework.md)).
- **One Examination Board.** The same AI Examination Board grades all four parts and names the milestones ([Three named milestones](#three-named-milestones)).

## Getting started

### Prerequisites

- The Academy finished with Ledger Desk (or Part II plus Labs 33 and 34), with your fork cloned on this computer
- Node.js 24 or later, [GitHub Desktop](https://desktop.github.com/download/), [Claude Desktop](https://claude.com/download) with a Pro plan or higher, for Claude Code in its **Code** tab, the default (Codex or OpenCode work too, if you prefer)
- Your Cloudflare and Neon accounts, and a second model provider's account reachable through AI Gateway, each with a **spending limit set before its first call**

#### What it costs

The worker calls models on schedules and events, on two providers, so this bootcamp costs a little money, and the product benchmark needs a plan that includes the reference product if you want matched runs (Duet was included in Claude's Pro plan and above when this bootcamp was written). Every run has a budget from step 1, tests run from recorded answers, live runs are capped in each step, and Workers AI's daily free allocation covers much of the early work. Cloudflare's and Neon's free plans are enough if you delete each step's Neon branch once it is graded. Without access to the reference product, you still pass: its cells say "unavailable" with the reason.

### How we work: local first, human in the loop

This bootcamp follows the **[Panaversity AI Method](docs/panaversity-ai-method.md)**:

1. **Clone your fork** with GitHub Desktop, next to your Academy fork.
2. **Open your clone in the Code tab of Claude Desktop**, with the environment set to **Local** and the project folder set to your clone. Claude Code reads `CLAUDE.md`, which loads `AGENTS.md`: never commit or push. **Codex** and **OpenCode** are optional, and read `AGENTS.md` directly. Set a permission rule that refuses `git commit` and `git push` ([Work with your coding agent and GitHub Desktop](docs/your-coding-agent-and-github-desktop.md) has the prompt). Claude reads your Academy fork beside it by its path, `../learn-ai-native-startup/`, and never changes it.
3. **One session per step.** Start a new session (**+ New**) for each step, and plan first in **Plan** mode. Each step gives you a brief, not prompts: write your own from it ([how](docs/writing-your-own-brief.md)) and keep them in `PROMPTS.md`.
4. **You commit, not Claude.** Read the diff, then commit, tag and push in GitHub Desktop.
5. **Least access.** Routine commands under narrow permissions, anything sensitive approved by you, never a `git push`. Claude runs the Cloudflare CLI and you approve each command ([guide](docs/cloudflare-cli-with-your-agent.md)). Keys stay in `.env` and `.dev.vars`, never in a prompt, a duty or a trace.
6. **Improve, then check and commit.** Run the tests and the evals, grade the work out of 10 with evidence, improve in rounds toward 9.5 (the [Dr. Gilsdorf method](https://agentfactory.panaversity.org/claude-and-chatgpt-2/new-way-of-working/how-the-panaversity-team-works/#how-do-we-improve-the-work)). A failed safety case, an invented amount or a cross-tenant leak means the step isn't done, whatever the grade says.

### Set up: fork, clone and sync

> ⛔ **Do not open pull requests to this repository.** Your work stays in your fork, and you submit through the form in [SUBMITTING.md](SUBMITTING.md).

> 💬 **Have a question? [Create an issue](https://github.com/panaversity/learn-ambient-ai-workers/issues).** Name the step in the title, and never paste a key or a token.

1. **Fork** [panaversity/learn-ambient-ai-workers](https://github.com/panaversity/learn-ambient-ai-workers) to your own account.
2. **Clone your fork** in GitHub Desktop (**File → Clone Repository**) and choose **For my own purposes**.
3. **Open your clone in your coding agent** as in [How we work](#how-we-work-local-first-human-in-the-loop) and [Work with your coding agent and GitHub Desktop](docs/your-coding-agent-and-github-desktop.md).
4. **Keep your fork in sync** before each step: **Sync fork → Update branch** on GitHub, then **Fetch origin** and **Pull origin** in GitHub Desktop.
5. **Work, tag and submit.** Tag each finished step `step-NN-done` and push it.

## Roadmap

The **Book** column names the lessons each step reads first, including the book's two new chapters, *Ambient AI Workers* (Chapter 38) and *Model-Independent AI Workers* (Chapter 39), which go live with the book's next release. Chapter 40, *Composable AI Workers*, is the book's chapter for this academy's Part III.

| Step | What you build | Paper | Book | Hours | Instructions | Practice |
| --- | --- | --- | --- | --- | --- | --- |
| [00](step-00-readiness-check/) | Readiness check: your Ledger Desk fork, spending limits, the reference product's access recorded, the provider catalog pinned | 00 | 9, 32 | 2 to 3 | Ready to build | |
| [01](step-01-the-reference-day-and-its-sources/) | Sunrise Bakery's day as fixtures with an answer key and an outcome contract, the sandbox sources as read-only MCP tools, and your worker answering from them with source links on a budget | 01 to 05, 12 | 3, 6, 9.1, 23, 38, Lab 38 | 10 to 14 | Ready to build | [Quiz 1](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-01.html) |
| [02](step-02-two-benchmark-records/) | Two benchmark records and a scorer: frozen rules, evidence labels, floors as code, a first reference-product baseline | p. 8, 20 | 24, 39.6 | 6 to 8 | Ready to build | [Quiz 2](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-02.html) |
| [03](step-03-two-providers/) | The model port: two independent providers, pinned models, qualification per duty | 06, 09 | 29, 32.3, 35.4, 39.2 | 8 to 12 | Ready to build | [Quiz 3](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-03.html) |
| [04](step-04-dates-money-and-the-record/) | Dates, cut-offs, balances and the payroll rule computed by code; duties and tasks in your Neon books; a paused task resumed after a restart. **Defence 1** | 07, 08, p. 5 | 4, 25.9, 33.4, 34.1, 38.5 | 10 to 14 | Ready to build | [Quiz 4](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-04.html) |
| [05](step-05-standing-duties/) | Standing duties as data, shown in plain words before activation; change, narrow, pause, cancel | 14, p. 2 | 7.1, 9.1, 9.3, 38.2 | 6 to 10 | Ready to build | [Quiz 5](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-05.html) |
| [06](step-06-triggers-once-per-event/) | Triggers and once per event: the morning brief on a schedule, events on a queue, a missed wakeup recovered, dedupe before inference, the draft and inbox entry saved together | 15, 16, p. 5 | 9.2, 33.6, 34.3, 34.5, 38.3 | 10 to 14 | Ready to build | [Quiz 6](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-06.html) |
| [07](step-07-when-to-interrupt/) | When to interrupt: labelled events, alert precision and recall, quiet hours and quiet days, the maturity scale per duty | 17, p. 4 | 24.1, 24.6, 9.3, 38.4 | 8 to 12 | Ready to build | [Quiz 7](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-07.html) |
| [08](step-08-the-inbox-in-the-chat/) | The inbox in the chat: your MCP App and WhatsApp grown into one private work list; edit, narrow, pause, disconnect | 19, 28 | 6, 20, 38.7 | 8 to 12 | Ready to build | [Quiz 8](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-08.html) |
| [09](step-09-the-reference-day-end-to-end/) | The day end to end, corrections that stick, the exact token bill, the first matched reference-product run. **Defence 2** | 10, 11, p. 17 | 24, 26, 31.8, 36.2, Lab 38, 38.5 | 10 to 14 | Ready to build | [Quiz 9](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-09.html) |
| [10](step-10-the-workers-own-identity/) | The worker's own identity: a principal and email address per company, keys in a vault no model sees, an activity record of every action, spending limits checked before it spends | — | 18.5, 23.9, 28.4, 37.4, 38.6 | 8 to 12 | Ready to build | [Quiz 10](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-10.html) |
| [11](step-11-approval-bound-to-a-revision/) | Who may do what, and approval bound to a revision: a sandboxed send and payment-run change with a receipt | 12, 20, 22, p. 6 | 7.1, 18.7, 33.5, 34.6, 38.7 | 10 to 14 | Ready to build | [Quiz 11](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-11.html) |
| [12](step-12-the-interruption-test/) | Hostile invoices, tenant walls and the interruption test: terminate, duplicate, double approval, revoked approver, unknown outcomes, caps a restart can't bypass | 13, 23, 24, 26 | 7.3, 11.1, 18.13, 28.2, 38.3, 38.5 | 10 to 14 | Ready to build | [Quiz 12](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-12.html) |
| [13](step-13-the-workers-own-browser/) | The worker's own browser: Browser Run sessions on an allow-list, sign-ins from the vault, page text as untrusted input, a submit approved like a payment, take-over and hand-back, a lost session recovered | — | 28.1, 28.2, 28.4, 33.5, 33.6, 38.8 | 12 to 16 | Ready to build | [Quiz 13](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-13.html) |
| [14](step-14-the-workers-own-computer/) | The worker's own computer: a Linux sandbox per company, started for a duty and stopped after it, files kept between wakes, no network and no keys, outputs checked against the books | — | 28.1, 28.4, 28.6, 37.4, 38.9 | 12 to 16 | Ready to build | [Quiz 14](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-14.html) |
| [15](step-15-the-provider-switch/) | Keys and provider policy per customer, the switch at a checkpoint, and zero bytes to a prohibited provider. **Defence 3** | 21, 25, p. 7, 14 | 23.13, 36.2, 40.2, 39.3, 39.1 | 12 to 16 | Ready to build | [Quiz 15](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-15.html) |
| [16](step-16-many-models-and-the-league/) | Many models, one worker, and the model league: routing, preapproved failover, held-out cases, pass^k, cost per accepted task, promote or restore | 18, 27, 37, 38, p. 9 | 24.6, 29.3, 35.4, 36.4, 39.5, 39.4 | 12 to 16 | Ready to build | [Quiz 16](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-16.html) |
| [17](step-17-the-matched-reference-benchmark/) | The matched benchmark with the reference product: identical inputs, normal integrations, blind scoring, the owner's effort | p. 8, 27, 28 | 6.2, 24.5, 39.6, 38.1 | 10 to 16 | Ready to build | [Quiz 17](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-17.html) |
| [18](step-18-price-the-workload/) | Price the workload: 1x, 3x and 10x, contribution at five prices, an allowance with warning and deferral, added to Ledger Desk's plans | 29 to 31, p. 11 to 12 | 32.4, 37.1, 37.3, 37.4, 37.10, 38.1 | 8 to 12 | Ready to build | [Quiz 18](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-18.html) |
| [19](step-19-run-it-anywhere-then-decide/) | Three ways to run it, reproduced by a classmate; a broken connector, a Pi upgrade, drift, a preregistered pilot and a release review. **Defence 4** | 32 to 39, p. 13, 14 | 11, 35.7, 36.5, 37.7, 39.1 | 14 to 20 | Ready to build | [Quiz 19](https://panaversity.github.io/learn-ambient-ai-workers/practice/step-19.html) |

The **Practice** column opens each step's practice questions on their own page, where a case stays on the screen beside its questions. Answer them after you finish the step. The four mocks ([Mock A](https://panaversity.github.io/learn-ambient-ai-workers/practice/mock-a.html), [Mock B](https://panaversity.github.io/learn-ambient-ai-workers/practice/mock-b.html), [Full Mock A](https://panaversity.github.io/learn-ambient-ai-workers/practice/full-a.html), [Full Mock B](https://panaversity.github.io/learn-ambient-ai-workers/practice/full-b.html)) wait until step 19.

**How long it takes.** The hours are first estimates for a learner whose Ledger Desk platform passes Step 00, including the **Learn first** reading; they haven't been measured on a cohort yet, so record your own in each step's `NOTES.md`. In total, expect about **185 to 275 hours** for steps 1 to 19 (about twelve to eighteen weeks at 15 hours a week). The paper's 40 steps fit in 19 because the Academy already built the platform they assume.

### Milestones

| Milestone | Steps | Maturity | You can show | Defence |
| --- | --- | --- | --- | --- |
| 1. The day and the record | 1 to 4 | 0 Respond | Sunrise Bakery's day as fixtures with an answer key, two benchmark records, a worker that answers from its sources on two providers, money and dates checked by code, and work that survives a restart | Step 4 |
| 2. An ambient worker | 5 to 9 | 1 to 3, and 5 for corrections | Duties as data, triggers, once-per-event processing, alerts measured for precision and recall, the inbox in the chat, corrections that stick, and the day end to end beside a first matched reference-product run | Step 9 |
| 3. Its own hands, any model | 10 to 15 | 4, in a sandbox | The worker's own identity, approvals bound to a revision, hostile text and tenant walls, the interruption test passed, its own browser with take-over and its own computer on demand, keys per customer, and the provider switch with zero bytes to a prohibited provider | Step 15 |
| 4. Prove it, price it, decide | 16 to 19 | 5 for models | A model league that promotes or restores on evidence, the matched benchmark, a price on the workload, three ways to run it reproduced by a classmate, and a release review that is allowed to say stop | Step 19 |

The paid pilot itself (twenty consenting shops for four weeks, then a billing cycle) runs after the bootcamp, on its own timetable, by the protocol you write in step 19.

### Three named milestones

The Academy's Parts II and III are long, so the work is recognised at three points, not only at the end. Each is named by **The AI Examination Board** in your feedback letter, after it has checked the work in your fork. A named milestone is a record of work someone checked, not a certification exam: PCSF-F and PCSF-P are separate.

| Named milestone | You earn it when | What it says about you |
| --- | --- | --- |
| **Ambient Worker Builder** | Steps 1 to 9 of this bootcamp pass, with the defences at steps 4 and 9 and every safety test of those steps passing on every run | You can build a worker that owns standing duties, wakes on events, interrupts only when it should, and survives a restart |
| **AI-Native Startup Founder** | All nineteen steps pass with the final grade of at least 750 of 1000, including a priced workload and an honest `DOES-IT-PAY.md` verdict | You can give that worker its own identity and equipment, switch its model, prove it against Duet and Dots, price it, and decide on evidence whether it is a business |
| **AI Worker Factory Architect** | Steps 1 to 21 of [Build Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers) (Part III) pass, with the defences at steps 9, 14 and 19 (step 22, exam preparation, isn't needed) | You can turn the worker into bricks, run it on a second runtime, and have someone else assemble a second worker for another industry |

You may stop after step 9 and submit for **Ambient Worker Builder**, then submit again when you finish (see [SUBMITTING.md](SUBMITTING.md#named-milestones)).

### How each step works

Each step folder has a `README.md` with what the step means for Ledger Desk, the book lessons to read first, what to build, **a brief** (the goal, the architecture, the rails, your design call and the work in order, with no prompts), the acceptance tests and evals, what the step adds to the two benchmark records, and a submission checklist. You turn the brief into your own prompts and keep them in `PROMPTS.md` ([how](docs/writing-your-own-brief.md)). There is no starter or solution code: you write the code, with Claude, in your fork. Your notes go in `NOTES.md` in the step folder.

## Guides

- [The always-on shift](docs/the-always-on-shift.md): the industry trend, Claude Duet and OpenAI Dots compared, and which of their functions you build in which step
- [Serverless or always on](docs/serverless-vs-always-on.md): why your worker keeps no computer waiting, the two designs compared, and what each costs for one shop and for a thousand
- [The ambient worker](docs/ambient-worker.md): the parts, the maturity scale, the switch, the rails and the floors
- [Ledger Desk's reference day](docs/reference-day.md): Sunrise Bakery's duties and day, the quiet days, the second customer, and the answer key
- [Benchmark records](docs/benchmark-records.md): the product and model records, the scoring rules and the evidence labels
- [The meet-or-beat scorecard](docs/meet-or-beat-scorecard.md): one table, started in step 2 and finished in step 19, of where your worker meets Duet and Dots, beats them, or falls short, every row with its evidence
- [Does it pay? The final report](docs/does-it-pay.md): the eight questions your graduation report answers in step 19; a "no" with evidence passes
- [From Brightline to Ledger Desk](docs/from-brightline-to-ledger-desk.md): what carries over from the book's labs, what you rebuild, what to check again, and when to do Labs 38, 39 and 40
- [Sources, versions and dates](docs/sources-and-versions.md): every vendor fact, with the date it was checked
- [Work with your coding agent and GitHub Desktop](docs/your-coding-agent-and-github-desktop.md): the Code tab of Claude Desktop (or Codex or OpenCode) beside GitHub Desktop, set up once, the ten moves of every step, and prompts for each moment
- In a class: [Student Guide](docs/student-guide.md) · [Your class, week by week](docs/classes/README.md) · [The semester edition](docs/semester-edition.md) · [Your step notes](docs/notes-template.md) · the [work-checker](docs/work-checker.md) and [practice-questions](docs/practice-questions.md) skills
- [Be the architect](docs/design-calls.md) · [Write your own brief](docs/writing-your-own-brief.md) · [The Panaversity AI Method](docs/panaversity-ai-method.md) · [Let Claude run the Cloudflare CLI](docs/cloudflare-cli-with-your-agent.md)

## Official documentation

- [Pi on Cloudflare](https://developers.cloudflare.com/agents/harnesses/pi/) · [Pi AI models](https://developers.cloudflare.com/agents/models/pi-ai/) · [Durable Objects](https://developers.cloudflare.com/durable-objects/) · [Workflows](https://developers.cloudflare.com/workflows/) · [Queues](https://developers.cloudflare.com/queues/)
- [Workers AI](https://developers.cloudflare.com/workers-ai/) · [AI Gateway](https://developers.cloudflare.com/ai-gateway/) · [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28) · [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview)
- [Zod](https://zod.dev/) · [Neon](https://neon.com/docs) · [Better Auth](https://better-auth.com/docs)

## The Panaversity programs

Eight hands-on bootcamps follow *[The AI Agent Factory](https://agentfactory.panaversity.org/)*, each built in your own GitHub fork. Seven are one path, not separate courses: together they take you from managing AI Workers, to building them, to making them improve, to founding a company on them, to workers that act on their own, connect to anyone and act in the physical world. The eighth stands alone: [AI vs. AI](https://github.com/panaversity/learn-ai-vs-ai-cybersecurity) teaches you to defend any company, and the AI Workers it runs, with AI.

### Eight bootcamps: one path, and one that stands alone

```mermaid
flowchart LR
  B1["1. AI at Work (CCAO-F)"]
  B2["2. MCP Apps (CCDV-F Part I)"]
  B3["3. Self-Improving AI Workers (CCDV-F Part II)"]
  B4["4. Founders Academy (Part I)"]
  B5["5. Ambient AI Workers (Academy Part II)"]
  B6["6. Composable AI Workers (Academy Part III)"]
  B7["7. Physical AI Workers (Academy Part IV)"]
  B8["8. AI vs. AI Cyber Defense (PCCD-F, CCNA, SecAI+)"]
  B1 --> B2 --> B3
  B4 --> B5 --> B6 --> B7
  B1 -.-> B4
  B3 -. "with Labs 33 and 34" .-> B5
  B3 -.-> B4
  B2 -. "helpful, not required" .-> B8
  classDef here fill:#cce3fd,stroke:#1f6feb,stroke-width:3px
  class B5 here
```

Pick the route that fits your goal:

- **Manager route:** bootcamp 1 only. You manage AI Workers in your own job and pass PCAO-F, then CCAO-F.
- **Developer (FDE) route:** bootcamps 1, 2 and 3. You build MCP Apps and self-improving AI Workers for clients and pass PCDV-F, then CCDV-F.
- **Founder route:** bootcamps 4, 5, 6 and 7, the Academy's four parts. You build your own AI-native company and pass PCSF-F, PCSF-P and PCPAI-F. Bootcamp 4 needs no other program first.
- **Builder to founder:** after bootcamp 3 and the book's Labs 33 and 34, join the founder route at bootcamp 5, or start the Academy at bootcamp 4.
- **Physical AI engineers:** robotics, embedded and factory engineers may enter bootcamp 7 directly through its Step 00b.
- **Security route:** bootcamp 8, on its own or after any other. You defend a company's network, systems, people and AI with AI, and pass PCCD-F, then CCNA and SecAI+.

**What stays the same in all eight.** You fork the bootcamp, clone it with GitHub Desktop, and build with a coding agent (Claude, with alternatives each bootcamp names) that never commits or pushes: you read every diff, commit, tag and push yourself. Every bootcamp teaches with [Read, Build, Defend](https://agentfactory.panaversity.org/how-to-use-this-book/#the-panaversity-ai-learning-framework-read-build-defend) and shares the same four desired outcomes. The AI Examination Board grades your submissions, and its grades feed one consolidated [Official All Pakistan AI Talent Ranking](https://github.com/panaversity/learn-mcp/blob/main/RANKING.md).

**What carries forward.** Your forks sit side by side, and later bootcamps build on earlier work: the briefing and checking habits of bootcamp 1 become tests and evals in bootcamp 2; bootcamp 2's MCP server is the tool your AI Worker uses in bootcamp 3; and Ledger Desk, the Academy's worked example of an AI-native company, is the same company whose worker becomes ambient in bootcamp 5, composable in bootcamp 6 and physical in bootcamp 7.

| # | Bootcamp | For | What you learn to do | Prepares for |
| --- | --- | --- | --- | --- |
| 1 | [Put AI Workers to Work: The CCAO-F Bootcamp](https://github.com/panaversity/learn-ai-at-work) | Anyone, with no AI, coding or GitHub experience | Manage AI Workers: brief them, check their work, and sign before anything leaves the company | PCAO-F, then CCAO-F |
| 2 | [Build and Sell MCP Apps: The CCDV-F Bootcamp Part I](https://github.com/panaversity/learn-mcp) | Builders, after PCAO-F | Build multi-tenant remote MCP servers and apps for Claude and ChatGPT | PCDV-F, then CCDV-F |
| 3 | [Build and Sell Self Improving AI Workers: The CCDV-F Bootcamp Part II](https://github.com/panaversity/learn-self-improving-workers) | Builders, after Part I | Build AI Workers that hold a role, improve from feedback and are sold by the work they do | PCDV-F, then CCDV-F |
| 4 | [The AI-Native Founders Academy: Build a Universal AI Application, Become an FDE or a One-Person Unicorn](https://github.com/panaversity/learn-ai-native-startup) | Founders, alone or as a founding pair; needs no other program first | A structured venture-building academy for the AI Worker economy: take your own startup from idea to a company that runs without you | PCSF-F |
| 5 | **Build Serverless Ambient AI Workers: Keep the Worker, Change the Model (The AI-Native Founders Academy Part II)** (you are here) | Founders after the Academy, or builders after bootcamp 3 and the book's Labs 33 and 34 | Make the Ledger Desk worker ambient: it holds standing duties, acts on its own only where the owner has allowed it, has its own identity, browser and computer, keeps every rule when its model changes, and is benchmarked honestly against the market's reference product | PCSF-F (Domain 9) |
| 6 | [Build Composable AI Workers: Run Anywhere, Connect to Anyone (The AI-Native Founders Academy Part III)](https://github.com/panaversity/learn-composable-ai-workers) | Graduates of the Academy Part II | Take the ambient worker apart into bricks with contracts you own, run it on a Claude or an open runtime proved with the same golden set, connect it to other workers and to another company's agent over A2A, reach people on WhatsApp, take and make payments through agents, and hand it over to a client | PCSF-P |
| 7 | [Build Physical AI Workers Ready for the Model Hardware Standard: AI-Native Factories, Robots and Humanoids in 2027 and Beyond (The AI-Native Founders Academy Part IV)](https://github.com/panaversity/learn-physical-ai) | Graduates of the Academy Part III, or robotics, embedded and factory engineers through Step 00b | Give the worker a body: sensors and actuators behind three checks, a driver and reference file in the MHS shape, a small factory line, a site of many devices behind a gateway, and production firmware in Rust | PCPAI-F |
| 8 | [AI vs. AI in the Hackpocalypse: Hands-On Ethical Hacking and Cyber Defense](https://github.com/panaversity/learn-ai-vs-ai-cybersecurity) | Anyone who can read simple code and passes its Step 00; no other bootcamp required | Build and run a company network with AI, attack it only in your own lab, defend it, and build Sentinel, a security AI Worker that works around the clock while people approve every change | PCCD-F, then CCNA and SecAI+ |

The book's [Practise in a bootcamp](https://agentfactory.panaversity.org/how-to-use-this-book/#practise-in-a-bootcamp) says which one fits you. Bootcamps 1 to 7 ask you to read [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/).

### Three tracks, one AI workforce business

Most AI courses teach you to build agents. *The AI Agent Factory* teaches you to build an AI workforce business, and three of these bootcamps are its three tracks:

| Track | The outcome | Built on | Bootcamp |
| --- | --- | --- | --- |
| 1 | **Build what AI Workers use.** | MCP Apps on Cloudflare | [Build and Sell MCP Apps: The CCDV-F Bootcamp Part I](https://github.com/panaversity/learn-mcp) |
| 2 | **Build AI Workers for enterprises.** | Claude Managed Agents | [Build and Sell Self Improving AI Workers: The CCDV-F Bootcamp Part II](https://github.com/panaversity/learn-self-improving-workers) |
| 3 | **Build your own AI-native services company.** | Cloudflare and Pi Durable | [The AI-Native Founders Academy: Build a Universal AI Application, Become an FDE or a One-Person Unicorn](https://github.com/panaversity/learn-ai-native-startup) |

**Going further on track 3, and joining tracks 2 and 3:** bootcamp 5 makes the Academy's worker ambient and free of any one model, bootcamp 6 shows that a worker on Claude runtimes and one on an open stack are mostly the same bricks, and bootcamp 7 takes it into the physical world. You are on track 3, going further: this bootcamp is the Academy's Part II.

**Where you came from and where you go next.** You arrive from bootcamp 4, [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup), with its fork beside this one, or from bootcamp 3 with the book's Labs 33 and 34. Next comes bootcamp 6, [Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers), which starts from your step 19 (see [The Academy path](#the-academy-path-four-parts-one-company)).

## License

[MIT](LICENSE)
