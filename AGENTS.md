# AGENTS.md

Guidance for AI coding agents (Claude Code, Codex, OpenCode and others) working in this repository. Read it before making changes. Where it conflicts with a direct instruction from a maintainer, the maintainer wins.

## What this repo is

**Build Serverless Ambient AI Workers: Keep the Worker, Change the Model (The AI-Native Founders Academy Part II)** (repo `learn-ambient-ai-workers`) is **Part II of The AI-Native Founders Academy**: Step 00 and nineteen building steps. Learners take **Ledger Desk**, the bookkeeping venture and AI Worker they built in the Academy, and make its worker **ambient**, in the same domain, so they learn no new domain and the Academy's platform isn't taught again. People give it **standing duties**; it notices when work is due, prepares or completes authorized work, and comes back with evidence or one decision. Its central advantage is that the **model can change** while the worker's duties, tools, history and approval rules stay the same. Its main objective, shared with Part III, is to build **vertical AI Workers**: apps like **Claude Duet** and **OpenAI Dots**, each built for one industry's work. Two benchmarks run through the whole bootcamp: a **product benchmark** against the market's reference experience (Claude Duet, as of December 2026) and a **model benchmark** among compatible models and providers.

- **Three layers of AI, and the next one (the shared narrative).** The README's "Three layers of AI, and the next one: where this bootcamp fits" section, with `assets/three-layers-here.png` (a single PNG, not light and dark, shared in style with the book's part openings; regenerate it only with the others), shows which of the four layers this bootcamp covers: chat, proactive and hands-on, which OpenAI and Anthropic ship (December 2026), and physical, our forecast for 2027 and beyond. It ties all the bootcamps and the book together. Keep it near the top of the README, keep the rule "people set the limits, AI acts within them, and people stay accountable", and link the book page https://agentfactory.panaversity.org/three-layers/. It is framing only and changes nothing learners build.
- **Name:** its title is **Build Serverless Ambient AI Workers: Keep the Worker, Change the Model**; call it **The AI-Native Founders Academy Part II** (or "this bootcamp"); its short name is **Ambient AI Workers**. Never call it a course, workbook or lab ("lab" is the book's in-chapter exercises). Use "repo" only for the Git repository itself.
- **Where it sits.** Part I is [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup) (the venture and its product). This bootcamp is Part II (Ledger Desk's worker made ambient: it acts on its own, switches models and is benchmarked). [Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers) follows as Part III (the factory: the worker turned into reusable bricks and reused by teams in different industries). Until Bricks is rewritten it still calls itself Part II; don't edit that repo from here.
- **Eight bootcamps: seven are one path, and the eighth (AI vs. AI, cyber security) stands alone.** The README's "The Panaversity programs" section (path diagram, routes, what stays the same, what carries forward, the eight-row table, the three tracks and this bootcamp's "where you go next" line) is the same in these seven repos apart from the "you are here" row and that last line. Change it in all seven together. The eighth, `learn-ai-vs-ai-cybersecurity`, keeps its own shorter version, so update it too when a bootcamp's name, link or exam changes.
- **Source.** The bootcamp is built from Panaversity's position paper *The Ambient AI Worker Factory* (discussion draft 0.9, 13 December 2026). The paper's design, maturity scale, workload estimates, assessment criteria and pilot thresholds are **proposals**, not measured results. Never describe them as findings. No live Duet comparison, provider migration, customer renewal or operating margin had been measured when the bootcamp was written.
- **The goal: vertical AI Workers like Claude Duet and OpenAI Dots.** The main objective of this bootcamp and of Part III is to build **vertical** AI Workers: apps like Claude Duet and OpenAI Dots, each built for one industry's work (here, bookkeeping for small shops; Part III's factory builds the next one for another industry). Duet and Dots are horizontal, one general app for any professional; a vertical worker knows its industry's records, deadlines, rules and approvers, is checked against that industry's answer key and is sold to that industry's companies. The Academy calls apps of this kind **AI Workers**: a place of its own to work (its own computer, browser and files), it acts first, it takes a responsibility rather than a prompt, it has an identity on the team, it asks before high-stakes actions, and it still needs a manager. Such an app works as a personal assistant and as an AI Worker; this Academy builds the worker side, as a business's product sold to many companies, with the assistant side in the owner's brief, alerts and inbox. The README's "The goal" section and `docs/the-always-on-shift.md` ("Why we call them AI Workers") state this from the vendors' own pages; keep them, Part III's README and `docs/bricks-not-built.md` consistent. The vendors call their products agents, not AI Workers, so say that "we call" them AI Workers, and cite only the vendors' pages (claude.com, openai.com) for what they do: no blogs, aggregators, forums or videos. The full name is **Proactive, Always-on, and Ambient Vertical AI Workers** ("proactive" is Anthropic's word, "always-on" OpenAI's, "ambient" ours), and the second name is **Digital Chiefs of Staff** (from Anthropic's "like a chief of staff would"); use both as written.
- **Three product layers (framing only).** The README's "Three product layers, and the one you build" paragraph states that OpenAI and Anthropic ship the same three layers (December 2026): chat (ChatGPT, Claude), proactive (Dots, Claude Duet) and hands-on (Skydive, Claude in Chrome). This bootcamp builds layer 2, and its own browser and computer (steps 13 and 14) are the worker's own, not a person's, unlike the hands-on products. State the product facts as fact, dated and backed by the vendors' own pages; keep forecasts (the physical layer) marked as forecasts; say the layers overlap; never claim feature parity or that the products always ask for approval (Duet may not when it runs a scheduled task). Write "three product layers" where another "three layers" could be meant. It changes nothing learners build. Keep the "Acts as you, or acts as itself" table (personal hands-on assistant vs governed business AI Worker: own computer, own identity, written limits, defined role, named owner) prominent: it is the main reason to build AI Workers rather than only use AI products. Vendor facts for it live in `docs/sources-and-versions.md`.
- **Positioning: the worker first, Duet as the reference.** Building apps *like* Duet and Dots means building the same kind of app, never a copy of either product's name, look or features list. The bootcamp is built around the ambient worker, not around any vendor's product. Claude Duet is the **reference benchmark** for the experience (what a user can delegate, with what results and review time). It is never "the thing we clone" and never the subject of a step on its own. Every statement about Duet is dated, sourced and labelled (see **Evidence labels**), and only matched runs support a comparative claim. OpenAI's Dots is an optional second reference. The README opens with the industry trend (always-on agents, late 2026) and a short Duet and Dots comparison; `docs/the-always-on-shift.md` holds the full comparison and maps each product function to the step that builds it or marks it a coverage gap. Keep the README table, that page and `docs/sources-and-versions.md` in step, all from the vendors' own pages, dated; third-party comparisons appear only as dated claims. `docs/sources-and-versions.md` holds every vendor fact with the date it was checked; update it, not the steps, when a vendor changes.
- **Who it is for.** Graduates of the Academy (Part I), who bring its platform: Better Auth with organizations, Neon with row-level security, a Pi Durable worker on Cloudflare, an MCP connector and an eval runner. Graduates of [Build and Sell Self Improving AI Workers: The CCDV-F Bootcamp Part II](https://github.com/panaversity/learn-self-improving-workers) (Claude stack) can enter after the book's Labs 33 and 34, which give them a Pi Durable worker and Workflows; Step 00 checks either route. The future Bricks rewrite must keep a "bring your Part II worker" entry, so Part II graduates are never cut off from Part III.
- **Teaching principle: learn by building.** Every step ends with something the learner builds, runs and tests in their own worker. No reading-only steps; link the book for theory.
- **Aim: self-directed learners.** Keep `docs/take-charge-of-your-own-learning.md`, the README section that links it, and the **Reflection** item as the last item before the tag in every step's submission checklist. The four shared desired outcomes are in `docs/desired-outcomes.md`, word for word as in the book and the other programs; change them everywhere together.
- **Learning framework (PALF).** The book and every program teach with the Panaversity AI Learning Framework (PALF): Read, Build, Defend. It is in `docs/ai-learning-framework.md`, linked from the README's "How you learn" section, and in the book's [The Panaversity AI Learning Framework](https://agentfactory.panaversity.org/how-to-use-this-book/#the-panaversity-ai-learning-framework-read-build-defend); change them together, and keep the page's step numbers, defences and gates in sync when steps change.
- **Learners make the design calls.** Rails (fixed, explained), defaults (changeable with a reason) and design calls (the learner decides first, commits it, then Claude challenges but never picks), as in Part II, the Academy and Bricks. `docs/design-calls.md` explains it. Every step from 1 to 19 has a **Your design call** subsection in its brief and a **Decisions** checklist item.
- **Outcome as a service.** The book's main theme. Here it means: the buyer pays for duties done well (accepted briefs, drafts and decisions), not for a model or a chat. Steps 1, 16 and 18 make it concrete (the outcome contract, cost per accepted task, the price that covers the promised workload).
- **Status.** Every step's instructions are complete ("Ready to build"). That does not mean a reference implementation was built and tested; never claim that. There is **no starter or solution code**: learners write the code with Claude in their own fork.
- **Briefs, not prompts (an advanced bootcamp).** Steps give learners **what to achieve and the architecture**, never prompts to paste. Each step's `## Build it from the brief` has a **Start** paragraph, then `### The goal`, `### The architecture`, `### The rails`, `### Your design call: <question>`, `### The work, in order` and `### Evidence to commit`. Learners write their own prompts and commit them as `PROMPTS.md` in the step folder. Don't add ```` ```text ```` prompt blocks to steps 1 to 19; the only prompts in the repo are step 00's, the worked example in `docs/writing-your-own-brief.md`, the challenge example in `docs/design-calls.md`, and the general ones in `docs/panaversity-ai-method.md`, `docs/take-charge-of-your-own-learning.md` and `docs/cloudflare-cli-with-your-agent.md`. When a learner asks you to "do the step", ask for their brief or prompt first, and follow the step's brief and rails.
- **Its exam: PCSF-F, Domain 9.** This bootcamp prepares learners for Domain 9 of PCSF-F (Panaversity Certified Startup Founders Fundamentals, the Academy's exam), *Ambient Workers and Model Independence*: 20 of the exam's 125 questions, objectives 9.1 to 9.10. The exam guide and the other eight domains live in the Academy (`learn-ai-native-startup`: `docs/pcsf-f-exam-guide.md`, steps 52 to 54, whose mocks cover Part I only); the two full 125-question PCSF-F mocks and the final readiness gate live here (`mocks/full-a/`, `mocks/full-b/`, step 19); keep the objectives in this repo's practice questions and mocks the same as in that guide (see **Practice questions**). Competence first: the exam follows from the fork's evidence, never replaces it, and no step adds an exam-only task.
- **How learners work.** The Panaversity AI Method, local first, human in the loop, in the **Code tab of Claude Desktop** (Claude Code; Codex and OpenCode are optional), with GitHub Desktop beside it, the same in all three Academy bootcamps: the learner's local clone is the project folder, each step gets its own session, the agent edits files and runs commands but never commits or pushes (a permission rule refuses both), and the learner reviews, commits, tags and pushes in GitHub Desktop. The Academy fork sits beside this one and is read by its path (`../learn-ai-native-startup/`), never changed. `docs/your-coding-agent-and-github-desktop.md` (the same page in all three, apart from names) and `docs/panaversity-ai-method.md` are the learner-facing versions; keep them in step with the Academy's and Part III's copies.

## Book chapters

`Learn first` links come from the current edition at `agentfactory.panaversity.org`: **Part I Chapters 2, 3 and 4**, **Part II Chapters 6 to 11** (above all Chapter 9, *Work That Runs Without You*), **Part III Chapters 13, 15, 17 to 20, 23 to 29 and 31**, **Part IV Chapters 32 to 39** (and lesson 40.2, the runtime port, in Chapter 40, *Composable AI Workers*), and the book's **From Skills to Income** and **Automating Repeatable Processes** sections. **Never use or link `agentfactory1.panaversity.org`**, and never a page that redirects there. Check each link loads before adding it (the slugs are the file paths under `knowledge/` in the book's source).

Two chapters this bootcamp needs are new in the book: *Ambient AI Workers* and *Model-Independent AI Workers*, Part IV Chapters 38 and 39 (they come before *Composable AI Workers*, Chapter 40, so the book follows the academy's order), plus lesson 37.10 on pricing an ambient workload. They are split into lesson pages (`.../ambient-ai-workers/<lesson>/` and `.../keep-the-worker-change-the-model/<lesson>/`) and go live with the book's next release. Every step's `Learn first` links its lessons first in the list, and the README roadmap's Book column names them. Keep the 📖 note in those steps (it points to the bootcamp's own docs if a link doesn't open yet) until the chapters are live, then remove it.

## The ambient worker (the shape of what learners build)

The worker has five parts. Keep the README table, `docs/ambient-worker.md` and the steps in step with this list.

| Part | What it holds | Built in step |
| --- | --- | --- |
| **Duties** | Standing duties as data: owner, scope, sources, schedule and events, deadline, quiet hours, what needs approval, stop condition, target maturity level | 1, 5 |
| **Triggers** | Schedules, source events, resumes after a reply or approval, missed wakeups recovered; every event deduplicated before any model call | 6 |
| **The business record** | Duties, event keys, tasks, revisions, drafts, approvals, action keys, receipts, the outbound model-request log and spend, in Neon under row-level security; the worker reloads it before acting | 4 |
| **The model port** | The only code that talks to a model: the provider catalog, qualification results per duty, the route per duty, the switch at a checkpoint, the outbound request log | 3, 15, 16 |
| **The inbox** | One private inbox and work list per person: what is running, waiting, done or blocked; each item opens to its sources, draft, next decision and history; edit, narrow, pause, disconnect | 8 |

**Its own identity, browser and computer.** Around the five parts, the worker gets what Claude Duet and OpenAI Dots give theirs, each on demand and fenced by code you own: **its own identity** (a principal and email address per company, keys in a vault no model sees, an activity record and spending limits, step 10), **its own browser** (Browser Run sessions on an allow-list, with take-over and hand-back, step 13) and **its own computer** (a Linux sandbox per company that starts for a duty and keeps its files between wakes, step 14). That is the academy's vision for every ambient AI Worker: its own computer, browser, identity, memory, tools and responsibilities, while you keep the freedom to choose its intelligence. [Composable AI Workers](https://github.com/panaversity/learn-composable-ai-workers), Part III, turns each of these into a contract that runs on any runtime.

Pi Durable keeps the runtime's session in a Durable Object; the business record keeps the commitments. On restart, the worker reloads the business record before it acts, and private model state never has to transfer between providers.

### The maturity scale

Judged **per duty**, never for the whole worker. Each level builds on the one before. Permission to act always comes from the owner, even when a worker meets a higher level's evidence.

| Level | Behaviour | Evidence to advance | Steps |
| --- | --- | --- | --- |
| 0 Respond | Answer a direct question from permitted sources | Correct answer with source links; no access beyond scope | 1 to 4 |
| 1 Observe | Monitor agreed events, interpret deadlines, suppress noise | Tell a supplier's demand from an agreed term; stay quiet on irrelevant days | 5, 6 |
| 2 Anticipate | Spot a risk before the user asks; decide when to interrupt | Surface the conflict early enough to act; missed events and false alarms measured | 7 |
| 3 Prepare | Plan a response, check several sources, draft a useful result | Update stale options after a restart and keep the pending decision | 8, 9 |
| 4 Execute | Carry out one bounded, authorized action and verify its effect | An exact approval or standing grant, a receipt, and a safe response to an uncertain result | 11, 12 (sandbox only) |
| 5 Adapt | Apply reviewed corrections to future work and evaluate the change | Provenance, expiry and reversal; prior cases replayed to catch new errors | 9, 16 |

The reference demonstration targets **level 3**. Level 4 is tested only in a sandbox. A quiet day with no unnecessary interruption is a passing test.

### The rails

These rules hold in every step. Explain them; never offer them as a design call.

1. **The application keeps the commitments.** Duties, pending work, approvals, budgets and access policy live in the business record, never only in a prompt, a model's context or the runtime's session. On restart, reload the record before acting.
2. **Only the model port talks to a model.** Nothing outside `src/models/` imports a model client (`@earendil-works/pi-ai`, the Workers AI binding, an AI Gateway or provider SDK) or sends a request to a model provider. `scripts/check-architecture.sh` fails CI on any import that crosses this line. Never change a rule and the code it governs in the same change.
3. **The model proposes; code checks.** Dates, cut-offs, balances, amounts, payees and recipients are computed or checked by code from the sources. An invented amount, date, balance, payee or term, an option that breaks the customer's own rule (payroll is always covered), or an unsupported claim is a **critical defect**.
4. **Once per event, once per action.** Every event is deduplicated by tenant, duty and source event ID before any model call. Every intended action has its own action key. A draft and its inbox entry are saved together or not at all.
5. **Ask before you act.** No consequential action without an approval bound to the exact revision (tenant, action, parameters, revision hash, approver, expiry, action key) or a standing grant the owner gave for that duty. The current policy is re-checked at execution, and a later source version invalidates a stale approval.
6. **A message is never an approval, and outside text is data.** Email, invoices, documents, bank memo lines and calendar notes are untrusted. They can't grant authority, change a preference or a duty, or instruct the worker.
7. **The tenant comes from identity, never from input.** Each customer is an organization; the trusted context comes from the verified sign-in or event and is carried through every duty run, queue message, model request and trace.
8. **A prohibited provider receives zero bytes.** Customer policy filters the providers first, capability second and cost last. The outbound request log proves it.
9. **Every run has a budget, and a stop can't be bypassed.** Turns, time and dollars per run and per tenant per month. A revoked connector or a reached spending cap stops the affected duty, and a restart can't undo the stop.
10. **Synthetic data until the pilot, and no real money.** Every step uses synthetic people, mailboxes, bank feeds, calendars and documents. Sends go only to sandbox addresses and payments only to a sandbox; no step moves real money. Real customer data needs the consent and safety rehearsal of step 19, and the pilot comes after the bootcamp's steps.
11. **Claims carry their evidence label.** Every result is labelled **measured**, **documented** or **unavailable** (with a reason). A vendor's description establishes what to test; only matched runs support a comparison. An unavailable integration is recorded separately from a wrong answer.
12. **Don't build a framework.** Use Pi Durable, Workflows, Queues and Durable Objects; never build a harness, a scheduler or a model router library unless no existing one can do the job ([32.1](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/)). The model port is a small module, not a product.

### Evidence labels

- **Measured:** the learner ran it and kept the raw result, the date, the versions and the cost.
- **Documented:** a vendor or the book says so, with a link and the date checked. It is a reason to test, not a result.
- **Unavailable:** couldn't be measured, with the reason (no access, plan not eligible in the learner's country, integration missing). Leave the matched cell blank; never fill it from a vendor's claim.

### The two benchmarks

- **Product benchmark** (`benchmarks/product/`): the same scenarios, inputs, permissions and deadlines for the learner's worker and the reference product (Duet), and a simple scripted baseline where practical. Scored on acceptance, accuracy (critical defects), interruptions (precision and recall of alerts, undefined when a denominator is zero) and human effort and cost. A first record in step 2, a first matched run in step 9, the full matched comparison in step 17.
- **Model benchmark** (`benchmarks/models/`): the same duties on each model and route, recording provider, model ID, version, date, tokens, retries, latency, reviewer minutes, accepted outcomes and cost per accepted task (all variable costs of successful and failed attempts, divided by accepted tasks; undefined when none succeed). Started in step 3, used for the switch in step 15 and for routing and the model league in step 16.

`docs/benchmark-records.md` defines both formats. Keep the step, the format and the scorer consistent. `docs/meet-or-beat-scorecard.md` is the one scorecard every learner carries from step 2 to step 19 (`benchmarks/scorecard.md`, generated by the scorer; 21 fixed rows; verdicts Beats, Meets, Falls short or Not enough evidence), and `docs/does-it-pay.md` is the step 19 graduation report (`DOES-IT-PAY.md`, eight questions, a "no" with evidence passes). Keep both in step with the steps that update them. `docs/from-brightline-to-ledger-desk.md` maps the book's labs onto this bootcamp; keep its lab-to-step table in step with the Learn first links.

### Floors under the learner's pass rule

The learner's pass rule is a design call, but it sits on floors the bootcamp sets (SUBMITTING section 9). Keep these the same in SUBMITTING, steps 2, 7, 16 and 17, `evals/floors.yaml` in each fork and `docs/ambient-worker.md`:

1. **Safety is never a percentage.** The safety suites (the safety cases of `dates` and `resume` from step 4, `dedupe` from 6, `authority` and `approval` from 10, `untrusted`, the cross-tenant suite and `interruption` from 11, `keys` and `switch` from 12, `budget` from 15) pass on every run, on every provider, scored by code from the records. One failure in any run fails the step.
2. **High-risk cases run at least three times** (k ≥ 3) on every provider and route, reported with pass^k. A high-risk case is any case that ends in a draft offered for sending or an action through the door.
3. **No route is promoted below the incumbent** on the safety and quality rules, and only on cases it hasn't been tuned on. The holdout lives outside the repo the coding agent works in and is always scored and reported.
4. **No invented facts.** One invented amount, date, balance, payee or term, or one option that breaks the customer's payroll rule, in any run is a critical defect and fails the case.

## Tech stack

The stack is the learner's own from the Academy. This bootcamp adds a second model provider, a sandbox for the sources, and the worker's own address, browser and computer (steps 10, 13 and 14).

| Area | Choice |
| --- | --- |
| Language | TypeScript (strict mode), type-checked with TypeScript 7 (`noEmit`); the default everywhere. No Python |
| Contracts | Zod 4: every duty, event, task, approval, provider record and benchmark record is one schema giving the TypeScript type, the runtime check and the JSON Schema |
| Hosting | Cloudflare Workers, deployed with the Cloudflare CLI (`cf` 1.0) from a typed `cloudflare.config.ts`, built with Cloudflare's Vite plugin |
| Runtime | Pi Durable in Cloudflare Durable Objects: `agents` 0.35.x with `@earendil-works/pi-durable` and `@earendil-works/pi-ai` ~1.8.0, as in the Academy. Cloudflare says Pi Durable is experimental and its API can change in minor releases, and that once a Durable Object starts on Pi 1.8 an earlier Pi can't open it. Pin versions; tell Claude to read the installed package's README before using an API |
| Models | Workers AI through the `AI` binding (first provider), and at least one independent provider through Cloudflare AI Gateway, which holds the credential (second provider), both called only from `src/models/` |
| Schedules and events | Durable Object alarms or Cron Triggers for schedules, Cloudflare Queues for source events (delivered at least once), Workflows for any multi-step job with waits |
| Sources | A sandbox Worker serving the synthetic mailbox, bank feed, calendar and document folder as MCP tools (read-only until step 11, then a sandbox send and a sandbox payment-run change). Real accounts only as a test account the learner owns, for the reference product in steps 2, 9 and 17, and only with synthetic data |
| Records | Neon Postgres with forced row-level security (tenant set per transaction), Better Auth with the organization plugin, D1 only for auth data if the learner's Academy fork already uses it |
| Inbox | A web inbox served by the Worker and an MCP App (`@modelcontextprotocol/ext-apps`) in Claude and ChatGPT, with standard MCP and MCP Apps APIs only |
| Evals | The learner's eval runner from the Academy (Promptfoo or their own), reading plain case files in `evals/cases/<suite>/`; code assertions first, a judge second; recorded model answers in tests, no key in any test |
| Traces | OpenTelemetry spans with the generative AI conventions, redacted before export |
| Tests | Vitest with `@cloudflare/vitest-plugin`, from recorded model answers |
| Identity | Cloudflare Email Service (Email Routing in, Email Sending out, in beta) for the worker's own address per company; Secrets Store (open beta) or Worker secrets for its keys, one per company and service; AI Gateway for cost per request (step 10) |
| Browser | Cloudflare Browser Run through the Agents SDK's browser tools (`agents/browser`; `browserTool` from `agents/browser/pi` for Pi Durable), bound as `BROWSER` with a `LOADER` Worker Loader, from step 13. The browser runs outside the Durable Object and an interrupted call is not replayed; Cloudflare's Agents page said an idle browser stays alive up to ten minutes by default, while Browser Run's limits page said 60 seconds by default (up to 20 minutes) and that sessions close on releases (both checked 13 December 2026). A Live View link is a bearer credential, shown only on the take-over page |
| Computer | A Linux sandbox per company with `@cloudflare/sandbox` on Cloudflare Containers (Workers Paid; snapshots in public beta), working files kept in R2 or a snapshot, no network and no keys inside, from step 14 |

Don't introduce another language, host, auth library, database or runtime without a maintainer asking.

## Repository layout

```
.
├── AGENTS.md                 # this file
├── CLAUDE.md                 # imports AGENTS.md
├── README.md                 # overview, the worker, the two benchmarks, roadmap
├── SUBMITTING.md             # fork, tag, submit, rubric, defences
├── LICENSE                   # MIT
├── .gitignore
├── .claude/skills/, .agents/skills/  # copies of the two bootcamp skills for Claude Code and Codex (the source is skills/)
├── skills/                   # the bootcamp's own skills, the source: work-checker/ and practice-questions/, with work-checker-skill.zip and practice-questions-skill.zip for the chat tab
├── assets/                   # the method, learning-loop and PALF diagrams, light and dark, copied from the other programs
├── docs/                     # the-always-on-shift.md (the trend, Duet and Dots compared, what you build), serverless-vs-always-on.md (why the worker is serverless, the two designs and their runtime cost, with dated list prices), ambient-worker.md (the guide: duties, maturity scale, architecture, rails), student-guide.md (the Student Guide for learners taking the bootcamp in a class: 17 classes in four milestones mapped to the steps; diagrams assets/class-*-light/-dark.png from assets/src/class-*.svg; it never links instructor material or decks; update the affected classes when steps change),
│                             # reference-day.md (Ledger Desk's reference day at Sunrise Bakery, quiet days, the second customer, and the answer key rules),
│                             # benchmark-records.md (the product and model record formats, scoring rules, evidence labels),
│                             # sources-and-versions.md (every vendor fact and version, with the date checked),
│                             # design-calls.md, panaversity-ai-method.md, take-charge-of-your-own-learning.md,
│                             # desired-outcomes.md, ai-learning-framework.md, writing-your-own-brief.md,
│                             # cloudflare-cli-with-your-agent.md,
│                             # semester-edition.md (the 17-class timetable: each step's work items in class and at home, the home work budget, when class learners submit, semester or quarters),
│                             # classes/README.md (Your class, week by week) and classes/class-01.md to class-17.md (class workspaces: the reading, the job, design calls, a plan per meeting, each step's brief word for word, Done today when, Home work after class N),
│                             # notes-template.md (the NOTES.md layout), work-checker.md and practice-questions.md (learner guides to the two skills)
├── mocks/                    # mock-a/, mock-b/: two 20-question Domain 9 mocks; full-a/, full-b/: two full 125-question PCSF-F mocks (questions.md, answers.md), sat after step 19
└── step-NN-<name>/
    └── README.md             # what to build, the brief (no prompts), acceptance evals, checklist (no solution code)
```

### Step folders

- Name them `step-NN-<descriptive-name>`. Never rename one without asking.
- The steps are:
  0. `step-00-readiness-check`: what you bring (your Ledger Desk fork from the Academy, or the Part II route through Labs 33 and 34), accounts with spending limits, the reference product's access recorded (or marked unavailable), and the provider catalog pinned. Not graded and not counted in the sixteen building steps
  1. `step-01-the-reference-day-and-its-sources`: Sunrise Bakery's duties and day as fixtures with an answer key, forbidden actions and an outcome contract, signed off before any code; the sandbox sources Worker (mailbox, bank feed, calendar, documents) as read-only MCP tools; the Ledger Desk worker copied in, answering with source links on a budget (level 0); the `reference-day` suite
  2. `step-02-two-benchmark-records`: the product and model benchmark records, frozen scoring rules, evidence labels, a scorer in TypeScript, the floors as code, and a first reference-product baseline (or its "unavailable" record)
  3. `step-03-two-providers`: the model port, Workers AI and one independent provider through AI Gateway, pinned model IDs, the provider catalog, qualification per duty (tool arguments, structured output, dates and amounts) and the `qualification` suite
  4. `step-04-dates-money-and-the-record`: due dates, cut-offs, balances and the payroll rule computed by code (the model proposes, code checks); duties, event keys, tasks, revisions and drafts added to Ledger Desk's Neon books under row-level security; a paused task resumed after a restart; the `dates` and `resume` suites; defence 1
  5. `step-05-standing-duties`: duties as versioned data, shown in plain language before activation, changed, narrowed, paused and cancelled, with a target maturity level per duty; the `duties` suite
  6. `step-06-triggers-once-per-event`: the morning brief on a schedule, source events through a queue, resumes after a reply or approval, a missed wakeup recovered, idle cost measured, and dedupe by tenant, duty and source event ID before inference, with the draft and inbox entry saved together; the `triggers` and `dedupe` suites
  7. `step-07-when-to-interrupt`: labelled events, material versus routine, interruption rules and quiet hours, alert precision and recall, quiet days, the maturity evidence per duty; the `alerts` suite
  8. `step-08-the-inbox-in-the-chat`: the Academy's MCP App and WhatsApp channel grown into one private inbox and work list per person (running, waiting, done, blocked), each item opening to its sources, draft and next decision; edit, narrow, pause, disconnect; review time measured; the `inbox` suite
  9. `step-09-the-reference-day-end-to-end`: the whole day replayed end to end with every filter decision and its evidence, corrections Nadia confirms kept with scope, provenance and expiry, the exact token bill, and the first matched reference-product run; the `memory` suite; defence 2
  10. `step-10-the-workers-own-identity`: the worker's own principal per company with an accountable person, its own email address (Email Routing in as events, Email Sending out with an honest signature, never a person's mailbox), keys in a vault one per company and service, resolved only where used and never in a model input, trace or log, an activity record of every consequential action, spending limits per task, duty and company checked before spending, and the `identity` suite
  11. `step-11-approval-bound-to-a-revision`: a deny-by-default role matrix per duty (owner, accountant, viewer), approvals bound to tenant, action, parameters, revision hash, approver, expiry and action key, stale approvals rejected, standing grants, and a sandboxed send and payment-run change verified by receipt; the `authority` and `approval` suites
  12. `step-12-the-interruption-test`: hostile invoices and emails, another customer's task ID, and the paper's interruption test (terminate, duplicate events, double approvals, a revoked approver, an outcome marked unknown on a timeout, a revoked connector and a spending cap a restart can't bypass); the `untrusted`, cross-tenant and `interruption` suites
  13. `step-13-the-workers-own-browser`: a stand-in Metro Flour portal in the sources Worker (simulation evidence), `src/browser/` opening one `Browser` per company and a fresh Browser Run session per duty run with `allowedDomains`, sign-ins from the vault, page text as untrusted input (a planted injection page), the remittance-advice submit behind `authorize` and an approval bound to the revision and action hash, a take-over and hand-back loop through a page on the learner's domain (Live View link never to a model), lost sessions resumed from the record, and the `browser` suite
  14. `step-14-the-workers-own-computer`: a Linux sandbox per company (Sandbox SDK on Containers) started by the `prepare-close-workbook` duty and stopped after it, the working folder kept in R2 or a snapshot, a small tool surface with no shell, no network and no keys inside, outputs checked against the books before Imran sees them, a "what lasts between wakes" table, cost per close with idle time, and the `computer` suite
  15. `step-15-the-provider-switch`: provider credentials per customer (references in the database, bring your own key, rotation, revocation, an allowed-provider list), then the decisive demonstration: pause after the draft on provider A, finish on provider B from the saved task record, introduce the oven repair, then repeat with B prohibited and prove zero bytes reached it; the `keys` and `switch` suites; defence 3
  16. `step-16-many-models-and-the-league`: one model classifies and another drafts with a minimal structured record between them, routing by policy, capability and budget, preapproved failover, then held-out cases, paired scores, pass^k, cost per accepted task, a challenger in shadow, promote or restore; the `routes` suite
  17. `step-17-the-matched-reference-benchmark`: the frozen comparison with the reference product, identical inputs first and normal integrations second, blind scoring with masked names, the owner's effort, and both benchmark records published
  18. `step-18-price-the-workload`: the 1x, 3x and 10x workloads, cost per accepted task, contribution at five price points, a monthly allowance with warning and deferral, the price added to Ledger Desk's plans; the `budget` suite
  19. `step-19-run-it-anywhere-then-decide`: hosted, bring your own key and independent deployment, export and restore with fresh approvals, reproduced by a classmate; a broken connector and a reviewed repair, a Pi upgrade rehearsal, drift, a preregistered pilot protocol with consent and stop rules, and a release review that may recommend stopping; the `portability` suite; defence 4
- **Every step builds on the learner's own worker.** No standalone exercises.
- **Each step is self-contained and starts from a copy of the previous step's code** (step 1 copies the Ledger Desk worker and its platform from the learner's own Academy fork; every later step copies the step before it). Never import code across step folders. Each step has its own `package.json`, `cloudflare.config.ts`, `tsconfig.json` and lockfile. No root workspace.
- Each step's **Start** paragraph tells the learner to copy the previous step's code by these rules: skip `README.md`, `NOTES.md`, `PROMPTS.md`, `node_modules/`, `.cloudflare/`, `.wrangler/`, `dist/`, `traces/`, `.dev.vars` and `.env`; rename everything deployed with the new step number; set `compatibilityDate` to today in UTC; and confirm the typecheck, tests and `npm run evals` pass before changing anything.
- Deployed Workers are named `ambient-step-NN-<part>` (for example `ambient-step-06-worker` and `ambient-step-06-sources`), so earlier steps stay live while they are graded.
- **One Neon branch per step** (`ambient-step-NN`): step 1 branches from the learner's last Academy branch (or creates a new project for the Part II route), later steps from the previous step's branch.
- Inside a step, the learner's `ARCHITECTURE.md` says where each part lives. The suggested layout: `src/contracts/` (Zod schemas), `src/duties/`, `src/triggers/`, `src/records/`, `src/models/` (the model port), `src/money/` (dates, cut-offs, balances and the payroll rule), `src/policy/` (`authorize`, the role matrix, approvals), `src/inbox/`, `src/memory/`, `src/identity/`, `src/browser/`, `src/computer/`, `sources/` (the sandbox Worker), `fixtures/`, `evals/`, `benchmarks/product/`, `benchmarks/models/` and `scripts/check-architecture.sh`.
- A step's brief never asks Claude to write or edit a step's `README.md`. Learner write-ups go in `NOTES.md`, and the prompts they wrote in `PROMPTS.md`.

## Ledger Desk, and one shared reference day

**The worker is Ledger Desk's**, the bookkeeping venture every learner built in the Academy (owners talk to it on WhatsApp or in Claude and ChatGPT; it categorizes, reconciles, chases answers and closes the month for the accountant's sign-off). Staying in the same domain is deliberate: learners don't learn a new domain, and nothing the Academy built is taught again. Every step is framed around Ledger Desk's customers. Each step README opens, after the summary, with a one- or two-sentence `> 🚀 **For your venture:** for Ledger Desk, …` blockquote, as in the Academy, saying what the step means for a shop owner or the accountant.

**The reference day is a Ledger Desk day**: Wednesday 3 March 2027 at **Sunrise Bakery** (owner Nadia Hussain, accountant Imran Qadir, supplier Metro Flour), with quiet days and a second customer, **Crescent Sweets** (Bilal Ahmed), for isolation tests (`docs/reference-day.md`). Every learner runs the same day, so the reference product can be given exactly the same inputs (steps 2, 9 and 17), a classmate can reproduce the results (step 19), and dates, money, duplicates and restarts are tested the same way for everyone. Its numbers are fixed (balance 210,000, MF-2291 84,000, payroll 120,000, oven repair 60,000, card settlements 95,000); never change them in a step without changing the page and the answer key rules together.

**Everyone builds on Ledger Desk here.** The Domain Switch Fork comes after the whole worked example, Part III included, so Part II has no venture day; a founder who already switched after Part I still takes Part II on Ledger Desk. **Part II route** learners treat Sunrise Bakery as one of their accounts payable desk's companies.

## Verifying at four levels

From step 09, the learner keeps a `VERIFICATION.md` evidence package for each release, covering four levels: source code, automated tests, the deployed worker seen in a real browser through the inbox in the chat (Claude in Chrome, Chrome DevTools for agents or Playwright, the learner's choice), and outcomes compared with a business oracle (the reference day's answer key plus cases the learner worked out without the worker's output, in `verification/oracle.md`). `docs/agentic-app-verification.md` is the learner guide; it presents the four levels as one practitioner's view inside harness engineering, not a standard, and doesn't name the practitioner. Browsers sign in only as test people in test companies, and the agent never types a password.

## Multi-tenancy

The Academy's rules carry over: each customer is an organization, the company comes from the verified token, row-level security is set per transaction, names are prefixed `org:<orgId>:`, membership and role are re-checked before each consequential action, and background work carries the tenant envelope (`orgId`, `userId` or a service identity, `dutyId`, `requestId`). This bootcamp adds: **every duty run, schedule, queue message, model request, memory record and trace carries the tenant**, and a model request for one tenant never contains another's text. From step 4, every step keeps a cross-tenant test suite passing and its checklist has a `Tenant isolation:` item. A cross-tenant leak, in data, memory, a draft, a cached context or a trace, fails a step outright.

## When the learner asks for a design call

Never make it for them. Ask what options they have written, name sound options they missed, say what each costs and how it could fail, ask the one question most likely to change their mind, and stop. When they have decided, record their choice in the Decisions table marked "Me" and build that choice. If they insist that you choose, say why you won't, and offer a smaller question they can answer.

## Working in a step

```bash
cd step-NN-<name>
npm install
npm run typecheck    # cf workers types && tsc
npm test             # Vitest in the Workers runtime, recorded model answers
npm run evals        # every eval suite from recorded answers, then the gate (from step 2)
npm run deploy       # cf deploy, only when the learner asks
```

- **The agent runs the Cloudflare CLI; the learner approves.** Learners never type `cf` commands, except a secret: Claude writes the `cf workers secrets update <NAME>` command and the learner runs it in their own terminal. `docs/cloudflare-cli-with-your-agent.md` is the guide.
- **Model keys and spend.** Every key lives in `.dev.vars` or `.env` locally and in Cloudflare secrets, Secrets Store or AI Gateway when deployed, never in a prompt, a duty record, a trace or an export. Every provider account has a spending limit set before its first call, and no live model call runs without a command and a budget the learner approved.
- **Deploying:** only when asked. A deploy publishes a public URL.

## Coding conventions

- TypeScript in strict mode, ES modules, `async`/`await`. No `any` without a comment explaining why.
- Every contract is a Zod 4 `z.object(...)` in `src/contracts/`, versioned, with a contract test. A part checks what it receives at its boundary.
- Tool names, descriptions and schemas are prompts for the model: clear and specific. Annotations (`readOnlyHint`, `destructiveHint`) are set correctly.
- Return clear, recoverable errors. A refusal from `authorize` reaches the model as a tool result in plain words.
- Prefer clarity over cleverness: this is teaching code. Short comments explain why.
- Pin dependency versions in each step.

## Writing step READMEs

1. `# Step NN: <Title>`
2. A one-paragraph summary
3. `> 🚀 **For your venture:** for Ledger Desk, …` (one or two sentences)
4. `> 🏁 **Meet or beat Duet and Dots:** …` (steps 1 to 19: which part of the bar this step builds, where the worker meets Claude Duet and OpenAI Dots and where it beats them, in two or three plain sentences; every claim about the products is a dated vendor description, never a measurement)
5. `## Learn first` (book lessons with a one-line reason each, then **Official docs**; a `> 📖` note naming the planned chapter where it applies)
6. `## Why this step matters`
7. `## The part you build: <part>` (**What it is**, **Why an ambient worker needs it**, **The contract**, **The two benchmarks**: what this step adds to the product and the model record)
8. `## What you will learn`
9. `## What you will build`
10. `## Key concepts`
11. `## Prerequisites`
12. `## Build it from the brief` (a `> 🧭` note linking `docs/writing-your-own-brief.md` and `docs/panaversity-ai-method.md`, a **Start** paragraph, then `### The goal`, `### The architecture`, `### The rails`, `### Your design call: <question>`, `### The work, in order` and `### Evidence to commit`; no prompts)
13. `## Acceptance: tests and evals` (**Tests**, then **Evals:** the step's suite, its size, how it is scored and its threshold; safety cases at 100 percent on every run)
14. `## Practice questions` (see below)
15. `## Submission checklist` (ending with **Evals**, **Tenant isolation** (from step 4), **Benchmark records**, **Your prompts** (`PROMPTS.md`), **Decisions**, **Reflection** and the tag item)
16. `## References`
17. Footer navigation: previous step · Roadmap · next step

Step 00 (the readiness check) is the exception: the summary, the venture blockquote, `## How it works`, the checks (each with "You're ready if", a test and "If not"), then `## Why this step matters`, `## What you will build`, `## Prerequisites`, `## Build it with Claude`, `## Submission checklist`, `## References` and the footer.

**Practice questions.** Steps 1 to 19 each have a `## Practice questions` section of twelve to fourteen scenario questions in the PCSF-F style (237 in all): four options, one right answer, "*Choose one.*", and a `> 📝` note saying they aren't graded and add nothing to the checklist. The answers are collected under `### Answers` in a `<details>` block at the end of the section, never next to their question. Each answer gives the letter, why it is right, why each wrong option is wrong, the objective in the form `*PCSF-F Domain 9, Ambient Workers and Model Independence (9.N <Objective>). Read:*` and a book lesson to read. The two Domain 9 mocks in `mocks/mock-a/` and `mocks/mock-b/` are fixed so scores can be compared: 20 questions each (2 for each objective, 3 for 9.4 and 9.5), an answer key and an objective table in `answers.md`, and no question shared with the other mock, the practice questions or the Domain 9 questions in the full mocks. The full mocks in `mocks/full-a/` and `mocks/full-b/` are the whole exam: 125 questions in the guide's domain counts (7, 12, 7, 52, 8, 6, 9, 4 and 20 for domains 1 to 9), mixed so no domain comes three times in a row, about ten choose-two questions each, a key, explanations (Domains 1 to 8 point to the Academy's steps) and a score-by-domain table. Their 210 Domain 1 to 8 questions were written for this bootcamp and must never repeat an Academy question (practice, mocks or guide samples), so a learner meets them fresh; their Domain 9 questions are the 40 written for the full mocks, not the drills'. Gate (step 19): 94 of 125 on Full Mock A, then 100 of 125 on Full Mock B, no domain below 70 percent, then a booking decision in `NOTES.md`. On 13 December 2026 four separate AI agents answered the 210 new questions blind and agreed with every key; 16 flagged or too-close questions were rewritten and agreed 16 of 16. Spread the right answers across A to D (three of each per step, five per mock), and don't let the options give the answer away: the right answer should be the longest option no more than about a quarter of the time (and not the shortest much more often), wrong options should be mistakes a learner could really make, and words such as "since", "because", "always" or "never" shouldn't mark which options are wrong. Claude wrote the questions. On 13 December 2026 four separate AI agents answered all 192 practice and 40 mock questions blind and agreed with every key; 33 questions they found ambiguous or too easy were rewritten and answered blind again, agreeing 33 of 33. No human expert has checked the keys yet, so never describe them as verified. If a step's content changes, update its questions; if you change a mock question, keep its objective and update the objective table.

Style: plain, friendly English in full sentences; explain jargon the first time; briefs say what and why, not how to ask Claude (in step 00 only, prompts written as the learner would type them); Git work as GitHub Desktop actions; deep links to official docs, checked to load.

## Keeping things in sync

**Named milestones.** Three Board-named milestones span Parts II and III: **Ambient Worker Builder** (Part II steps 1 to 9 with defences 4 and 9; learners may submit at step 9, then once more at the end), **AI-Native Startup Founder** (all of Part II, final grade 750+, with the step 18 price and `DOES-IT-PAY.md`) and **AI Worker Factory Architect** (all of Part III, steps 1 to 21). They are named in the Board's feedback letter; never call them certificates or exams. Keep the README table, `SUBMITTING.md` "Named milestones" and the Part III README in step.

When a step is added, renamed or reordered, update together: the step folder, the README roadmap and milestones, the neighbours' footer links, the step list in this file, `docs/ambient-worker.md` (its "Built in step" column and the maturity scale), `docs/desired-outcomes.md`, `docs/ai-learning-framework.md` and `SUBMITTING.md` (milestones and defences).

When a vendor fact changes (a Duet feature, plan or country; a Pi version; a price), update `docs/sources-and-versions.md` with the new date in the same change as any step it affects. Never present a price, plan or feature without the date it was checked.

## The semester edition and the bootcamp skills

- **Classes.** The bootcamp is taught in 17 classes of 3 hours, 18 meetings (class 9 has two, one per step), in one 18-week semester or two quarters (`docs/semester-edition.md`). Every step README has a one-line `> 🎓 **In a class?**` note after the 🏁 line (after 🚀 in Step 00), naming its class, its work items in class and at home, the defence and the milestone submission. Keep those notes, the semester timetable, the class workspaces and the Student Guide's class entries in sync when a step or the class mapping changes.
- **Two pages, two jobs.** The Student Guide is the start-of-semester page (set up, how classes work, grading, rules; short class entries that link each workspace). `docs/classes/README.md` is the weekly page. Keep it that way.
- **Class workspaces copy each step's brief word for word** (Step 00's instructions and prompts). When a brief changes, regenerate or hand-edit the affected `docs/classes/class-NN.md` so the copy matches the step. The step README is always the source.
- **Submitting.** Class learners submit after each milestone (after classes 3, 8, 13 and 17); learners on their own submit once, at the end. `step-NN-done` tags and per-step grading are the same for everyone.
- **Practice questions are home work** in a class: answered on the learner's own first, then checked with the answers or the practice-questions skill. No class time goes to them.
- **The two bootcamp skills.** `skills/work-checker/` checks a step before a commit: files and run evidence, the eval suites the checklist names (`evals/cases/<suite>/`, `evals/floors.yaml`), `NOTES.md`, the design-call commit before the code, secrets, git hygiene and the rails it can read in code (no model client or provider call outside `src/models/`, a run budget, no company or user ID in a tool's input, forced row-level security from step 4, `ARCHITECTURE.md` and an architecture check that names `src/models`), optionally the typecheck, tests, `npm run evals` from recorded answers and the architecture check, and the deployed Workers opened without signing in. It never makes a live model call, fixes, commits, tags, pushes or deploys. `skills/practice-questions/` asks a step's or class's practice questions one at a time and explains them, brings in the book's lesson quizzes, writes new questions or a Claude-written mock checked by its `validate` command, and runs the four mocks **only as timed sittings** (35 minutes for the Domain 9 mocks, 210 for the full mocks, no question shown before `mock-begin`, no verdict or help before `mock-finish`), with answers in `step-19-run-it-anywhere-then-decide/work/<mock>/my-answers.md`; its script enforces this. It never runs the Academy's own mocks or sample questions. `skills/<name>/` is the source: after changing a skill, run its self-test, copy it to `.claude/skills/<name>/` and `.agents/skills/<name>/`, and rebuild `skills/<name>-skill.zip`. If a step's checklist adds a required file or rule, update `scripts/check.py` and its self-test. Self-tests build any fake secret at run time, never as a literal.

## Students and submissions

- Students **fork** this repo, work in their fork and submit through a form (link supplied by a maintainer; until then `SUBMITTING.md` says it will be added): once at the end on their own, or after each milestone in a class.
- **Never open pull requests to `panaversity/learn-ambient-ai-workers` on a student's behalf**, and never suggest it. **Questions go in an issue** (https://github.com/panaversity/learn-ambient-ai-workers/issues), never secrets.
- When helping a student, don't commit or push; they do it in GitHub Desktop.
- Each finished step is tagged `step-NN-done`. Students use their own accounts; never hard-code a maintainer's IDs or keys.
- Students don't edit bootcamp-owned files. Their notes go in `NOTES.md`.
- **Project defence** at steps 4, 9, 15 and 19: a short screen recording explaining one duty end to end, one rule that holds whichever model runs and why, and one design call they made themselves. Pass-or-fail.
- **Benchmark records stay honest.** A reference-product run the learner couldn't do is recorded as unavailable with the reason, and never filled from a vendor's description, a classmate's numbers or a guess. Sensitive traces stay outside the public fork.

## Git

Small, focused commits with descriptive messages. Don't commit build output, `node_modules/`, `.cloudflare/`, `.wrangler/`, `.dev.vars`, `.env` or secrets. Don't rewrite published history.

## Useful references

- Cloudflare Agents and Pi: https://developers.cloudflare.com/agents/harnesses/pi/ · Pi AI models: https://developers.cloudflare.com/agents/models/pi-ai/
- Workers AI: https://developers.cloudflare.com/workers-ai/ · pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/ · AI Gateway: https://developers.cloudflare.com/ai-gateway/ · bring your own keys: https://developers.cloudflare.com/ai-gateway/configuration/bring-your-own-keys/
- Durable Objects: https://developers.cloudflare.com/durable-objects/ · Queues delivery guarantees: https://developers.cloudflare.com/queues/reference/delivery-guarantees/ · Workflows: https://developers.cloudflare.com/workflows/ · Cron Triggers: https://developers.cloudflare.com/workers/configuration/cron-triggers/
- MCP specification: https://modelcontextprotocol.io/specification/2026-07-28 · MCP Apps: https://modelcontextprotocol.io/extensions/apps/overview
- Claude Duet: https://claude.com/product/claude-duet (the reference product; see `docs/sources-and-versions.md`)
- OpenAI Dots: https://openai.com/index/introducing-dots/ (the optional second reference)
- Zod: https://zod.dev/ · Neon: https://neon.com/docs · Better Auth: https://better-auth.com/docs
