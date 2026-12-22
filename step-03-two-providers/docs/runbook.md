# Runbook: the five most likely incidents (step 35)

> Drafted 16 Dec 2026 by the co-founder for one person on call (the founder). Each: how you find it, how you stop it, how you fix it, what you tell shops. Shops are told within 24 hours of a leak (`venture/docs/security/incident-response.md`) and the same day for anything else.

| # | Incident | How you find it | Stop it | Fix it | Tell shops |
| --- | --- | --- | --- | --- | --- |
| 1 | **The database won't answer** (wrong password after a rotation, Neon down) | `/status` says "Database: not answering"; WhatsApp replies stop | nothing to stop: entries wait | check Neon's status page; if a password changed, `npx wrangler secret put DATABASE_URL --env production` | "Ledger Desk thori der ke liye ruka hua hai; aap ki entries mehfooz hain." |
| 2 | **A bad release** (errors after a deploy) | Worker logs show errors; staging smoke fails | `npx wrangler rollback --env production` (returns to the last version) | fix with a failing test first, redeploy staging, then production | only if a shop saw a wrong reply |
| 3 | **The model misbehaves or the day's budget runs out** | replies "Aaj ki had poori ho gayi"; budget lines in logs | the coordinator's stop switch (step 19): `POST /admin/...stop` (see `docs/long-work.md`) | raise `DAILY_TOKEN_CAP` or wait for the next day; check the connector eval | "Aaj ki entries kal subah tak wait karengi." |
| 4 | **The night list didn't go out** | `npm run service-levels` shows a late list; a shop asks | — | `npm run daily-list-now -- <day>` (re-queues once per key), then `npm run summaries` | send it by hand with an apology |
| 5 | **A suspected leak** (one shop sees another's data, or a secret in a chat) | a shop says so; a secret appears where it shouldn't | rotate the secret first; roll back if a release caused it | the cross-tenant suite must reproduce it before the fix | within 24 hours, per the incident procedure |
| 6 | **An entry recorded twice** (added after the 18 Dec drill; co-founder's draft, the founder's yes 19 Dec 2026) | the owner says a total is too high; in the day's list two entries have the same amount, item and time within minutes | nothing posts twice from one message (each has an idempotency key), so first ask the owner: did they send it twice? | never delete: post one correcting entry that reverses the extra one, with the owner's "haan" (partner rule r13), then re-send the day's total | "Aaj ki ek entry do baar aa gayi thi; humne theek kar di, naya total yeh hai." |

**Drill:** one drill, run with a partner or friend following this page without help, recorded in `docs/incident-drill.md`: run 18 Dec 2026 with the partner (5 minutes; stuck because no row covered a duplicate entry, so row 6 was added).
