# Architecture: step 01

Ledger Desk's worker, copied from the Academy, with the parts this step adds. One Cloudflare Worker (`ambient-step-03-worker`), Neon branch `ambient-step-03`.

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
