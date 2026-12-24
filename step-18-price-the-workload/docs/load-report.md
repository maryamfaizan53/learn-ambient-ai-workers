# Load report (step 35)

> **Run 3 (17 Dec 2026): 150 of 150 posted at ten times pilot volume, no failures.** Run 1 had failed on the Free plan's CPU limit (26 of 150); run 2 posted 146. The founder runs `npm run load-test` on staging (10x pilot volume: 150 entries in one burst, 5 at a time, made-up shop only), pastes the output here, and notes what broke first and what was changed. Cost: no model calls (the API path), so Groq tokens are 0; Neon and Cloudflare free plans.

| Run | Entries | Time | p50 | p95 | Failures | What broke first | What changed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 (17 Dec, 11:15 UTC, staging, founder's run) | 26 of 150 posted, 5 at a time | 133.8 s (0.2 a second) | 11,732 ms | 12,509 ms (max 12,682) | 124 × HTTP 503; the balances read afterwards was also 503 | **Cloudflare answered 503 from the 1st minute.** The Free plan's CPU limit per request, confirmed with `wrangler tail` | Nothing yet: the fix is the founder's decision (below) |
| 2 (17 Dec, about 12:15 UTC, staging, founder's run, after change 1) | 146 of 150 posted, 5 at a time | 300.7 s (0.5 a second) | 10,033 ms | 10,754 ms (max 11,432) | 4 × HTTP 503 (2.7%); balances read afterwards HTTP 200 | CPU limit, now rare | Change 1 (one Better Auth per isolate, one pool per request) |
| 3 (17 Dec, about 14:00 UTC, staging, founder's run, after the review fixes) | **150 of 150 posted**, 5 at a time | 318.6 s (0.5 a second) | 10,518 ms | 11,198 ms (max 11,480) | none; balances read afterwards HTTP 200 | Nothing broke | Review fixes: answers claim the entry atomically, the day list reads one day, balances in one pass |

## What run 1 means (17 Dec 2026)

- **At ten times pilot volume, the product does not hold.** 83% of the entries failed and even the ones that worked took about 12 s each. This is a real finding, recorded as it happened; it does not pass the step 35 load target yet.
- Nothing was posted wrongly: a failed propose or confirm posts nothing, and the one-time message ids stop a retry from posting twice.
- The 503 comes from Cloudflare, not from Ledger Desk's code (it never answers 503 on these routes). On the Free plan, a Worker that uses too much CPU in one request gets 503 ("exceeded resource limits"). Each entry signs the bearer token, opens a Neon connection and runs the door's checks, which may pass the limit when 5 arrive together.
- Options, to decide after the cause is confirmed (the founder's choice): (a) make each request lighter (one Neon connection per request, cache the session check); (b) Workers Paid (USD 5 a month, much higher CPU limit), which ends "everything stays free"; (c) accept a lower load target for the pilot, written with its reason.

## Cause confirmed (17 Dec 2026, about 16:02 Karachi)

`wrangler tail --env staging` during a run showed `POST /api/v1/udhaar/confirm - Exceeded CPU Limit` and `GET /api/v1/balances - Exceeded CPU Limit`, each with "Error: Worker exceeded CPU time limit". Some confirms in the same second were `Ok`. So even a single read of the balances can pass the Free plan's CPU limit when requests come close together. A second run with 1 at a time did not finish: the founder's connection was reset (`fetch failed`, `ECONNRESET`) before any result, so there is no number for it.

The decision between (a), (b) and (c) above is the founder's, and is recorded in the decision log when she makes it.

## Change 1 (17 Dec 2026, founder's "a")

- Measured locally: a new Better Auth instance used **20 to 40 ms of CPU** on its first session check; a reused one about **2 ms**. The Worker built a new one on every request.
- Now one Better Auth instance lives for the isolate. Each request still uses its own database pool: the instance sends queries to the pool of the request it runs in (`requestAuth` in `src/auth/better-auth.ts`, test `test/auth/request-auth.test.ts`).
- `/api/v1` and `/mcp` now use one pool per request for both Better Auth and the books (was two).
- Not yet measured on Cloudflare: run 2 after the staging deploy.

## Run 2 against the service level (17 Dec 2026)

- **97.3% of entries posted** (146 of 150) at ten times pilot volume, against 17% in run 1. The 4 failures were 503s (the CPU limit, now rare); nothing was posted twice or wrongly, and a shop's entry that fails waits for a retry.
- Each propose + confirm took about **10 s** (two requests, about 5 s each). This is waiting on the database across the network, not CPU. The service level the founder chose is a reply within **1 minute** for 95% of entries (`service-levels.md`), so 10 s is inside it.
- **Reading:** on the founder's own service level, run 2 passes at ten times pilot volume. Still to do: the same change on production (needs her yes), and, if the shops find 5 s a reply slow, fewer database round trips per request (not needed for the target).

## Run 3 (17 Dec 2026)

150 of 150 posted, no failures, about 10.5 s for each propose + confirm, inside the founder's 1-minute service level. One run is one sample: the Free plan's CPU limit can still turn away a request now and then (run 2 had 4), and a turned-away entry posts nothing and can be sent again. Still on staging only; production gets these changes with the founder's yes.
