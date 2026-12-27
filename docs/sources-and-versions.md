# Sources, versions and dates

Vendors change their products every month, so this bootcamp keeps every fact about someone else's product on this one page, with the date it was checked. Steps link here instead of repeating the facts. **Check the live source before you rely on any of them**: if a fact has changed, record the new one, with the date, in your own `benchmarks/` records, and [open an issue](https://github.com/panaversity/learn-ambient-ai-workers/issues) so this page can be updated.

Everything here is **documented** evidence in the sense of [Benchmark records](benchmark-records.md#evidence-labels): a reason to test, not a result.

## The reference product: Claude Duet

Checked 13 December 2026 on [Claude Duet's product page](https://claude.com/product/claude-duet):

- Anthropic describes Duet as "a proactive AI agent for professionals" that "comes to you first, picks up tasks before you ask".
- Standing rules: "Tell Claude once what it can do without asking"; it checks with the user before higher-risk actions.
- A morning brief, and it "keeps work moving while you're away". Separate "channels" keep work streams apart.
- It "uses its own computer in the cloud", and, with permission, can switch to the user's Chrome browser on sites they are signed in to.
- It works with many third-party tools, including Google Workspace, Slack and Notion.
- Anthropic introduced it on **21 October 2026** as a research preview, by waitlist, starting in the US ([Introducing Claude Duet](https://claude.com/resources/articles/claude-duet)). On **10 December 2026** it came **out of research preview**, "available in more than 150 countries" with no waitlist, but not yet in the EEA, the UK or Switzerland ([Work has a new rhythm with Claude Duet](https://claude.com/resources/articles/claude-duet-waitlist-lifted)).
- It is "included with Pro, Max, Ultra, and Team plans" and uses the plan's limits; enterprises can request private beta access. It runs on Claude Opus by default (checked 23 December 2026), in its own app on iOS, Android, Mac and the web.
- It asks before higher-risk actions such as payments and deletions; "a separate safety system called a classifier" checks important actions; the October announcement says trading securities and moving money between accounts are off limits even with approval.
- Checked 15 December 2026 on the same page: its FAQ calls Duet "a proactive AI agent for work" that works "like a chief of staff would", and says it "is designed to check with you before actions like sending a sensitive message or making a payment".
- The position paper this bootcamp is built from cites the 10 December article and Anthropic's plan page for Pro at $20 a month or $200 a year.

What this means for the bootcamp: Duet is the **reference benchmark**, not a specification. The paper left its cloud computer and browser outside the first release (page 2); this bootcamp now builds both, on demand, in steps 13 and 14. What you still don't build (a person's own computer or Chrome, a graphical desktop, voice) you record as coverage gaps in your product record, never as failures of either system. Whether Duet is available to you depends on your plan and country; if it isn't, your matched cells say "unavailable" with that reason.

## An optional second reference: OpenAI Dots

Checked 13 December 2026 on [Introducing Dots](https://openai.com/index/introducing-dots/) and [Dots for business](https://openai.com/business/dots/):

- OpenAI introduced Dots on **29 September 2026** as "remarkably capable, always-on agents", each with its own cloud computer and browser, powered at launch by GPT-6 Astra; a 3 November 2026 update added GPT-6.1 Terra.
- Rolling out in ChatGPT "to Pro and Business Premium users in eligible markets"; the first dot is "included ... at no extra cost"; Enterprise, Edu and Healthcare by an admin-enabled beta. OpenAI's pages list no prices or regions.
- It lives in ChatGPT, Slack and Teams; Custom Rules allow, require approval for or block an action; Auto-review is a separate agent the dot "can't skip"; an Activity View shows background work.
- Checked 15 December 2026 on Introducing Dots: a dot "can work towards your goals 24/7"; "specialist dots take on dedicated responsibilities within your organization", and "your company sets up each dot with its own identity, credentials, and access to the systems it needs to complete its tasks"; "Dots can still make mistakes, so always review consequential work." Its examples are both personal (a price match on a TV, an apartment listing) and work.

If you can use Dots, record it as a second reference in step 17, under the same evidence labels. [The always-on shift](the-always-on-shift.md) compares the two products and maps their functions to the steps.

## Three layers of AI product

As of December 2026, OpenAI and Anthropic ship the same three layers of product: **chat** (ChatGPT, Claude), **proactive** (Dots, Claude Duet) and **hands-on** (Skydive, Claude in Chrome). The layers overlap: one product can sit in more than one. The vendor facts behind the hands-on layer, checked 21 December 2026:

- [Meet Skydive](https://openai.com/index/meet-skydive/) (OpenAI, 14 December 2026): "a new interface for your computer that turns words into actions", typed or spoken, in the ChatGPT desktop app on macOS, and on Windows from 18 December 2026. It rolled out to Pro users outside the EEA, the UK and Switzerland and to Business Premium users. It "will also ask for your review and pause for a few seconds before taking certain actions", such as sending a message or permanently deleting files.
- [Claude in Chrome](https://claude.com/chrome) (Anthropic): a browser extension that "lets Claude work on the web pages you have open", reading, clicking, typing and filling forms. It is on all paid plans. You can have it ask before each action or approve one site at a time; purchases, financial actions and anything irreversible wait for your approval.
- Dots, checked 21 December 2026 on [Introducing dots](https://openai.com/index/introducing-dots/): a 14 December 2026 update says dots are available on ChatGPT Plus, Pro and all Business plans.

## The runtime: Pi Durable on Cloudflare

Checked 13 December 2026 on [Pi on Cloudflare](https://developers.cloudflare.com/agents/harnesses/pi/) and [Pi AI models](https://developers.cloudflare.com/agents/models/pi-ai/):

- "Pi Durable is experimental and its API can change in minor releases."
- The Pi packages (`@earendil-works/pi-durable`, `@earendil-works/pi-ai` and others) are optional peer dependencies of `agents`, at `~1.8.0`; "Agents SDK 0.35 uses Pi 1.8", and each `agents` release supports one Pi minor version.
- "The first time a Durable Object starts on Pi 1.8, Pi changes the format of the session data it stores in that object", and earlier Pi versions can't open it. To fix a bad deploy, Cloudflare says to deploy a fix forward rather than roll back. Step 25 rehearses exactly this.
- Pi AI on Cloudflare routes Workers AI models (`@cf/` IDs) through the `AI` binding, and third-party models through AI Gateway, "which holds the credential", so the Worker holds no provider key. Some Pi AI model registries can't be routed yet.

## The worker's own identity, browser and computer

Checked 13 December 2026 on Cloudflare's documentation:

- [Email Service](https://developers.cloudflare.com/email-service/): Email Routing receives mail for an address on your domain; Email Sending was in beta, and on the Workers Free plan it reaches only verified addresses (step 10). [Secrets Store](https://developers.cloudflare.com/secrets-store/) was in open beta.
- [Browser tools for agents](https://developers.cloudflare.com/agents/tools/browser/): the browser runs outside the Durable Object; an idle browser stays alive for up to ten minutes by default (`keepAliveMs`); an interrupted browser call is not replayed; one call times out after 60 seconds; `browser.liveView()` gives a link that controls the session. [Browser Run limits](https://developers.cloudflare.com/browser-run/limits/) gave different figures the same day: 60 seconds without activity by default, up to 20 minutes with keep-alive, sessions closed when Cloudflare releases a new version, and 10 browser minutes a day on the Free plan. Kitesurf is not supported by the Pi `browserTool` (step 13).
- [Sandbox](https://developers.cloudflare.com/sandbox/) on Containers needs the Workers Paid plan; an idle instance is still billed ([lifetime](https://developers.cloudflare.com/sandbox/concepts/lifetime/)); [snapshots](https://developers.cloudflare.com/sandbox/files/save-and-restore-a-workspace/) were in public beta (step 14).

## Models and prices

- [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) lists a price per million input and output tokens for each model. The paper's page 10 table used these list prices in December 2026; prices and the model list change often, so steps 16 and 18 have you read the live page and record the date.
- [AI Gateway bring your own keys](https://developers.cloudflare.com/ai-gateway/configuration/bring-your-own-keys/) stores provider keys for a gateway in Cloudflare's Secrets Store (step 15).
- [Queues delivery guarantees](https://developers.cloudflare.com/queues/reference/delivery-guarantees/): Queues deliver at least once, so a repeated event must find the task it already created (step 6).

## The position paper

*The Ambient AI Worker Factory: Building an affordable, model-independent, open-source alternative to Claude Duet*, Panaversity, discussion draft 0.9, 13 December 2026. Its examples are synthetic and its price calculations use public list prices. It states that no live Duet comparison, provider migration, customer renewal or operating margin had been measured. Its design, maturity scale, workload estimates, assessment criteria and pilot thresholds are proposals, and this bootcamp teaches them as proposals you test.

---

[Back to the README](../README.md) · [Benchmark records](benchmark-records.md)
