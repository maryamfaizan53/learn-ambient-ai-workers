# Run it anywhere

The same code, three ways. Only accounts, keys and settings differ.

| Mode | Whose Cloudflare and Neon | Whose model keys | Whose limits |
| --- | --- | --- | --- |
| **1. Hosted** | Ledger Desk's | Ledger Desk's, or a shop's own | Ledger Desk's, and the shop's allowance |
| **2. Own key** | Ledger Desk's | the shop's | the shop's bill at the provider, and the worker's own limits |
| **3. Independent** | the shop's | the shop's | the shop's |

**What is proven, and how.** On 24 December 2026 all three passed the reference day three times out of three on local databases with scripted answers (`npm run evals:portability`). The safety suites, the cross-tenant one included, pass in each mode too: set `RUN_MODE` to `own-key` or `independent` before `npm run evals`. **No mode has been deployed yet.** The table at the end is for the live runs.

Every run that calls a model has a budget: `--budget` on the scripts, the worker's own limits, and a spending limit at each provider.

## No account at all: reproduce my result

This is what I ask a classmate to do, from the fork alone. It needs Git, Node 24 and about half an hour. It uses no key and spends nothing.

Before you start, on Windows:

- Open PowerShell as yourself, not as administrator, in a folder of your own such as `Documents`.
- `node --version` must say v24. With another version, install Node 24 from [nodejs.org](https://nodejs.org/en/download) and open a new window.
- If PowerShell says that running scripts is disabled when you type `npm`, write `npm.cmd` instead of `npm` in every command below. It changes no setting on your computer.

```
git clone https://github.com/maryamfaizan53/learn-ambient-ai-workers
cd learn-ambient-ai-workers/step-19-run-it-anywhere-then-decide
npm ci
npm run typecheck
npm run replay
npm run evals:portability
```

- `npm run replay` runs the whole reference day with a stand-in for the model and scores it against the frozen key. The log, the score and the bill are in `evals/reports/`.
- `npm run evals:portability` is the export, the restore and the three modes.
- `npm test` runs everything, in about 40 minutes. Three tests in `test/plugin/plugin.test.ts` fail: they look for a `plugin/` folder that this repo doesn't have.

With a key of their own, the live day is `npm run replay -- --provider workers-ai --k 3 --budget 0.20`. It needs `CLOUDFLARE_ACCOUNT_ID` and the Workers AI values in `.env`, and a model with a passing record for all three duties. gpt-oss-120b has passed all three on both providers, in steps 3 and 7. **This folder doesn't hold all of those records yet**, so today this command refuses to start here. It runs in step 9.

**The classmate writes** in [benchmarks/reproduction.md](benchmarks/reproduction.md): what they ran, what they got, and where they got stuck. A place where they needed me is a fault in this page.

## Mode 1: hosted

1. In your terminal, `npm run migrate` on the branch in `.env`.
2. Make the queue and the bucket named in `wrangler.jsonc`. The computer needs Workers Paid and Docker. Without them, remove the parts the comments in that file name.
3. Put the secrets in from your own terminal: the list is in [docs/deploy.md](docs/deploy.md), and `EVENTS_SIGNING_KEY` and `KEY_<COMPANY>__<SERVICE>` for each shop. `SOURCES_TOKENS`, `ACTIONS_TOKENS`, `PORTAL_ACCOUNTS` and the same `EVENTS_SIGNING_KEY` go to the sources Worker.
4. Deploy `sources/` first, then the worker. Set `SOURCES_URL`.
5. The owner signs up. Then `npm run identity:seed -- --domain <domain> --yes` and `npm run providers -- --seed --yes`.
6. Give each duty a route to a model that passed: `npm run providers -- --company <id> --route watch-bills --to workers-ai:@cf/openai/gpt-oss-120b --yes`.

## Mode 2: the shop's own key

From a hosted worker, for one shop:

1. The shop's key is stored in the gateway under the name the command prints. Nobody sends a key by email or chat.
2. `npm run providers -- --company sunrise-bakery --rotate workers-ai --owner customer --yes`, and the same for `groq-gateway`.
3. Read it back with `npm run providers -- --company sunrise-bakery`. From now on every request for that shop names its own key. The other shops aren't touched.

If the shop ends its key, the worker stops that shop's work, keeps what arrives, and asks. It never falls back to Ledger Desk's key.

## Mode 3: an independent deployment

A second Cloudflare account and a second Neon project, each with its own spending limit. The fork, this page and those accounts are all it needs.

**Leave the first account**

1. `npm run worker:switch -- --company sunrise-bakery --off --yes`. Two workers must never act for one shop.
2. `npm run export:company -- --company sunrise-bakery`. If something is still being sent, it says so and stops. The file is the shop's and is ignored by git.
3. `npm run export-books` for the books. They are a separate file.

**Arrive in the second**

4. Keep a second `.env` with the **second** project's `DATABASE_URL` and a **new** `EVENTS_SIGNING_KEY`. Check the address before each command.
5. Steps 1 to 5 of mode 1 in the second account, but don't seed the providers yet. Then `npm run worker:switch -- --company sunrise-bakery --off --yes`.
6. `npm run restore:company -- --file exports/<file>.json --people u-nadia=<her new ID>,u-imran=<his new ID>`. This only shows what would be written. The same line with `--yes` writes it, all or nothing.
7. `npm run providers -- --seed --mode independent --yes`, then a route for each duty.
8. The owner reads the duties back. Then `npm run worker:switch -- --company sunrise-bakery --on --yes`.

**What doesn't come along, on purpose**

- Keys and tokens, and their names. Anything in the text that looks like a key is taken out and counted.
- Approvals and standing permissions. They are kept as history and every action asks again.
- Routes, allowances and bills: those are between a shop and whoever hosts it.
- Mail and portal sign-ins: each is connected again.

The file isn't signed. Its check finds damage, not a person who changes it on purpose. Whoever restores it should have it from the shop.

## The runs

| Mode | Date | Where | Model | Day passed (of 3) | Cost | By |
| --- | --- | --- | --- | --- | --- | --- |
| 1. Hosted, live | | | | | | |
| 2. Own key, live | | | | | | |
| 3. Independent, live | | | | | | |
| Reproduction by a classmate | | their computer | stand-in | | $0 | |
