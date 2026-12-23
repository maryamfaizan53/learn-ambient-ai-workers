# Architecture: step 05

Ledger Desk's worker, copied from the Academy, with the parts this step adds. One Cloudflare Worker (`ambient-step-05-worker`), Neon branch `ambient-step-05`.

## Where each part lives

| Part | Where | What it does |
| --- | --- | --- |
| **Model port** | `src/models/` | The only code that talks to a model. `index.ts` gives the worker its Pi model registry (`workerModels`, `modelRef`), metered completions (`meteredComplete`) and raw provider requests for the scripts (`providerRequest`, `servedModels`). `groq-body.ts` shapes a request per model family. `openai-agents.ts` keeps the OpenAI Agents SDK (Academy step 16's alternative foundation, not deployed). |
| Contracts | `src/contracts/` | Zod schemas. `fixtures.ts` is the shape of a scenario timeline. |
| Fixtures | `fixtures/<scenario>/v<N>/` | The simulated days: `timeline.yaml` and the emails, bank rows, documents and calendar entries it names. |
| Answer keys | `fixtures/answer-key/<scenario>@v<N>.yaml` | What a right answer is, frozen before any run. A change is a new version. |
| Worker entry | `src/worker/index.ts` | The Worker's `fetch`, the Durable Object per conversation, Workflows, crons and webhooks. |
| Harness | `src/pi/` | The Pi Durable workers (`worker.ts`, `udhaar-worker.ts`): instructions and tools. They receive models from the port; they never create one. |
| Customer door | `src/dsor/` | The governed door to the books: the port, its adapters (`native-neon`, `fake`, QuickBooks) and the door store. |
| Identity and tenancy | `src/auth/`, `src/tenant/` | Sign-in, the company from the sign-in, authority checked in code. |
| Records | `src/ssor/`, `src/audit/`, `src/usage/`, `src/db/` | The case file, the audit trail, usage, and Neon access under row-level security. |
| MCP | `src/mcp/` | The connector customers reach from Claude and ChatGPT. |
| Learning | `src/learning/` | The weekly learning run. It calls models only through the `Complete` function the port gives it. |
| Scripts | `scripts/` | Founder-run tools (evals, golden cases, live checks). They reach models only through the port. |
| Tests | `test/` | Vitest, from recorded answers and Pi's faux provider. No key in any test. |

Still to come in this step: `sources/` (the sandbox sources Worker, work item 6) and `evals/cases/reference-day/` (work item 7).

## The model line

**Nothing outside `src/models/` imports a model client or sends a request to a model provider.** That covers `src/` and `scripts/`. `test/` may use Pi's faux provider, which never leaves the machine.

Why the line is there:

- **The model can change; the worker stays.** This bootcamp switches and benchmarks models (steps 3, 15 and 16). If calls are scattered, a switch touches every file and can quietly miss one. Behind one port, a switch is one place and the evals tell you if anything broke.
- **One place to meter and limit.** Budgets, cost per accepted task and the spending cap need every call to pass one door. A call that goes around the port is a call nobody counted.
- **One place for data rules.** What may reach a model (masked names, no other tenant's data) is checked once, not in every caller.

`scripts/check-architecture.sh` enforces the line (`npm run check:architecture`). It fails on any import of a model client (`@earendil-works/pi-ai`, `@openai/agents`, `openai`, `@anthropic-ai/*`, `@ai-sdk/*`, `workers-ai-provider`, `groq-sdk`) or any provider URL or Workers AI call outside `src/models/`. Before the port existed it failed in 17 places; now it passes.

Never change the rule and the code it governs in the same change.

## Providers in this step

Two, behind one port (`src/models/port.ts`), from step 3:

- **Workers AI** (`workers-ai`): Cloudflare's own models through the Workers AI REST API, with a Cloudflare API token (`CLOUDFLARE_WORKERS_AI_TOKEN`, a secret) and `CLOUDFLARE_ACCOUNT_ID`.
- **Groq through AI Gateway** (`groq-gateway`): the gateway stores Groq's key (bring your own key), so the Worker sends only the gateway's own token (`CLOUDFLARE_GATEWAY_TOKEN`, a secret) to `https://gateway.ai.cloudflare.com/v1/<account>/<gateway>/groq`. No Groq key is in the Worker's code, config or secrets.

The catalog (`src/models/catalog.ts`) pins each model ID with its price and documented claims, dated. Every request is written to `outbound_requests` (migration 025) before it leaves and completed when it returns. A duty runs only on the model `evals/routes.yaml` names, and only with a passing qualification record under the rule in `evals/qualification/rule.yaml` (my design call).

## Dates, money and the record (step 4)

| Part | Where | What it does |
| --- | --- | --- |
| **Money and dates** | `src/money/` | Pure functions: Pakistan dates and the 15:00 cut-off, balances by date, the payroll rule, the check of each proposed option (`verifyOption`), and the ledger built from the tenant's source rows (`ledger.ts`), with the problems found (late or missing bank feed, missing forecast, amounts that disagree). Money is integer minor units with a currency. |
| **The record** | `src/records/` | Duties, event keys, tasks, task revisions and drafts in Neon (migration 026), every row with `org_id` under forced row-level security. A task and its first revision are one transaction with the event's key; a revision for an event claims that event's key in its own transaction; a notification is claimed once per revision. |
| **The bills duty** | `src/duties/bills.ts` | The model proposes options (structured output, through the port); `src/money/` checks each; only checked options reach the task and its drafts, rejected ones stay on the revision with the reason. On start it loads the open tasks before any model call and finishes a half-done revision. Nothing is paid or sent. `disagreement-rule.ts` holds my design call (step 4): an old bank balance or two amounts for one bill become a question for Nadia, with no payment option; a missing forecast leaves the options, each marked NOT CHECKED. Every option names its sources and says whether it was checked. |

Two more rules (step 4):

- **Only `src/money/` computes money and dates for options.** It imports no model, network or database code. A figure the owner sees came from it, with the source IDs behind it.
- **Only `src/records/` writes `duties`, `event_keys`, `tasks`, `task_revisions` and `drafts`.**

`scripts/check-architecture.sh` enforces both (a separate change from the code they govern).

## Standing duties (step 5)

| Part | Where | What it does |
| --- | --- | --- |
| **Duty record** | `src/duties/schema.ts`, `store.ts` | The full duty (owner, scope, sources, events, schedule, deadline, quiet hours, approvals, stop condition, target level, notify, budget), one Zod schema. `duties` holds the current version and status; `duty_versions` (migration 027) keeps every version, append-only, with the words it came from and the read-back shown. Tasks record the duty version they started with. |
| **Operations** | `src/duties/duties.ts` | Create, change (narrow), pause, cancel, resume, confirm, decline. A version applies only on a plain yes from the duty owner's verified identity; the accountant may propose, never apply; pause and cancel by the owner apply at once (they make the duty do less). `field-rules.ts` is my design call on what may be said in words (step 5): Nadia sets the brief's time, the suppliers watched and how she is told; approvals, the budget, quiet hours and the level stay fixed. The close's date is Imran's: he proposes it and she confirms. |
| **Read-back** | `readBack()` in `schema.ts` | Plain words generated from the record by code, never by a model, so it can't drift from what runs. |
| **Words to a change** | `src/duties/parse.ts` | The model (route `duty-changes`, through the port) turns the owner's words into a proposed change; code checks it against the schema and the field rules; anything unmapped gets a question, never a guess, and accounting rules (categories, reconciliation, the close's date) are sent to the accountant. |
| **Discovery** | `src/duties/discover.ts` | Reads only the sources active duties watch. An unanswered supplier question past the threshold becomes a follow-up for the brief; a pattern no duty covers becomes a duty with status `proposed`, proposed by the worker, with its evidence and level 1. A declined proposal waits for the owner's date. Thresholds: `discovery-thresholds.ts` (my design call). |
| **The duty gate** | `src/duties/bills.ts` | A draft, proposed or paused duty, or an event outside its scope, creates nothing; a cancelled duty closes its open tasks at the next event and says so once. |

Rule: **only `src/duties/` writes `duties` and `duty_versions`** (enforced by the architecture check). A message's text is never an identity: no path leads from an email to a duty operation.
