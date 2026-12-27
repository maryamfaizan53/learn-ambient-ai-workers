# The always-on shift: Claude Duet, OpenAI Dots and what you build

Read this before step 1. It explains the industry trend this bootcamp answers, what the two market leaders' products do, why we call apps like them **AI Workers** (the kind of app this bootcamp builds), and which of those things you will build for Ledger Desk, which you won't, and why.

Every fact about a product on this page was read on the vendor's own page on **13 December 2026**, and the quotes in "Why we call them AI Workers" on **15 December 2026**. These products change every month: check the live pages before you rely on a fact, and record what you find, with the date, in your own `benchmarks/` records. A vendor's page is **documented** evidence, a reason to test; it is never a result ([evidence labels](benchmark-records.md#evidence-labels)).

## The trend: AI that reaches out first

Until 2026, almost every AI product waited for a prompt. You opened a chat, asked, and got an answer. In the autumn of 2026 the two largest model labs each shipped a product that works the other way round: an **always-on agent** that watches your connected apps, works in the background on its own cloud computer, sends you a brief or an alert, and asks before it does anything that matters.

- **29 September 2026.** OpenAI introduced **Dots**: "remarkably capable, always-on agents", each with its own cloud computer, first rolled out in ChatGPT to Pro and Business Premium users in eligible markets ([Introducing Dots](https://openai.com/index/introducing-dots/); [Dots for business](https://openai.com/business/dots/)).
- **21 October 2026.** Anthropic introduced **Claude Duet** as a research preview: a separate app where Claude acts as a proactive agent, for Pro, Max and Ultra plans, by waitlist, starting in the US ([Introducing Claude Duet](https://claude.com/resources/articles/claude-duet); [changelog](https://claude.com/changelog/claude-duet-research-preview)).
- **10 December 2026.** Anthropic lifted the waitlist: Duet is "out of research preview and available in more than 150 countries", on Pro, Max, Ultra and Team plans, though not yet in the EEA, the UK or Switzerland ([Work has a new rhythm with Claude Duet](https://claude.com/resources/articles/claude-duet-waitlist-lifted); [product page](https://claude.com/product/claude-duet)).

Both work the same basic way:

1. **They watch.** They check the apps you connected (mail, calendar, documents, chat) and surface what needs attention, without being asked.
2. **They keep working.** Each has its own computer and browser in the cloud, so work carries on after you close the app.
3. **They report briefly.** A morning brief, an alert, a task list, a recommendation with each decision.
4. **They follow your standing rules.** You say once what they may do without asking.
5. **They ask before what matters**, such as sending a sensitive message, paying or deleting, and a **separate checker** reviews important actions against what you asked.
6. **They hand work on**, to coding agents and other sessions.

That is the shift this bootcamp is about: **from a chat you prompt to a colleague that holds standing duties.** It is also why the book's [Chapter 9, Work That Runs Without You](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/), matters to every founder now: managing initiative is becoming an everyday skill.

## Claude Duet and OpenAI Dots, side by side

| | Claude Duet (Anthropic) | Dots (OpenAI) |
| --- | --- | --- |
| **Introduced** | 21 October 2026, research preview; out of research preview 10 December 2026 | 29 September 2026; GPT-6.1 Terra added 3 November 2026 |
| **Where it lives** | Its own app: iOS, Android, Mac and the web (claude.ai/duet), with one ongoing thread and separate channels for work streams | Inside ChatGPT (desktop, web, mobile), and in Slack and Microsoft Teams; voice calls in ChatGPT; texting "coming soon" |
| **Model** | Claude Opus by default (checked 23 December 2026) | GPT-6 Astra at launch, with GPT-6.1 Terra added; a dot can use different models for different parts of its work |
| **Its own computer** | Its own computer and browser in the cloud; you can watch the browser and take over | Its own cloud computer and browser, which you can inspect at any time |
| **Your computer** | With permission, your Chrome browser on sites you're signed in to; on a Mac, opt-in computer use or read-only access to chosen files | With permission, your laptop |
| **Working unasked** | Checks connected tools such as email and calendar, sends a morning brief, follows up on promises, keeps working after you close the app | Looks for ways to help in the background using read-only tools, and keeps working toward your goals after you close the chat |
| **Acting alone** | Standing rules: "Tell Claude once what it can do without asking" | Custom Rules: allow an action, require approval, or block it |
| **Asking first** | Before important actions such as a sensitive message, a payment or a deletion; it may not ask for a scheduled task | Built-in rules for when to ask; sensitive tasks such as changing a password stay with you; in a business workspace, admins decide which actions need approval |
| **An independent check** | "A separate safety system called a classifier" checks important actions against what you asked | Auto-review, a separate agent the dot "can't skip" |
| **Off limits** | "Trading securities or moving money between accounts", even with your approval (October announcement); designed not to see your passwords or sign-in tokens | Monitoring can pause or stop a dot's work when it detects a safety concern |
| **Seeing what it does** | A Tasks tab of active, saved and past tasks | An Activity View, including background work |
| **Memory and context** | Your Claude account's memory, skills, plugins and connectors; you can delete history or reset memory; it asks before learning your writing style | Learns your priorities and preferences from conversations, feedback and connected apps |
| **Apps it connects to** | 15,000+ connectors and plugins | Plugins for 4,000+ apps |
| **Handing work on** | Can message Claude Code sessions and projects, each checked by Auto mode | Can start and manage tasks in Codex and ChatGPT Work |
| **Plans** | Pro, Max, Ultra and Team, within the plan's usage limits; enterprises can ask for a private beta | First dot included in Pro or Business Premium "at no extra cost"; Enterprise, Edu and Healthcare by admin-enabled beta |
| **Where** | 150+ countries, not yet the EEA, the UK or Switzerland | "Eligible markets"; OpenAI's pages don't list them |

**What reviewers say.** Two independent comparisons written in October 2026, while Duet was still on a US waitlist, reached the same conclusion: the products are very alike, and the choice mostly follows the subscription you already have, your country and the apps you use ([AssistantLabs](https://assistantlabs.io/academy/guide/claude-duet-vs-dots-vs-grok-bot); [Ankit Aglawe](https://ankitaglawe.com/guides/claude-duet-vs-openai-dots)). Those are their views, and some of their facts (the waitlist, prices they report) are already out of date. Use them to decide what to test, not as results.

## Why we call them AI Workers

The main objective of this bootcamp and of [Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers) is to build **vertical AI Workers**: apps like Duet and Dots, each built for one industry's work. We call apps of this kind **AI Workers**. Their makers don't: on 15 December 2026, Anthropic's [product page](https://claude.com/product/claude-duet) called Duet "a proactive AI agent for work" that works "like a chief of staff would", and OpenAI's [announcement](https://openai.com/index/introducing-dots/) called dots "always-on agents". Our full name takes from both: **Proactive, Always-on, and Ambient Vertical AI Workers** ("proactive" is Anthropic's word, "always-on" OpenAI's, "ambient" ours), and because Duet works "like a chief of staff would", you can also call them **Digital Chiefs of Staff**. The word fits because of what they do, which both vendors describe:

| What makes it a worker | What the vendors say | Where you build it |
| --- | --- | --- |
| **A place of its own to work** | Duet "uses its own computer in the cloud"; each dot has its own cloud computer and browser, which you can open at any time | Its own browser and computer, on demand (steps 13 and 14) |
| **It acts first** | Duet "comes to you first, picks up tasks before you ask"; a dot looks for ways to help in the background, using read-only tools | Standing duties, triggers, discovery and the judgement of when to interrupt (steps 5 to 7) |
| **A responsibility, not a prompt** | A dot "can work towards your goals 24/7"; with Duet you "tell Claude once what it can do without asking" | Duties as data, each with an owner, a scope and a stop condition (steps 1 and 5) |
| **An identity on the team** | OpenAI's specialist dots "take on dedicated responsibilities within your organization", and "your company sets up each dot with its own identity, credentials, and access to the systems it needs"; you can message dots in Slack and Teams | Its own principal, address, keys and spending limits per company (step 10) |

Two limits keep the word honest. Neither is an independent employee:

- **They ask before what matters.** Duet "is designed to check with you before actions like sending a sensitive message or making a payment"; dots follow built-in and Custom Rules, keep sensitive tasks such as changing a password with you, and pass risky actions through auto-review. Your worker binds every approval to the exact revision the owner saw (step 11).
- **They still need a manager.** OpenAI's page says: "Dots can still make mistakes, so always review consequential work." Your worker reports with evidence, and you measure how well it judges when to interrupt (steps 7 and 12) before it is trusted with more.

**Personal assistant or AI Worker? Both.** The same app does either job, depending on what you connect it to and who it works for. OpenAI's own examples run from a dot checking a store's price-match policy when a TV you bought goes on sale, or flagging an apartment listing that fits your budget, to specialist dots owning a department's work; Anthropic sells Duet "for work".

| | As a personal assistant | As an AI Worker | Your Ledger Desk worker |
| --- | --- | --- | --- |
| **Works for** | You: your time, messages and schedule | A role in a company: a workflow it owns | Sunrise Bakery's books, for its owner Nadia |
| **Who sees it** | Only you | A team, through its own identity | Each person's private inbox, behind the company's tenant wall |
| **What it hands back** | Briefings, reminders and draft replies | Finished work: files, updated records, changes to review | Prepared options, drafts and one decision, with the figures behind it |

This Academy builds the **worker** side, as a vertical product sold to many companies in one industry, and keeps the assistant side where the owner meets it: the morning brief, the alert and the inbox. Many people use one of these apps both ways in a single day; that is a reason to keep a person's private assistant and a company's worker apart in your records, not to merge them.

**Vertical, not horizontal.** Duet and Dots are **horizontal**: one general app that any professional points at their own work. You build a **vertical** AI Worker: one built for a single industry's job from the start, here bookkeeping for small shops. It knows that industry's records, deadlines, payment rules and approvers (the reference day), is checked against its answer key, and is sold to that industry's companies at a price per outcome. A general app can reach the same mailbox; it doesn't arrive knowing the payroll rule, the close or who signs a supplier payment. In [Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers) you build the next vertical worker, for another industry, from the same bricks.

## What you build, and what you don't

You build the same kind of colleague, for one business and its customers, on an open stack. This table maps each function above to the part of your worker that does it and the step that builds it.

| Function in Duet and Dots | In your Ledger Desk worker | Step |
| --- | --- | --- |
| Standing rules and custom rules | **Standing duties** as data, shown back in plain words, which the owner can change, narrow, pause or cancel; standing grants per duty | 5, 11 |
| Watching connected apps | Sandbox sources as read-only MCP tools; **triggers** on a schedule and on events, each event handled once | 1, 6 |
| The morning brief | A scheduled duty run, delivered to the inbox | 6 |
| Finding work nobody assigned | **Proactive task discovery** inside the sources a duty already watches: follow-ups for the brief, and new duties only as proposals the owner accepts | 5 |
| Knowing when to speak | Alert precision and recall on labelled days, quiet hours, quiet days | 7 |
| Tasks tab, Activity View | **The inbox**: one private work list per person, in your MCP App inside Claude and ChatGPT, with WhatsApp alerts | 8 |
| Keeps working after you close the app | Commitments kept in **the business record**, reloaded after every restart | 4, 9 |
| Asks before important actions | An approval **bound to the exact revision** the owner saw, re-checked at the moment of action | 11 |
| An independent check | Code checks every option (dates, amounts, payees, the payroll rule), and `authorize` checks every action, whatever the model says | 4, 11 |
| Off-limits actions; never sees passwords | Rails: no real money, sends only to a sandbox, secrets never in a chat or a prompt, outside text is data | 10, 11, 12 |
| Memory you can delete; learns from you | Corrections with a scope, an owner and a way to delete them | 9 |
| Its model | **The model port**: two independent providers, a switch at a checkpoint, zero bytes to a provider a customer prohibits, a model league | 3, 15, 16 |
| Its own identity | **The worker's own principal and address** per company, keys in a vault no model sees, an activity record of every action, and spending limits checked before it spends | 10 |
| Its own browser; watch it and take over | **The worker's own browser** on Browser Run, fenced by an allow-list in the session, with sign-ins from the vault, every submit approved like a payment, and a take-over and hand-back loop for a one-time code | 13 |
| Its own cloud computer | **The worker's own computer**, a Linux sandbox per company that starts for a duty and stops after it, keeps its files between wakes, and has no network and no keys by default | 14 |

What the two products have that **you don't build** in this bootcamp: use of a person's own computer or Chrome, clicking through a graphical desktop, connectors already set up for you, voice, and handing work to coding agents. Connectors are a smaller gap than they look: most of theirs are built on MCP, an open standard, so your worker can use the same servers, one at a time, granted per duty. The worker's own identity, browser and computer you do build (steps 10, 13 and 14). Record these as **coverage gaps** in your product benchmark (step 17), never as failures of either system.

What **your worker has** that neither product is built for: it is a **business's product, sold to many customers**. Each customer's duties live in Ledger Desk's own records behind tenant walls (step 12). The customer can choose or forbid a model provider, and you can prove that a forbidden one received nothing (step 15). You choose models on cost per accepted task, not on one lab's line-up (step 16), and you price the workload so a busy month can't eat your margin (step 18). And it reaches the owner where Ledger Desk already works, inside Claude, ChatGPT and WhatsApp.

## How they run, and how yours runs

Duet and Dots each keep **a computer that waits**: Anthropic says Duet "uses its own computer in the cloud", and OpenAI says each dot has its own cloud computer and browser. That is what lets them click through any website, run long browser sessions and pick up where they stopped. Neither vendor publishes how those computers are built. Some third-party write-ups say Duet runs a container or virtual machine per account and Dots a virtual machine per dot; treat that as their claim, not a fact.

Your Ledger Desk worker is **serverless: a worker that wakes**. Nothing runs between events. A schedule (a Cron Trigger) or a source event (a message on a Queue) wakes a Worker; a Workflow carries a duty run through its steps, sleeps while it waits for a reply or an approval, and resumes; Pi Durable keeps the run's session in a Durable Object; and the commitments live in the business record in Neon. When the work is done, it sleeps again.

| | Duet and Dots | Your Ledger Desk worker |
| --- | --- | --- |
| **What runs** | Its own cloud computer and browser, per person or per dot | Cloudflare Workers, Queues, Workflows and Durable Objects, woken by schedules and events; a browser session and a sandbox started for a duty run and stopped after it |
| **Between events** | The computer is there, ready | Nothing runs; the duties and pending work wait in Neon |
| **Where state lives** | On the vendor's computer and in your account's memory | In the business record (Neon, row-level security per customer); the runtime session in a Durable Object |
| **What it costs you** | Your plan, within its usage limits | Per request, per model call and per stored row, so a quiet customer costs little and a busy month shows in step 18's price |
| **What it can reach** | Any website, through its browser | Typed MCP tools and the sources you wire in, plus the sites on each duty's allow-list through its own browser (step 13) |
| **One customer per** | Person or dot | Tenant: one deployment serves many customers behind tenant walls |

The trade is deliberate. Your worker has a browser and a computer too (steps 13 and 14), but **on demand**: they start for a duty run and stop after it, the computer keeps its files rather than its machine, and a long job is split into Workflow steps rather than run in one go. In return, idle customers cost almost nothing, every wake is an event you can log, deduplicate and replay, and nothing holds a customer's work in memory that the record can't rebuild. That is the shape of a product sold to many businesses, not an assistant for one person. [Serverless or always on](serverless-vs-always-on.md) compares the two designs in full, with what each costs for a Ledger Desk shop.

## How the bootcamp uses them

- **Claude Duet is the reference product** for the product benchmark (step 2 and step 17): the bar a buyer will compare your worker with.
- **Dots is the optional second reference.** If you can use it, record it in the same way, under the same evidence labels.
- **You never connect either to your own mail, calendar or bank** for this bootcamp. If you can use one, you give it a test account loaded with the reference day's synthetic data (step 0, check 5).
- **If you can't use either** (your plan or your country), record "unavailable" with the reason. You can still pass every step.

---

[Back to the README](../README.md) · [The ambient worker](ambient-worker.md) · [Sources and versions](sources-and-versions.md) · [Benchmark records](benchmark-records.md)
