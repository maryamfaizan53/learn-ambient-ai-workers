# Ledger Desk product: instructions for Claude Code or Codex

Read `venture/CLAUDE.md` first: its rules apply here too.

## Foundation (founder's choice, step 16, 12 December 2026)
Pi Durable in Cloudflare Durable Objects, one object per conversation. See `venture/docs/foundation-memo.md`.

## Pinned versions: never upgrade without the founder's yes and a dev-branch test
- `agents` 0.35.x (0.35.1 installed)
- `@earendil-works/pi-durable` 1.8.x and `@earendil-works/pi-ai` 1.8.x (pinned to 1.8 in package.json; 1.9 and 1.10 exist)
- Pi 1.8's SQLite storage migrates its schema on open, one way: never move a worker that has stored conversations to another Pi version, except on a Neon `dev` branch and a dev Worker first.

## Before using any Pi Durable or `agents` API
Read the installed docs first: `node_modules/@earendil-works/pi-durable/README.md` and `node_modules/@earendil-works/pi-ai/README.md`. Pi Durable is experimental and changes in minor releases; don't write its API from memory.

## Rules for this code
- Tests first, seen failing; no API key in any test (use the faux provider or a recorded model).
- Tools are read-only unless the founder approves a write tool; a write tool needs an idempotency key saved before the outside call.
- The company comes from the signed-in session the host passes in, never from tool input, a message or the model.
- Real pilot shops gave written permission on 13 Dec 2026 (`../docs/data-permission.md`). Customers' names and amounts live only in production and the founder's private sheet, never in Git or a test.
- Neon project `ledger-desk` has `production` and `dev` branches; work on `dev`.

## Architecture decisions (step 17, 12 December 2026; Claude's draft from the founder's choices, for her review)
- **Slice:** slice 2, udhaar entries and balances (`docs/spec-slice-2.md`, `../docs/scope.md`). Nothing outside scope.md gets built without its evidence rule: 3 pilot shopkeepers asking unprompted.
- **One core, two faces:** each tool is defined once in `src/tools/`. The Pi worker (WhatsApp, main face) and the MCP server (Claude, backup face) both list the same definitions. A rule never lives in only one face.
- **Roles (founder's choice "b", 13 Dec 2026, replacing "a"):** one table in `src/auth/roles.ts` decides who may do what, and every door reads it. Staff may only SEE balances; everything else, including answering waiting entries, the close and imports, is owner only. Never change this table without the founder's yes.
- **Every write goes through the DSoR door** (`src/dsor/`, adapters `native-neon` and `fake`). A tool never queries Neon directly.
- **Per-entry yes:** an udhaar entry is posted only after the owner answers "sahi hai?" with yes. The door then posts it once, keyed by the message id.
- **Money** is an exact decimal with its currency (PKR), never a float.
- **Rules** come from the partner's approved KSoR documents. A draft rule never reaches the worker.
- **Avoid:** the deprecated `McpAgent`; any new language, database, auth library or host; storing records in chat history; floats for money.
- **Trade-offs accepted:** WhatsApp replies to every entry cost more (the cost model needs a rerun); the Groq free tier for now, which can change without notice.
- **Never rely on the owner role for tenant walls:** Neon's owner role has BYPASSRLS. Every app transaction runs `SET LOCAL ROLE ledger_app` (see `migrations/002_app_role.sql`); a test or migration that skips it proves nothing about isolation.

## Step 28 decisions (14 Dec 2026)
- **One pool per request, always ended** (D1): the Worker's fetch tracks every pool it opens (`poolTracker`) and ends them after the response; Workflows end theirs at the end of `run`.
- **Model budget per shop** (D2): before a model call the coordinator checks the day's total cap and the shop's own cap (`DAILY_TOKEN_CAP_PER_SHOP`, default 36,000). A plain haan or nahi always goes through.
- **Type check and CI** must pass before any merge to `main` (`npm run typecheck`, `.github/workflows/ledger-desk.yml`).
