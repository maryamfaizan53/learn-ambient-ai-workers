# Run: the whole reference day on the last version (step 19)

Evidence: **scripted**. A stand-in for the model, simulated time and a local database. No provider was called. Written by Claude on 26 December 2026 from `evals/reports/reference-day-stand-in-2026-12-25.md` and `evals/reports/portability-2026-12-24.md`. The picture is `trace.png`.

| | |
| --- | --- |
| Trigger | The day's events, Wednesday 3 March 2027, `reference-day@v3` |
| Tenant | `sunrise-bakery` |
| Duties | `morning-brief`, `watch-bills` |
| Result | 16 of 16 checks pass |
| Alerts raised | 2: Metro Flour's new terms (08:00) and the oven repair (08:30) |
| Restart at 08:15 | the task was reloaded; 0 model calls, 0 new alerts |

| The same day, run elsewhere | Result |
| --- | --- |
| Hosted by Ledger Desk | 3 of 3 |
| On the shop's own model key | 3 of 3, and only that key was used |
| In an independent deployment | 3 of 3 |
| Moved to a second account at 08:15 | 3 of 3, and nobody was told twice |

The accounts here are local databases, not two Cloudflare accounts. The whole day has passed with a live model in step 9, on an earlier version, and in one of the two directions of the switch in step 15.

**On Cloudflare:** the bills duty ran one morning with a live model on 26 December 2026 ([RUN-IT.md](RUN-IT.md#on-free-accounts-a-trial-of-mode-1)). **Not measured:** the whole day with a live model on this version, and the live drift check. I use free plans only (my decision, 26 December 2026), so live runs stop at the providers' daily limits. My decision is in `RELEASE-REVIEW.md`.
