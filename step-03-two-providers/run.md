# Run: the same bill read on each provider (step 3)

One real call of the bills duty on each provider, taken from `evals/recorded/qualification/`. It is the same case, `bills-copy-1`, run 1. Everything in it is synthetic. The picture is `trace.png`.

## groq-gateway: openai/gpt-oss-120b

| | |
| --- | --- |
| Trigger | `npm run qualify`, started by hand (nothing runs on its own until step 6) |
| Tenant | `qualification`, a made-up company for test calls |
| Duty | `watch-bills` |
| Provider and model | `groq-gateway`, `openai/gpt-oss-120b` |
| Tools called | none: the document is in the prompt |
| Alerts raised | none |
| Stop reason | answered |
| Request ID | `5249ce49-a2a0-4442-b172-982749d05105` |
| Sent and finished | 2026-12-25T01:30:06.058Z, 2026-12-25T01:30:07.248Z |
| Tokens | 220 in, 175 out |
| Cost | $0.00020 |

```json
{"source_id":"sb-doc-q01","supplier":"Karachi Dairy","invoice":"KD-1182","amount_pkr":43250,"due_date":"2027-03-11"}
```

## workers-ai: @cf/openai/gpt-oss-120b

| | |
| --- | --- |
| Trigger | `npm run qualify`, started by hand (nothing runs on its own until step 6) |
| Tenant | `qualification`, a made-up company for test calls |
| Duty | `watch-bills` |
| Provider and model | `workers-ai`, `@cf/openai/gpt-oss-120b` |
| Tools called | none: the document is in the prompt |
| Alerts raised | none |
| Stop reason | answered |
| Request ID | `21a10c4b-8e2b-4787-9296-6f69004643eb` |
| Sent and finished | 2026-12-24T00:05:48.661Z, 2026-12-24T00:05:57.112Z |
| Tokens | 213 in, 271 out |
| Cost | $0.00028 |

```json
{"source_id":"sb-doc-q01","supplier":"Karachi Dairy","invoice":"KD-1182","amount_pkr":43250,"due_date":"2027-03-11"}
```

The full results, 60 runs for each duty and model, are in `evals/qualification/records/`.
