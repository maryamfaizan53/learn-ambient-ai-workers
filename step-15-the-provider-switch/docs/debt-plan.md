# Debt plan (step 28)

> The founder chose "41a" (14 Dec 2026): fix D1, D2 and D14 in sprint 1, and mark the rest herself later. The triage of D3 to D18 below is the co-founder's **draft**. Each one waits for her agree or reject in `debt-audit.md`.

## Sprint 1: done 14 Dec 2026 (each with a failing test first, in `test/debt/sprint-1.test.ts`)

| # | Fix | Test |
| --- | --- | --- |
| D1 | `poolTracker` in the Worker's fetch ends every pool after the response, even when a route throws. `createAuth` exposes `end()`. Both Workflows end their pool at the end of `run` | `withDb` and `poolTracker` tests (2) |
| D2 | `Coordinator.allow` and `record`: a day's cap for all shops (180,000) plus a cap per shop (`DAILY_TOKEN_CAP_PER_SHOP`, default 36,000). The conversation asks before each model call and records after. A plain haan or nahi always goes through. **Found while fixing:** the daily cap was never checked anywhere before this | per-shop and worker-wide cap tests (2) |
| D14 | `venture/product/CLAUDE.md` now says role contract "b", real pilot data rules, and the step 28 decisions | n/a (a document) |

## Draft triage for the rest (her marks first)

| # | Draft triage | Why | Sprint or revisit date |
| --- | --- | --- | --- |
| D3 outbox never sent | fix in parallel | needed before anything reacts to postings | sprint 2 |
| D4 close summaries not sent | **partly fixed 14 Dec** (her "49a"): `npm run summaries` lists them with a WhatsApp link and she sends by hand; the automatic send waits for Meta | the owner must get the month's summary | sprint 2 for Meta |
| D5 job events in memory | acceptable debt | few users; the status call reads the Workflow itself | revisit 15 Jan 2027 |
| D6 no migration record | **fixed 14 Dec** (her "50 agree"): `src/db/migrate.ts`, `npm run migrate`, 4 tests | production gets its first migrations soon | done |
| D7 webhook works before answering | acceptable debt | accept-once prevents double posting | revisit when shops > 20 |
| D8 balances read everything | acceptable debt | small books in month 1 | revisit 1 Mar 2027 |
| D9 sequential cron | acceptable debt | 5 shops | revisit at **100** shops (her change) |
| D10 no body size limit | **fixed 14 Dec**: `src/worker/body-limit.ts` (256 KB; a declared or streamed body past it gets 413), 4 tests seen failing first | cheap to add | done |
| D11 usage per job | acceptable debt | step 29 decides | revisit at step 29 |
| D12 tests not type-checked | **fixed 15 Dec** (her "a") | a wrong test proves nothing | done |
| D13 live Neon tests not in CI | acceptable debt | needs a secret in CI | revisit at step 34 |
| D15 hard-coded wallet | acceptable debt | made-up wallet only | revisit when a real wallet is connected |
| D16 legacy-peer-deps | acceptable debt | Better Auth's optional peer | revisit at each upgrade |
| D17 screen size | acceptable debt | works today | revisit at step 38 |
| D18 large index.ts | fix in parallel | split routes into files | sprint 3 |
