# One shop's month of watching

Written by `npm run workload` (counted 2026-12-24) from [workload.yaml](workload.yaml) and [workload-counts.json](workload-counts.json). Don't edit by hand.

**Read this first.** Nothing here is a real shop. My worker's requests are *counted*, on made-up days, with a scripted model. How many such days a month has is an *estimate*. The bills duty's cost for one request is *measured* on 60 graded runs. No live month has been run, so every total below is an **estimate**.

## What one day asks

| Day | Events | Mail and rows sorted by a model | Drafting requests | Briefs | Email checks | Monitoring checks | Alerts |
| --- | --- | --- | --- | --- | --- | --- | --- |
| reference-day@v3 | 61 | 4 | 2 | 1 | 3 | 3 | 2 |
| quiet-monday@v3 | 3 | 1 | 0 | 1 | 1 | 1 | 0 |
| quiet-tuesday@v3 | 3 | 3 | 0 | 1 | 2 | 2 | 0 |
| quiet-thursday-11@v3 | 2 | 1 | 0 | 1 | 1 | 1 | 0 |
| quiet-01@v1 | 16 | 5 | 0 | 1 | 4 | 2 | 0 |
| quiet-02@v1 | 15 | 3 | 0 | 1 | 2 | 2 | 0 |

Mail from newsletters, receipts and no-reply addresses is sorted by code. It costs no request and no check.

## The month at three volumes

1x is 2 (estimate) busy days, 20 (estimate) quiet days and 8 (estimate) closed days. 3x and 10x are the same month with 3 and 10 times the mail and bank rows; the brief stays once a day.

| No limit | 1x | 3x | 10x |
| --- | --- | --- | --- |
| Events | 278 | 834 | 2780 |
| Model requests | 86 | 214 | 662 |
| Email checks | 46 | 138 | 460 |
| Monitoring checks | 38 | 70 | 182 |
| Tasks for the owner | 2 | 6 | 20 |
| Alerts | 4 | 12 | 40 |
| Model, Rs | 12.88 | 22.28 | 55.18 |
| Runtime, Rs | 19.33 | 58.00 | 193.32 |
| My time, Rs | 33.33 | 33.33 | 33.33 |
| **Cost to me, Rs** | **65.54** | **113.61** | **281.83** |

With the allowance of 100 monitoring and 50 email checks:

| With the limit | 1x | 3x | 10x |
| --- | --- | --- | --- |
| Email checks used | 46 | 50 | 50 |
| Monitoring checks used | 38 | 70 | 100 |
| Cost to me, Rs | 65.54 | 107.30 | 246.54 |

A quiet day costs about $0.0020 of model: it still reads what arrives to decide that nothing matters.

## Cost of one accepted result

| Duty | Route | 1x | 3x | 10x | The owner's own minutes |
| --- | --- | --- | --- | --- | --- |
| Watch bills: one task with its options | workers-ai @cf/openai/gpt-oss-120b, for sorting and drafting | $0.00851, Rs 2.35 | $0.00851, Rs 2.35 | $0.00851, Rs 2.35 | Rs 1.88 a decision |
| Morning brief: one brief | the same model | $0.00135, Rs 0.37 | $0.00135, Rs 0.37 | $0.00135, Rs 0.37 | not timed |

A task carries the cost of everything that was read and came to nothing. Every result is taken as accepted, with 10% added for requests asked again. One request alone is measured: $0.000209 for a graded draft (60 of 60 accepted).

## What five prices leave (contribution for one shop, Rs)

| Price a month, Rs | 1x | 3x | 10x | Volume that uses up the price | Shops to cover $5 of hosting |
| --- | --- | --- | --- | --- | --- |
| 250.00 | 184.46 | 136.39 | -31.83 | 9x | 8 |
| 500.00 (my call) | 434.46 | 386.39 | 218.17 | 19x | 4 |
| 750.00 | 684.46 | 636.39 | 468.17 | 29x | 3 |
| 1000.00 | 934.46 | 886.39 | 718.17 | 40x | 2 |
| 1500.00 | 1434.46 | 1386.39 | 1218.17 | 61x | 1 |

With model prices doubled, Rs 500.00 leaves Rs 421.59 at 1x, Rs 364.12 at 3x, Rs 162.99 at 10x.

The add-on is Rs 500.00 beside the plan; together Rs 1000.00 a month.

## Where each number came from

- `busy_days`: 2. **estimate**: days like the reference day, with a bill problem on them; a pilot would count them
- `quiet_days`: 20. **estimate**: the other working days, like the five quiet days of step 17
- `closed_days`: 8. **estimate**: no brief and no mail on these
- `route`: workers-ai @cf/openai/gpt-oss-120b. **decided**: the incumbent (evals/league); passed 60 of 60 for watch-bills
- `usd_per_mtok_in`: 0.35. **documented**: https://developers.cloudflare.com/workers-ai/platform/pricing/ (22 Dec 2026)
- `usd_per_mtok_out`: 0.75. **documented**: https://developers.cloudflare.com/workers-ai/platform/pricing/ (22 Dec 2026)
- `draft`: 214 tokens in, 179 out. **measured**: evals/qualification/records/workers-ai__cf_openai_gpt-oss-120b__watch-bills.yaml
- `sort`: 314 tokens in, 179 out. **estimate**: in: the prompt's characters divided by 4, counted; out: as for a draft
- `brief`: 2784 tokens in, 332 out. **estimate**: a level-0 answer's measured average (24 runs on Groq, 23 Dec 2026): the brief reads the same sources
- `retries`: 1.1. **estimate**: one request in ten is asked again; the 60 measured runs needed none
- `usd_per_shop_month_1x`: 0.07. **estimate**: ../docs/serverless-vs-always-on.md, an illustrative shop at list prices
- `founder_minutes_per_shop_month`: 10. **estimate**: not timed yet
- `founder_rate_pkr_hour`: 200.00. **decided**: my own rate, Academy decision log, 17 Dec 2026
- `owner_minutes_per_decision`: 0.225. **measured**: median 13.5 seconds, one person and three items (step 8's session, 24 Dec 2026)
- `owner_rate_pkr_hour`: 500.00. **estimate**: what an hour of the owner's is worth; ask a real one
- `usd_to_pkr`: 276.17. **documented**: https://www.brecorder.com/news/40454555 (interbank close, week of 21 Dec 2026)
- `fixed_usd_month`: 5. **documented**: Workers Paid, https://developers.cloudflare.com/workers/platform/pricing/ (Dec 2026); the database is on a free plan today

## What isn't in it

- The fee JazzCash or Easypaisa takes on a payment, tax, and the cost of finding a shop.
- The browser and the computer (steps 13 and 14). They are off in this month: each needs its own live run before it has a cost.
- The database. It is on a free plan today; a paid plan is a fixed cost to add to `fixed_usd_month`.
- Extra manual investigation, which my call charges for separately.
