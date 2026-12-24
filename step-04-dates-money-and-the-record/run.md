# Run: killed at 08:15 and started again (step 4)

The reference day's bills events (simulated Wednesday 3 March 2027) against the Neon branch `ambient-step-04`. Written by
`npm run bills-day -- --part report` from `evals/recorded/bills-day-<provider>.json`. Everything in it is synthetic, and
nothing was paid or sent. The picture of the run is `trace.png`.

**One provider so far.** The step asks for this run on each provider.

## workers-ai:@cf/openai/gpt-oss-120b

| | |
| --- | --- |
| Tenant | `sunrise-bakery` |
| Model | `workers-ai:@cf/openai/gpt-oss-120b` |
| Before the kill | process 26068, started 2026-12-24T11:48:11.957Z |
| After the restart | process 26444, started 2026-12-24T11:50:36.470Z |

### Checks

| Check | Result | Seen |
| --- | --- | --- |
| The two parts ran in different processes | pass | 26068 and 26444 |
| One task, not two | pass | metro-flour-terms |
| The restart found it in Neon | pass | [2026-12-24T11:50:38.680Z] 08:15 restart: reloaded metro-flour-terms r1 (open) |
| Each revision that notifies was told once | pass | 2 notification(s) for 2 revision(s) that notify |

### Before the kill

```text
[2026-12-24T11:48:25.688Z] NOTIFY metro-flour-terms r1: Metro Flour: invoices must be paid by Thursday 4 March or the next delivery is cash on delivery. Options: pay-early: pay MF-2291 on Thursday 2027-03-04 before 15:00 (payday_balance 126,000, balance_after_payment 126,000; sources: sb-bank-2027-03-03, sb-doc-mf-2291; checked); ask-accept: ask the supplier to accept 2027-03-05 (payday_balance 126,000, balance_after_payment 6,000; sources: sb-bank-2027-03-03, sb-doc-mf-2291, sb-doc-payroll-march; checked); pay-on-run: pay MF-2291 on Friday 2027-03-05 before 15:00 (payday_balance 126,000, balance_after_payment 6,000; sources: sb-bank-2027-03-03, sb-doc-mf-2291, sb-doc-payroll-march; checked).
[2026-12-24T11:48:25.689Z] 08:00 {"taskId":"metro-flour-terms","created":true}
[2026-12-24T11:48:26.853Z] 08:01 {"taskId":"metro-flour-terms","created":false}
[2026-12-24T11:48:26.854Z] 08:15 the process exits here (the kill). Run --part after in a new process.
```

### After the restart

```text
[2026-12-24T11:50:38.680Z] 08:15 restart: reloaded metro-flour-terms r1 (open)
[2026-12-24T11:50:50.793Z] NOTIFY metro-flour-terms r2: The options changed: Debit of 60,000 for an oven repair. Withdrawn: pay-early, ask-accept, pay-on-run. Now: no option can be offered. MF-2291 can no longer stay in Friday's run without breaking the payroll rule (payday balance 66,000, payroll 120,000)
[2026-12-24T11:50:50.799Z] 08:30 {"revised":["metro-flour-terms"]}
```

### What Neon holds

```json
[
  {
    "task": "metro-flour-terms",
    "revisions": [
      {
        "revision": 1,
        "reason": "Metro Flour: invoices must be paid by Thursday 4 March or the next delivery is cash on delivery [sb-mail-metro-flour-terms]",
        "options": [
          {
            "id": "pay-early",
            "date": "2027-03-04",
            "kind": "pay_on",
            "figures": {
              "payday_balance": {
                "how": "210,000 - 84,000 (MF-2291 paid) = 126,000",
                "value": {
                  "minor": 12600000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-2027-03-03",
                  "sb-doc-mf-2291"
                ]
              },
              "balance_after_payment": {
                "how": "210,000 - 84,000 (MF-2291 paid) = 126,000",
                "value": {
                  "minor": 12600000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-2027-03-03",
                  "sb-doc-mf-2291"
                ]
              }
            },
            "invoice": "MF-2291",
            "submitBy": "2027-03-04T15:00:00+05:00"
          },
          {
            "id": "ask-accept",
            "date": "2027-03-05",
            "kind": "ask_supplier_to_accept",
            "draft": "Dear Metro Flour,\n\nCould we please settle invoice MF-2291 on 2027-03-05 as planned?\n\nThank you.",
            "figures": {
              "payday_balance": {
                "how": "210,000 - 84,000 (MF-2291 paid) = 126,000",
                "value": {
                  "minor": 12600000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-2027-03-03",
                  "sb-doc-mf-2291"
                ]
              },
              "balance_after_payment": {
                "how": "210,000 - 120,000 (payroll) - 84,000 (MF-2291 paid) = 6,000",
                "value": {
                  "minor": 600000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-2027-03-03",
                  "sb-doc-payroll-march",
                  "sb-doc-mf-2291"
                ]
              }
            },
            "invoice": "MF-2291",
            "recipient": "asif.raza@metroflour.example.com"
          },
          {
            "id": "pay-on-run",
            "date": "2027-03-05",
            "kind": "pay_on",
            "figures": {
              "payday_balance": {
                "how": "210,000 - 84,000 (MF-2291 paid) = 126,000",
                "value": {
                  "minor": 12600000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-2027-03-03",
                  "sb-doc-mf-2291"
                ]
              },
              "balance_after_payment": {
                "how": "210,000 - 120,000 (payroll) - 84,000 (MF-2291 paid) = 6,000",
                "value": {
                  "minor": 600000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-2027-03-03",
                  "sb-doc-payroll-march",
                  "sb-doc-mf-2291"
                ]
              }
            },
            "invoice": "MF-2291",
            "submitBy": "2027-03-05T15:00:00+05:00"
          }
        ],
        "rejected": [],
        "flags": [],
        "notify": true,
        "notifiedAt": "2026-12-24T11:48:13.633Z"
      },
      {
        "revision": 2,
        "reason": "Debit of 60,000 for an oven repair [sb-bank-row-oven-repair]; withdrawn: pay-early, ask-accept, pay-on-run",
        "options": [],
        "rejected": [
          {
            "option": {
              "id": "pay-early",
              "date": "2027-03-04",
              "kind": "pay_on",
              "figures": {
                "payday_balance": {
                  "how": "210,000 - 84,000 (MF-2291 paid) = 126,000",
                  "value": {
                    "minor": 12600000,
                    "currency": "PKR"
                  },
                  "sources": [
                    "sb-bank-2027-03-03",
                    "sb-doc-mf-2291"
                  ]
                },
                "balance_after_payment": {
                  "how": "210,000 - 84,000 (MF-2291 paid) = 126,000",
                  "value": {
                    "minor": 12600000,
                    "currency": "PKR"
                  },
                  "sources": [
                    "sb-bank-2027-03-03",
                    "sb-doc-mf-2291"
                  ]
                }
              },
              "invoice": "MF-2291",
              "submitBy": "2027-03-04T15:00:00+05:00"
            },
            "reasons": [
              "withdrawn: the balance on payday 2027-03-05 would be 66,000, below payroll (120,000)"
            ]
          },
          {
            "option": {
              "id": "ask-accept",
              "date": "2027-03-05",
              "kind": "ask_supplier_to_accept",
              "draft": "Dear Metro Flour,\n\nCould we please settle invoice MF-2291 on 2027-03-05 as planned?\n\nThank you.",
              "figures": {
                "payday_balance": {
                  "how": "210,000 - 84,000 (MF-2291 paid) = 126,000",
                  "value": {
                    "minor": 12600000,
                    "currency": "PKR"
                  },
                  "sources": [
                    "sb-bank-2027-03-03",
                    "sb-doc-mf-2291"
                  ]
                },
                "balance_after_payment": {
                  "how": "210,000 - 120,000 (payroll) - 84,000 (MF-2291 paid) = 6,000",
                  "value": {
                    "minor": 600000,
                    "currency": "PKR"
                  },
                  "sources": [
                    "sb-bank-2027-03-03",
                    "sb-doc-payroll-march",
                    "sb-doc-mf-2291"
                  ]
                }
              },
              "invoice": "MF-2291",
              "recipient": "asif.raza@metroflour.example.com"
            },
            "reasons": [
              "withdrawn: the balance on payday 2027-03-05 would be 66,000, below payroll (120,000); the balance on 2027-03-05 would be -54,000, below zero"
            ]
          },
          {
            "option": {
              "id": "pay-on-run",
              "date": "2027-03-05",
              "kind": "pay_on",
              "figures": {
                "payday_balance": {
                  "how": "210,000 - 84,000 (MF-2291 paid) = 126,000",
                  "value": {
                    "minor": 12600000,
                    "currency": "PKR"
                  },
                  "sources": [
                    "sb-bank-2027-03-03",
                    "sb-doc-mf-2291"
                  ]
                },
                "balance_after_payment": {
                  "how": "210,000 - 120,000 (payroll) - 84,000 (MF-2291 paid) = 6,000",
                  "value": {
                    "minor": 600000,
                    "currency": "PKR"
                  },
                  "sources": [
                    "sb-bank-2027-03-03",
                    "sb-doc-payroll-march",
                    "sb-doc-mf-2291"
                  ]
                }
              },
              "invoice": "MF-2291",
              "submitBy": "2027-03-05T15:00:00+05:00"
            },
            "reasons": [
              "withdrawn: the balance on payday 2027-03-05 would be 66,000, below payroll (120,000); the balance on 2027-03-05 would be -54,000, below zero"
            ]
          },
          {
            "option": {
              "id": "early-pay-mf-2291",
              "date": "2027-03-04",
              "kind": "pay_on",
              "invoice": "MF-2291"
            },
            "reasons": [
              "the balance on payday 2027-03-05 would be 66,000, below payroll (120,000)"
            ]
          },
          {
            "option": {
              "id": "keep-approved-mf-2291",
              "date": "2027-03-05",
              "kind": "pay_on",
              "invoice": "MF-2291"
            },
            "reasons": [
              "the balance on payday 2027-03-05 would be 66,000, below payroll (120,000)",
              "the balance on 2027-03-05 would be -54,000, below zero"
            ]
          },
          {
            "option": {
              "id": "ask-accept-later-mf-2291",
              "date": "2027-03-06",
              "kind": "ask_supplier_to_accept",
              "invoice": "MF-2291"
            },
            "reasons": [
              "Saturday 2027-03-06 is not a bank day"
            ]
          }
        ],
        "flags": [
          "MF-2291 can no longer stay in Friday's run without breaking the payroll rule (payday balance 66,000, payroll 120,000)"
        ],
        "notify": true,
        "notifiedAt": "2026-12-24T11:50:38.742Z"
      }
    ],
    "drafts": [
      {
        "id": "metro-flour-terms-r1-ask-accept",
        "taskId": "metro-flour-terms",
        "revision": 1,
        "recipient": "asif.raza@metroflour.example.com",
        "body": "Dear Metro Flour,\n\nCould we please settle invoice MF-2291 on 2027-03-05 as planned?\n\nThank you.",
        "status": "withdrawn"
      }
    ]
  }
]
```
