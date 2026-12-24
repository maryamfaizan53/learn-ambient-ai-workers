# Cost report: slice 2 (step 18)

> Measured on 13 December 2026 (Karachi) on the founder's laptop with `npm run jobs`, run 3: 50 made-up jobs on Groq `openai/gpt-oss-120b`, writing to Neon dev under a made-up shop (`jobs-f8c80ead`). Runs 1 and 2 are **not** counted because each exposed a bug (see `step-18-build-the-durable-worker/NOTES.md`).

## Result

| Kind of work | Jobs | Right | Avg tokens in | Avg tokens out | Avg cost per job, list price (USD) | Paid on Groq's free plan |
|---|---|---|---|---|---|---|
| Udhaar entry ("sahi hai?" question; the owner's "haan" is code, with no model call) | 30 | 30 | 508 | 106 | 0.000317 | $0 |
| Repayment | 10 | 10 | 501 | 132 | 0.000337 | $0 |
| "Kis ka kitna baaki hai" | 10 | 10 | 559 | 163 | 0.000378 | $0 |
| **All 50** | 50 | **50** | | | **$0.0167 in total** | $0 |

"Right" is scored by code. For an entry, the question must show the right name and amount, offer no wrong merge, and use the right kind. For a balance question, every customer must appear with exactly the expected balance. These checks run on made-up phrasing, which is cleaner than real owners' messages, so real accuracy will be lower until it is measured on real (consented) messages.

## What it means for a pilot shop

- **Per shop at the partner's reported volumes** (10 to 25 udhaar entries a day, quoted, not counted) works out to about 450 to 750 entries a month. That is about $0.15 to $0.25 at list price, roughly Rs 40 to Rs 70 a month, if the free plan were not used.
- **The founder's choice is to stay free** ("mjhe free me karna hai sub", 13 Dec 2026). Groq's free plan gives gpt-oss-120b 200K tokens and 1K requests a day ([rate limits](https://console.groq.com/docs/rate-limits), checked 13 Dec 2026; the page says to check the account's own Limits page). At about 650 tokens and 2 requests a job, that is **about 300 jobs a day for the whole company**: roughly 10 to 12 shops at 25 entries a day. It is enough for the 5-shop pilot, and it is the ceiling for growing while free. The coordinator's daily token cap is set at 180,000 to stay under it.
- **Cloudflare's free plan:** Workflows allow 10 ms of CPU per step and keep instance state for 3 days ([limits](https://developers.cloudflare.com/workflows/reference/limits/), checked 13 Dec 2026). The Pi worker's CPU per message on the free plan is **not measured yet**, so it is a risk to check on the dev deploy.

## Compared with the step 13 cost model (`venture/toolkit/cost-model`)

| Item | Cost model (guessed) | Measured now | Why it differs |
|---|---|---|---|
| Text message to entry, tokens in / out | 2,500 / 250 (Claude Haiku) | 508 / 106 (Groq gpt-oss-120b) | Short instructions and one small tool; Groq's free model instead of Haiku |
| WhatsApp replies per entry | 0 (decision b: a daily summary) | 1 ("sahi hai?") | The founder chose to confirm each entry in step 17 |
| Model cost | Haiku list price | $0 on the free plan, within about 300 jobs a day | The founder's choice to stay free |

**Not yet changed in the cost model:** the model, the tokens and the replies per entry. Updating them changes the step 13 result: more WhatsApp replies, but less model cost. This is the founder's to approve next.
