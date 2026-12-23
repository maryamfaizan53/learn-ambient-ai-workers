# Service levels (step 35)

> The founder's choice (16 Dec 2026, "3. a"). Measured from our own rows by `npm run service-levels -- 7` (founder-only; prints shop ids and percentages, never names or amounts). Code: `src/ops/service-levels.ts`, tests in `test/ops/`.

| Service level | Target | Measured from | Alert (symptom) |
| --- | --- | --- | --- |
| A reply to an entry within **1 minute** | 95% of entries | `usage_events.duration_ms` (migration 016), from the message arriving to the reply | fewer than 95% in the last 7 days |
| The night list **on time** (queued by 12:45 AM Karachi, 15 minutes after the 12:30 run) | 95% of shop-nights | `owner_messages` rows with a `-dailylist-` key, `created_at` | fewer than 95% in the last 7 days |

**Where alerts go:** the founder runs `npm run service-levels` every Monday with the weekly brief (step 42). **Gap:** no automatic push of an alert yet; the weekly metrics brief (step 42) will carry it.

**Honest limits:** durations exist only from the release with migration 016; earlier rows have none. Since the founder sends the night list by hand during the pilot, "on time" measures when it was queued, not when the shop received it.

## Logs and traces

Every job logs one JSON line with `companyId`, `correlationId`, `kind` and `ms`, never message text (`src/worker/index.ts`). The same `correlationId` is on the job's usage row. **Gap:** these are plain JSON logs, not exported in the OpenTelemetry format, and AI Gateway isn't in use (Groq is called directly), so a trace across Workflows and the model provider has to be joined by hand on the correlation id.
