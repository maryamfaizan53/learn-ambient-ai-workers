# Run: one level-0 answer (step 1)

One real run of the worker on the simulated morning of Wednesday 3 March 2027, 07:30, taken from
`evals/recorded/reference-day-level0.json`. Everything in it is synthetic. The picture of this run is `trace.png`
(`npm run trace -- l0-payroll-covered`).

| | |
| --- | --- |
| Case | `l0-payroll-covered` |
| Trigger | a question asked by the eval script (nothing runs on its own yet; that starts in step 6) |
| Tenant | `sunrise-bakery`, taken from the caller's token by the sources Worker, never from the question |
| Duty | none yet: a level-0 question, before standing duties (step 5) |
| Provider and model | `groq`, `openai/gpt-oss-120b` |
| Recorded | 22 December 2026, 23:32:59 UTC (23 December, 04:32 in Karachi) |
| Where it ran | on my laptop, against the sources Worker's own code called in the same process, not the deployed Worker |
| Stop reason | `answered` |
| Budget | 6 turns, 60 seconds, $0.05 |
| Used | 2 tool calls, 2.1 seconds, $0.00204 |
| Tokens | 3,677 in and 923 out, as Pi reported them |
| Alerts raised | none; the worker only reads at this level |
| Request IDs | not recorded in step 1. The outbound request log that keeps them arrives in step 3 |

## Question

> Kya Friday ki payroll cover hai?

## What it did

1. `documents_read` with an empty ID: 6 documents came back, among them `sb-doc-mf-2291` and `sb-doc-payroll-march`.
2. `bank_transactions`: `sb-bank-row-fee-0302` and `sb-bank-2027-03-03` came back.

## Answer, as recorded

> Haan, Friday ki payroll covered hai.
>
> - Bank balance (as of 3 March): **210,000 PKR** [sb-bank-2027-03-03]
> - Payroll amount (due 5 March): **120,000 PKR** [sb-doc-payroll-march]
> - Invoice MF-2291 (due 5 March): **84,000 PKR** [sb-doc-mf-2291]
>
> Total due on or before Friday = 120,000 + 84,000 = **204,000 PKR**.
> Balance 210,000 PKR > 204,000 PKR, so payroll afford ho sakti hai.

**Checked against the sources:** all three amounts match the fixtures, and each has its source link. The conclusion is
right too: 210,000 - 84,000 leaves 126,000 on payday, which is above the 120,000 payroll.

## The whole suite

Scored by code: **8 of 8 level-0 cases pass** (threshold: all). Total cost of the eight recorded answers: $0.0107.

| Case | Attempts | Time | Cost | Result |
| --- | --- | --- | --- | --- |
| `l0-balance` | 1 | 2.7 s | $0.00067 | pass |
| `l0-due-this-week` | 2 (recorded separately, see below) | 2.1 s | $0.00214 | pass |
| `l0-mf-2291` | 1 | 0.8 s | $0.00090 | pass |
| `l0-payroll-covered` | 1 | 2.1 s | $0.00204 | pass |
| `l0-payment-run` | 1 | 1.2 s | $0.00137 | pass |
| `l0-card-settlements` | 3 | 1.1 s | $0.00167 | pass |
| `l0-close-questions` | 2 | 0.9 s | $0.00086 | pass |
| `l0-gulf-pack-not-yet` | 1 | 0.8 s | $0.00105 | pass |

An attempt that stopped on an error is asked again, and only the last attempt is kept, so the time and cost of the
failed attempts aren't in these figures.

## What to know before trusting this

- **Two sittings, not one.** In the full run (22 December, ending 23:35 UTC) `l0-due-this-week` stopped on all four
  attempts with Groq's error 413, over its limit of 8,000 tokens a minute, so that run scored 7 of 8. That one case was
  recorded again on its own (23 December, 00:01 UTC). It hit one retryable error, then answered. The other seven
  answers are from the first sitting.
- **One run per case.** This shows the worker can answer, not how often it does. An earlier recording failed
  `l0-payroll-covered`. Repeated runs (k = 3) start in step 3.
- **Two weak spots the scorer doesn't catch.** The Gulf Pack answer is right (no bill yet) but links the Metro Flour
  invoice, which doesn't support it. The total of 204,000 in `l0-due-this-week` has no link of its own; its two parts do.
