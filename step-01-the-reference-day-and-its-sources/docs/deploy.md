# Deploy checklist (step 26)

> Draft by the co-founder, 14 Dec 2026. **Nothing here has been run.** Every deploy needs the founder's yes, in her own words, at that moment. Secrets are typed on her own screen only, never pasted into a chat or a file.

## The two Workers

| Worker | Neon branch | Who uses it |
| --- | --- | --- |
| `ledger-desk-staging` | `dev` (`br-sparkling-cloud-bi6nckbs`) | the founder and the partner, with test shops only |
| `ledger-desk-prod` | `production` | real pilot shops |

`wrangler.jsonc` now has `env.staging` (`ledger-desk-staging`, no cron, smaller caps) and `env.production` (`ledger-desk-prod`), added 14 Dec 2026. A plain `wrangler deploy` still deploys only the dev Worker. The two new ones deploy only with `--env staging` or `--env production`, and only after her yes. All three pass `--dry-run`.

## Before every deploy (all must pass, in this order)

1. `git status` is clean, and the branch is the one she means to ship.
2. `npm install`, then `npm test`: every test passes, including `test/tenant/` (the cross-tenant suite), `test/import/` and `test/feedback/`.
3. `npm run tool-selection`: at or above the last accepted score (17/20 on 14 Dec; target 19/20).
4. `npx wrangler deploy --dry-run`: it bundles, and the size is under the plan's limit.
5. Migrations: `npm run migrate` with the staging (dev) `DATABASE_URL` first, then with production's, with her yes. It runs only what that database hasn't run, records each one in `schema_migrations`, and stops if a migration was edited after it ran (D6, 14 Dec 2026). The very first time on dev: `npm run migrate -- --baseline-through 012_deletion.sql`, because 001 to 012 were applied by hand.
6. `npm audit`: no high or critical.
7. `npm run typecheck` (src, screens, tests and scripts; D12).
8. `npm run test:neon` on her laptop against the **dev** branch: the 18 live Neon tests pass (D13, her "a": not in CI, run by her before every deploy).
9. Step 33: does this change affect `venture/docs/security/security-page.md`, `subprocessors.md` or `questionnaire.md` (a new provider, data class, role, retention or gap closed)? If yes, update them in the same commit.

## Secrets (names only; values on her screen)

`DATABASE_URL`, `GROQ_API_KEY`, `ADMIN_TOKEN` (step 30, 32+ characters, for deleting conversations), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APPROVAL_LINK_SECRET`, `MCP_SEAL_KEY`, `SIGNUP_ALLOWLIST`, and for WhatsApp `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_GRAPH_VERSION`.

Each one is set with `npx wrangler secret put <NAME> --env production` (or `--env staging`), and she types the value when it asks. Staging and production never share a secret.

## Migrations on each branch

| Migration | dev (staging) | production |
| --- | --- | --- |
| 001 to 010 | applied 12 to 13 Dec 2026 | 16 Dec 2026, by `npm run migrate` |
| 012_deletion | applied 14 Dec 2026 | 16 Dec 2026 |
| 011_feedback | applied 14 Dec 2026 | 16 Dec 2026 |
| 013_search | not yet (run `npm run migrate` on dev) | 16 Dec 2026 |

## After a deploy

- Open `/api/v1/balances` without signing in: it must answer 401.
- Send one test message from a test shop. It must get the "sahi hai?" question, and nothing gets posted until "haan".
- Write the date, the commit and what was checked in step 26's NOTES.

## Rolling back

`npx wrangler rollback` returns to the previous version. A migration is never rolled back by hand: a new migration fixes it.

## Deploy history

| Date | Worker | Version | What was checked | Who said yes |
| --- | --- | --- | --- | --- |
| 14 Dec 2026 (about 03:07 Karachi) | `ledger-desk-staging` (`https://ledger-desk-staging.<her-subdomain>.workers.dev`) | `267a9715` | it bundled (1110.92 KiB gzip), with bindings for 2 Durable Objects, 2 Workflows and the caps 60,000 / 20,000; secrets not set yet | the founder ("44: a") |
| 14 Dec 2026 (about 16:00 Karachi) | `ledger-desk-staging` secrets | n/a | 7 secrets set on her own screen (DATABASE_URL for the dev branch after a password reset, GROQ_API_KEY, BETTER_AUTH_SECRET, APPROVAL_LINK_SECRET, MCP_SEAL_KEY made by Node and never shown, BETTER_AUTH_URL, SIGNUP_ALLOWLIST); `/api/v1/balances` with no sign-in answered **401** | the founder |
| 14 Dec 2026 (about 16:18 Karachi) | `ledger-desk-staging` smoke check (`npm run staging-smoke`, a made-up shop and customer) | n/a | **11/11 PASS**: sign-up (allowlist), session, made-up shop created and set active, propose (the "sahi hai?" question), waits for the owner, confirm posts, a second confirm posts nothing, the balance shows Rs 100.00, a smuggled company id is refused (400), no session is refused (401). Two failed runs first: a missing Origin header and an allowlist mismatch, both in the setup, not the product | the founder ran it |
| 16 Dec 2026 (about 00:30 Karachi) | `ledger-desk-staging` | `68127634` | redeployed with the end-of-day list; ADMIN_TOKEN set on her screen (a new one, after an earlier one was shown in chat); `staging-smoke` all PASS; `npm run daily-list-now` answered 200 with 2 entries queued for the test shop; `npm run summaries` showed "2026-12-16 ki list" with both entries and Rs 200 total | the founder ("staging pe list test karlain then pord deploy") |
| 16 Dec 2026 (about 01:00 Karachi) | Neon `production` branch | n/a | before it: typecheck clean, `npm audit` 0, `test:neon` 18/18 on dev, `npm test` all pass after the hook-timeout fix (3 deletion tests had timed out at 10 s on her laptop); `npm run migrate` ran 001 to 013, none baselined | the founder ("production haan") |
| 16 Dec 2026 | Neon `production` owner credential | n/a | **to rotate**: the production connection string, with its password, was pasted into the chat by mistake. She was asked to reset the owner role's password on the production branch and use only the new string for the `DATABASE_URL` secret. **Reset, founder-confirmed** ("reset ho gaya", 16 Dec, about 01:22). `DATABASE_URL` on `ledger-desk-prod` set again with the new string (founder: "secret done") | the founder |
| 16 Dec 2026 (about 01:20 Karachi) | `ledger-desk-prod` (`https://ledger-desk-prod.kiryana-ai.workers.dev`) | `91e8bc6a` | first production deploy, with the end-of-day list. 8 secrets set on her screen (new values for BETTER_AUTH_SECRET, APPROVAL_LINK_SECRET, MCP_SEAL_KEY, ADMIN_TOKEN). Crons `0,30 18,19 * * *` and `0 3 * * *`, both Workflows. The first attempt failed with Cloudflare auth error 10000 on the Workflows API; it worked after `wrangler logout` and `wrangler login`. `/api/v1/balances` without sign-in answered `{"error":"sign in first"}` (her browser check). workers.dev and preview URLs were turned on by default (wrangler warning); see debt below | the founder ("production haan") |

**Open after the first production deploy (16 Dec):** password rotated and `DATABASE_URL` set again after the first leak (done); decide whether preview URLs stay on (`preview_urls: false` in `env.production` would turn them off); no pilot shop is signed up in production yet, so the 12:30 list is empty until one is.
- 16 Dec 2026: production and dev have migrations 001 to 015 (checked in Neon). The production owner password was pasted into a chat by mistake: she said "ji badal diya hai", but Neon showed no change (production role last changed 15 Dec 20:01 UTC, dev 16 Dec 10:06 UTC, both before the leak at 11:10 UTC). ****rotated 16 Dec 2026** after she changed her mind ("badal dete hun passwords"): Neon shows production's owner role changed 15:33 UTC and dev's 15:34 UTC; new `DATABASE_URL` set on `ledger-desk-prod` and `ledger-desk-staging` (checked by the co-founder).**
- 16 Dec 2026: dev has the same exposed password; she said "database string change wala kaam hogaya hai", but Neon shows dev's role unchanged since 10:06 UTC. **rotated 16 Dec 2026** after she changed her mind ("badal dete hun passwords"): Neon shows production's owner role changed 15:33 UTC and dev's 15:34 UTC; new `DATABASE_URL` set on `ledger-desk-prod` and `ledger-desk-staging` (checked by the co-founder).
- 16 Dec 2026: staging deployed `657b441e` (step 33: CSV export, retention, audit, gaps). Her "deploy ki haan".
- 16 Dec 2026: staging `98c80679` (export request check); export test passed (5 entries, audited).
- 16 Dec 2026: production deployed `b1f601fc` (step 33: export, retention, audit). Her "deploy ki haan".
- 16 Dec 2026 (about 20:37 Karachi): `npm run staging-smoke` failed at "propose" with HTTP 500 (empty error), after the password rotation; sign-in, balances and the two refusal checks passed. Staging still runs `98c80679` (step 33 code, no billing). Checked in Neon by the co-founder: no `udhaar_proposals` row and no `door_decisions` row for that propose, and an insert into `udhaar_proposals` as `ledger_app` works, so table rights and the new password are fine. A first guess (migrations 016 and 017 missing) was wrong for this code and was withdrawn. Re-run at about 20:51 Karachi (15:51 UTC): **all 10 checks passed** (propose, waits, confirm, second confirm posts nothing, balance Rs 600.00). The exact cause of the one 500 was not seen (no `wrangler tail` was running); the likely reading is a one-off failure on the first write after the password rotation. If it happens again, run `wrangler tail --env staging` during the smoke test.
- 16 Dec 2026 (about 00:35 Karachi, 17 Dec): founder synced steps 34 to 42 to `main` (`9cf6a62`); `npm run migrate` on dev ran 016, 017, 018, 019; staging smoke 10/10 before; `ledger-desk-staging` deployed `602f63f8`; staging smoke 10/10 after (balance Rs 800.00). Her "haan" for production.
- 16 Dec 2026 (about 00:50 Karachi, 17 Dec): founder synced the skill approval (`2000dcb`); `npm run migrate` on **production** ran 016, 017, 018, 019 (checked in Neon by the co-founder: production now has 19 migrations, last `019_outreach.sql`); `ledger-desk-prod` deployed `55ca04d7`, with both Crons; `/status` answered "working" (product and database) at 19:52 UTC. Her "3, haan". Open: `.env` back to the dev string (hers to confirm); `/status` shows "Version unknown" (no version binding set; small debt).
- 16 Dec 2026 (about 02:00 Karachi, 17 Dec): `npm run migrate` on her machine ran 020 to 024 on **production**, not dev: her local `.env` `DATABASE_URL` points to the production branch (checked in Neon: production has `024_sso.sql` and `jwks`; dev stops at `019_outreach.sql`). The five migrations only add tables; production still runs `55ca04d7`, which doesn't use them. Staging deployed `8f00941d` (OAuth, steps 43 to 47) on the dev branch without those tables, so `staging-smoke` failed at sign-up with HTTP 500 and Claude and ChatGPT could not add the connector. Fix: run `npm run migrate` with the dev branch's `DATABASE_URL`, then rerun the smoke.
- 16 Dec 2026 (about 03:45 Karachi, 17 Dec): connector diagnosis on staging `ea5d75b0`: OAuth completes; Claude uses the 2026-07-28 protocol (`server/discover`, which our server answers, tested in `test/mcp/http-eras.test.ts`), but every authenticated `/mcp` call took 5.5 to 6 s (log lines `mcp-http`), and Claude kept retrying and gave up. Cause (co-founder's reading, to confirm after the next deploy): the Worker ran near Claude's servers, far from Neon in ap-southeast-1, and opened two or three new database connections per call. Fix: `placement` in `wrangler.jsonc` (targeted at `aws:ap-southeast-1` was refused at deploy with "Authentication error 10000", so smart placement with that hint), one pool per `/mcp` request, and no session lookup for a JWT access token.
- 17 Dec 2026: the smart-placement hint must be a Cloudflare region name; `aws:ap-southeast-1` was refused (code 10021), so the hint is `apac`. A wrangler tail log (`venture/product/mcp-log.txt`) had been committed to `main` in three commits; it holds IP addresses, including the founder's own, and cities (tokens and cookies were already REDACTED by wrangler). Removed from tracking and ignored; it is still in the git history, and rewriting the history is the founder's decision.
- 17 Dec 2026 (about 04:20 Karachi): **the connector works in Claude** on staging: sign-in, shop, Allow, then balances, the day's list, waiting entries, and a refusal for another shop (founder's screenshot). Two faults found: (1) `confirm_udhaar` returned HTTP 400 because Claude.ai declares no form (elicitation) capability; now it answers plainly that nothing was posted and only the owner can confirm, and the entry stays waiting (`test/mcp/http-eras.test.ts`). (2) ChatGPT asked for the `email` scope, which registered clients were not allowed, so it got `invalid_scope` and never showed the sign-in; registered clients may now ask for openid, profile, email, offline_access and ledger (`test/auth/oauth-flow.test.ts`). ChatGPT's earlier registration keeps its old scopes, so the connector must be removed and added again. Calls still take about 4 s each (smart placement may need time to learn).
- 16 Dec 2026 (founder's "a"): `confirm_udhaar` in an AI app without forms now also returns a signed link for that one entry, minted for the signed-in person only, valid 24 hours, usable once. `/approve` sends such links to `src/approvals/entry-link.ts`: opening shows a sign-in or the entry (changes nothing); Haan or Nahi re-checks the person, their role now and that the entry is still waiting, then answers through the door and writes the audit log. Not yet deployed: needs `npx wrangler deploy --env staging` from `venture\product`.
- 17 Dec 2026, staging deploy fc3afb19 (commit cb5b7f9): **ChatGPT works** after the connector was removed and added again: sign-in, then balances, a Rs 200 entry left pending and not posted ("No ledger entry was confirmed by me"), the dashboard widget, and no other shop's data. In Claude, "intezar wali entries dikhao" lists the waiting entry; the earlier chat showed the old "Cannot request input 'confirm'" error, so it ran before the fix or with the old tool list. The confirm link has not been tried yet.
- 17 Dec 2026, about 05:00 Karachi: **the confirm link works in Claude** (staging). In a new chat Claude returned the signed link; the owner opened it, signed in and pressed Haan; the waiting list was then empty and Test Customer's balance Rs 1,300; opening the link again was refused ("already answered"). Screenshots, with the link covered: `venture/evidence/connector/`.
- 17 Dec 2026, 10:31 UTC, founder's "han": **production deploy** of the per-entry link and connector fixes. `npm test`: 442 passed, 18 skipped. Version `634b7e64-8c7e-4e4e-bc2e-c5edd1ae4e8d` on `ledger-desk-prod`; no new migrations (020 to 024 were already on production, checked in Neon). `/status`: Product working, Database working, but "Version unknown", because the Worker had no version-metadata binding. Fixed in `wrangler.jsonc` (`version_metadata` for every environment); the next deploy shows the version.
- 17 Dec 2026, 14:10 UTC, deployed by the founder herself: **production** version `29aa5662-0b97-4701-a201-ec9566431873` on `ledger-desk-prod`, startup 220 ms, with the version-metadata binding. It carries the load fix (one Better Auth per isolate, one pool per request) and the second AI review fixes (answers claim the entry atomically, error names only in logs, the day list reads one day, balances in one pass, forget ends the pool). No migrations. Staging before it: `aac9d247` and then the review fixes a and b; load test run 3 on staging posted 150 of 150. To check: `/status` should now show the version.
- 19 Dec 2026, about 04:00 Karachi (20 Dec), deployed by the founder herself after she fixed her Cloudflare login (her first two tries that evening were refused with "Authentication error": wrangler was signed in to another account): **staging** version `25c61f65-064a-40af-b62b-557d254ba2b7` on `ledger-desk-staging`, staging smoke **10/10 PASS**; then **production** version `d753c04e-51cc-4bb2-bbaf-66ca28720b8f` on `ledger-desk-prod` (startup 345 ms, crons and the three workflows). It carries `show_shop_rules` (owner only), the no-form approve fix (2a5b081) and the strip-only fixes. Her laptop the same evening: typecheck clean, `npm test` 455 passed, 20 skipped.
