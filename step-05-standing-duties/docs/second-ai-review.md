# Second AI code review (step 35), 17 Dec 2026

**Reviewer:** ChatGPT, run by the founder on the GitHub `main` branch, read-only, without Claude's grades. Scope she gave it: security, owner approval, tenant isolation, secrets and load failures. **Weighed by:** Claude (co-founder), against the code. **What gets fixed is the founder's decision**, except where a rail is broken.

| # | Finding (reviewer's severity) | Checked against the code | Verdict | Action |
| --- | --- | --- | --- | --- |
| 1 | `door.ts` `confirmUdhaar`: "pending" is checked, then posted, with no atomic step (High) | True. Two answers at the same moment both saw "pending". The movement's idempotency key stopped a double posting, but two "yes" could create the customer twice, and a "yes" and a "no" together could both act. A new test (`test/dsor/answer-race.test.ts`) failed on the old code | **Confirmed.** Breaks the rail "a side effect never happens twice or without approval" | **Fixed** (rail): each answer moves the entry out of "pending" in one database step (`claim`, `UPDATE … WHERE state = 'pending'`); the losing answer gets the result. Contract test for every store |
| 2 | `entry-link.ts`: the one-time check is per link, not per entry, so two links for one entry both pass (High) | Partly. Each link checks the entry is still waiting, so a second link is refused after the first answer; only the "at the same moment" case remained, which is finding 1 | **Same root as 1**; fixed by 1 | None more |
| 3 | `native-neon.ts`: customer creation before the idempotency check (Medium) | True, part of 1 | Fixed by 1 | None more |
| 4 | `/admin/payment` and `/admin/export` take a company id from the request (Medium) | True, by design: founder-only routes behind `ADMIN_TOKEN` (32+ characters, constant-time compare), never reachable from a shop's sign-in or the model, and every use is audited | **Accepted risk**, already documented | Founder's choice whether to add more (for example a second factor) |
| 5 | Error messages written to logs raw (Medium) | True: a WhatsApp or database error message can quote a phone number or a value | **Confirmed** (privacy rule) | **Fixed:** logs keep the error's name only (`errName` in the worker; the door's lesson log) |
| 6 | Logs carry company ids and correlation ids (Low) | True, intended: ids only, no names, amounts or message text | Accepted | None |
| 7 | No literal secrets in the code; `.env`, `.dev.vars` and logs ignored | True | Agreed | None |
| 8 | `listMovements` reads a shop's whole history; `balances` and `dailyList` filter it in code (High) | True. At pilot size it is cheap; it grows every month | **Confirmed** | **Fixed (founder's "dono")**: every adapter's `listMovements` takes a time range, cut in SQL for Neon (contract test for all adapters); the day's list asks for one Karachi day only; balances now group the entries in one pass (was one pass per customer). Balances still read every entry, because each balance cites the entries behind it: limiting that is a product decision |
| 9 | Review screens fetch everything, then show 50 (Medium) | True; the waiting list is small, the balances part is finding 8 | Confirmed | Covered by 8 as far as it goes |
| 10 | Each conversation (Durable Object) keeps its own Neon pool; `forget` doesn't close it (Medium) | True for `forget`. Idle connections already close after 30 s (the Neon driver's default), so a quiet conversation holds no connection | **Partly confirmed** | **Fixed (founder's "dono")**: `forget` ends the pool |
| 11 | The night jobs loop over shops one by one (Medium) | True; fine for 5 shops, slow for hundreds | Confirmed, not urgent | Later (fan out with Queues) |

**Reviewer's own limits (its words, summarised):** static reading only; no live Neon, concurrency or load run; "not proof that every possible exploit has been ruled out". Claude's checks add the race test and the full suite (448 passed), not a proof either.

**What I changed because of the review:** findings 1 to 3 and 5 (rails), then 8 and 10 (founder's "dono", 17 Dec 2026). Tests: `test/dsor/answer-race.test.ts` (fails on the old code), `claim` in `test/contract/door-store.contract.ts`.
