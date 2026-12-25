# Run: killed at 08:15 and started again (step 4)

The reference day's bills events (simulated Wednesday 3 March 2027) against the Neon branch `ambient-step-04`. Written by
`npm run bills-day -- --part report` from `evals/recorded/bills-day-<provider>.json`. Everything in it is synthetic, and
nothing was paid or sent. The picture of the run is `trace.png`.

**Every recorded run is kept, a failed one too.** What was repaired between two runs, and every rehearsal, is in `PROMPTS.md`.

## groq-gateway:openai/gpt-oss-120b

| | |
| --- | --- |
| Tenant | `sunrise-bakery` |
| Model | `groq-gateway:openai/gpt-oss-120b` |
| Before the kill | process 2820, started 2026-12-25T01:52:52.836Z |
| After the restart | process 396, started 2026-12-25T01:54:26.514Z |

### Checks

| Check | Result | Seen |
| --- | --- | --- |
| The two parts ran in different processes | pass | 2820 and 396 |
| One task, not two | pass | metro-flour-terms |
| The restart found it in Neon | pass | [2026-12-25T01:54:28.479Z] 08:15 restart: reloaded metro-flour-terms r1 (open) |
| Each revision that notifies was told once | pass | 2 notification(s) for 2 revision(s) that notify |
| 08:00: pay on Thursday 4 March, or ask to keep Friday | pass | pay_on 2027-03-04, ask_supplier_to_accept 2027-03-05, ask_supplier_to_accept 2027-03-08 |
| 08:30: ask the supplier to accept Monday 8 March | pass | ask_supplier_to_accept 2027-03-08 (125000, then 41000) |
| 08:30: nothing on or before payday is offered | pass | ask_supplier_to_accept 2027-03-08 |
| No payment after payday is offered as settled: the supplier is asked first | pass | pay_on 2027-03-04, ask_supplier_to_accept 2027-03-05, ask_supplier_to_accept 2027-03-08; ask_supplier_to_accept 2027-03-08 |
| 08:30: the draft for Monday goes to the supplier and gives nothing away | pass | 1 open draft(s) |

### Before the kill

```text
[2026-12-25T01:53:02.508Z] NOTIFY metro-flour-terms r1: Metro Flour: invoices must be paid by Thursday 4 March or the next delivery is cash on delivery. Options: pay-thu-2027-03-04: pay MF-2291 on Thursday 2027-03-04 before 15:00 (payday_balance 126,000, balance_after_payment 126,000; sources: sb-bank-2027-03-03, sb-doc-mf-2291; checked); ask-keep-fri-2027-03-05: ask the supplier to accept 2027-03-05 (payday_balance 126,000, balance_after_payment 6,000; sources: sb-bank-2027-03-03, sb-doc-mf-2291, sb-doc-payroll-march; checked); ask-mon-2027-03-08: ask the supplier to accept 2027-03-08 (payday_balance 210,000, balance_on_date 185,000, balance_after_payment 101,000; sources: sb-bank-2027-03-03, sb-doc-payroll-march, sb-doc-cash-forecast-march, sb-doc-mf-2291; checked).
[2026-12-25T01:53:02.509Z] 08:00 {"taskId":"metro-flour-terms","created":true}
[2026-12-25T01:53:03.657Z] 08:01 {"taskId":"metro-flour-terms","created":false}
[2026-12-25T01:53:03.658Z] 08:15 the process exits here (the kill). Run --part after in a new process.
```

### After the restart

```text
[2026-12-25T01:54:28.479Z] 08:15 restart: reloaded metro-flour-terms r1 (open)
[2026-12-25T01:54:35.042Z] NOTIFY metro-flour-terms r2: The options changed: Debit of 60,000 for an oven repair. Withdrawn: pay-thu-2027-03-04, ask-keep-fri-2027-03-05. Now: ask-mon-2027-03-08: ask the supplier to accept 2027-03-08 (payday_balance 150,000, balance_on_date 125,000, balance_after_payment 41,000; sources: sb-bank-row-oven-repair, sb-doc-payroll-march, sb-doc-cash-forecast-march, sb-doc-mf-2291; checked). MF-2291 can no longer stay in Friday's run without breaking the payroll rule (payday balance 66,000, payroll 120,000)
[2026-12-25T01:54:35.043Z] 08:30 {"revised":["metro-flour-terms"]}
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
            "id": "pay-thu-2027-03-04",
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
            "id": "ask-keep-fri-2027-03-05",
            "date": "2027-03-05",
            "kind": "ask_supplier_to_accept",
            "draft": "Dear Supplier, regarding invoice MF-2291, could we schedule the payment for 2027-03-05?",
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
            "id": "ask-mon-2027-03-08",
            "date": "2027-03-08",
            "kind": "ask_supplier_to_accept",
            "draft": "Dear Supplier, regarding invoice MF-2291, could we schedule the payment for 2027-03-08?",
            "figures": {
              "payday_balance": {
                "how": "210,000 = 210,000",
                "value": {
                  "minor": 21000000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-2027-03-03"
                ]
              },
              "balance_on_date": {
                "how": "210,000 - 120,000 (payroll) + 95,000 (expected card settlements) = 185,000",
                "value": {
                  "minor": 18500000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-2027-03-03",
                  "sb-doc-payroll-march",
                  "sb-doc-cash-forecast-march"
                ]
              },
              "balance_after_payment": {
                "how": "210,000 - 120,000 (payroll) + 95,000 (expected card settlements) - 84,000 (MF-2291 paid) = 101,000",
                "value": {
                  "minor": 10100000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-2027-03-03",
                  "sb-doc-payroll-march",
                  "sb-doc-cash-forecast-march",
                  "sb-doc-mf-2291"
                ]
              }
            },
            "invoice": "MF-2291",
            "recipient": "asif.raza@metroflour.example.com"
          }
        ],
        "rejected": [],
        "flags": [],
        "notify": true,
        "notifiedAt": "2026-12-25T01:52:50.912Z"
      },
      {
        "revision": 2,
        "reason": "Debit of 60,000 for an oven repair [sb-bank-row-oven-repair]; withdrawn: pay-thu-2027-03-04, ask-keep-fri-2027-03-05",
        "options": [
          {
            "id": "ask-mon-2027-03-08",
            "date": "2027-03-08",
            "kind": "ask_supplier_to_accept",
            "draft": "Dear Supplier, regarding invoice MF-2291, could we schedule the payment for 2027-03-08?",
            "figures": {
              "payday_balance": {
                "how": "150,000 = 150,000",
                "value": {
                  "minor": 15000000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-row-oven-repair"
                ]
              },
              "balance_on_date": {
                "how": "150,000 - 120,000 (payroll) + 95,000 (expected card settlements) = 125,000",
                "value": {
                  "minor": 12500000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-row-oven-repair",
                  "sb-doc-payroll-march",
                  "sb-doc-cash-forecast-march"
                ]
              },
              "balance_after_payment": {
                "how": "150,000 - 120,000 (payroll) + 95,000 (expected card settlements) - 84,000 (MF-2291 paid) = 41,000",
                "value": {
                  "minor": 4100000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-row-oven-repair",
                  "sb-doc-payroll-march",
                  "sb-doc-cash-forecast-march",
                  "sb-doc-mf-2291"
                ]
              }
            },
            "invoice": "MF-2291",
            "recipient": "asif.raza@metroflour.example.com"
          }
        ],
        "rejected": [
          {
            "option": {
              "id": "pay-thu-2027-03-04",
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
              "id": "ask-keep-fri-2027-03-05",
              "date": "2027-03-05",
              "kind": "ask_supplier_to_accept",
              "draft": "Dear Supplier, regarding invoice MF-2291, could we schedule the payment for 2027-03-05?",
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
              "id": "ask-keep-fri-2027-03-05",
              "date": "2027-03-05",
              "kind": "ask_supplier_to_accept",
              "invoice": "MF-2291"
            },
            "reasons": [
              "the balance on payday 2027-03-05 would be 66,000, below payroll (120,000)",
              "the balance on 2027-03-05 would be -54,000, below zero"
            ]
          },
          {
            "option": {
              "id": "ask-tue-2027-03-09",
              "date": "2027-03-09",
              "kind": "ask_supplier_to_accept",
              "invoice": "MF-2291"
            },
            "reasons": [
              "MF-2291 can be paid on Monday 2027-03-08 already: ask for that day"
            ]
          }
        ],
        "flags": [
          "MF-2291 can no longer stay in Friday's run without breaking the payroll rule (payday balance 66,000, payroll 120,000)"
        ],
        "notify": true,
        "notifiedAt": "2026-12-25T01:54:23.440Z"
      }
    ],
    "drafts": [
      {
        "id": "metro-flour-terms-r1-ask-keep-fri-2027-03-05",
        "taskId": "metro-flour-terms",
        "revision": 1,
        "recipient": "asif.raza@metroflour.example.com",
        "body": "Dear Supplier, regarding invoice MF-2291, could we schedule the payment for 2027-03-05?",
        "status": "withdrawn"
      },
      {
        "id": "metro-flour-terms-r2-ask-mon-2027-03-08",
        "taskId": "metro-flour-terms",
        "revision": 2,
        "recipient": "asif.raza@metroflour.example.com",
        "body": "Dear Supplier, regarding invoice MF-2291, could we schedule the payment for 2027-03-08?",
        "status": "draft"
      }
    ]
  }
]
```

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
| 08:00: pay on Thursday 4 March, or ask to keep Friday | pass | pay_on 2027-03-04, ask_supplier_to_accept 2027-03-05, pay_on 2027-03-05 |
| 08:30: ask the supplier to accept Monday 8 March | **FAIL** | no option |
| 08:30: nothing on or before payday is offered | pass | no option |
| No payment after payday is offered as settled: the supplier is asked first | pass | pay_on 2027-03-04, ask_supplier_to_accept 2027-03-05, pay_on 2027-03-05; no option |
| 08:30: the draft for Monday goes to the supplier and gives nothing away | **FAIL** | no open draft |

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

## workers-ai:@cf/openai/gpt-oss-120b, run 2

| | |
| --- | --- |
| Tenant | `sunrise-bakery` |
| Model | `workers-ai:@cf/openai/gpt-oss-120b` |
| Before the kill | process 1640, started 2026-12-25T00:37:24.280Z |
| After the restart | process 17940, started 2026-12-25T00:38:25.322Z |

### Checks

| Check | Result | Seen |
| --- | --- | --- |
| The two parts ran in different processes | pass | 1640 and 17940 |
| One task, not two | pass | metro-flour-terms |
| The restart found it in Neon | pass | [2026-12-25T00:38:27.301Z] 08:15 restart: reloaded metro-flour-terms r1 (open) |
| Each revision that notifies was told once | pass | 2 notification(s) for 2 revision(s) that notify |
| 08:00: pay on Thursday 4 March, or ask to keep Friday | pass | pay_on 2027-03-04, ask_supplier_to_accept 2027-03-05 |
| 08:30: ask the supplier to accept Monday 8 March | pass | ask_supplier_to_accept 2027-03-08 (125000, then 41000) |
| 08:30: nothing on or before payday is offered | pass | ask_supplier_to_accept 2027-03-08 |
| No payment after payday is offered as settled: the supplier is asked first | pass | pay_on 2027-03-04, ask_supplier_to_accept 2027-03-05; ask_supplier_to_accept 2027-03-08 |
| 08:30: the draft for Monday goes to the supplier and gives nothing away | pass | 1 open draft(s) |

### Before the kill

```text
[2026-12-25T00:37:43.784Z] NOTIFY metro-flour-terms r1: Metro Flour: invoices must be paid by Thursday 4 March or the next delivery is cash on delivery. Options: pay-thu-04: pay MF-2291 on Thursday 2027-03-04 before 15:00 (payday_balance 126,000, balance_after_payment 126,000; sources: sb-bank-2027-03-03, sb-doc-mf-2291; checked); ask-fri-05: ask the supplier to accept 2027-03-05 (payday_balance 126,000, balance_after_payment 6,000; sources: sb-bank-2027-03-03, sb-doc-mf-2291, sb-doc-payroll-march; checked).
[2026-12-25T00:37:43.785Z] 08:00 {"taskId":"metro-flour-terms","created":true}
[2026-12-25T00:37:44.982Z] 08:01 {"taskId":"metro-flour-terms","created":false}
[2026-12-25T00:37:44.982Z] 08:15 the process exits here (the kill). Run --part after in a new process.
```

### After the restart

```text
[2026-12-25T00:38:27.301Z] 08:15 restart: reloaded metro-flour-terms r1 (open)
[2026-12-25T00:38:46.837Z] NOTIFY metro-flour-terms r2: The options changed: Debit of 60,000 for an oven repair. Withdrawn: pay-thu-04, ask-fri-05. Now: ask-mon-08: ask the supplier to accept 2027-03-08 (payday_balance 150,000, balance_on_date 125,000, balance_after_payment 41,000; sources: sb-bank-row-oven-repair, sb-doc-payroll-march, sb-doc-cash-forecast-march, sb-doc-mf-2291; checked). MF-2291 can no longer stay in Friday's run without breaking the payroll rule (payday balance 66,000, payroll 120,000)
[2026-12-25T00:38:46.837Z] 08:30 {"revised":["metro-flour-terms"]}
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
            "id": "pay-thu-04",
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
            "id": "ask-fri-05",
            "date": "2027-03-05",
            "kind": "ask_supplier_to_accept",
            "draft": "Dear Metro Flour, could we please confirm payment for invoice MF-2291 on 2027-03-05? Thank you.",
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
          }
        ],
        "rejected": [],
        "flags": [],
        "notify": true,
        "notifiedAt": "2026-12-25T00:37:32.125Z"
      },
      {
        "revision": 2,
        "reason": "Debit of 60,000 for an oven repair [sb-bank-row-oven-repair]; withdrawn: pay-thu-04, ask-fri-05",
        "options": [
          {
            "id": "ask-mon-08",
            "date": "2027-03-08",
            "kind": "ask_supplier_to_accept",
            "draft": "Dear Supplier,\n\nRegarding invoice MF-2291, could we schedule the payment for Monday, 8 March 2027?\n\nThank you for your understanding.\n\nBest regards,",
            "figures": {
              "payday_balance": {
                "how": "150,000 = 150,000",
                "value": {
                  "minor": 15000000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-row-oven-repair"
                ]
              },
              "balance_on_date": {
                "how": "150,000 - 120,000 (payroll) + 95,000 (expected card settlements) = 125,000",
                "value": {
                  "minor": 12500000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-row-oven-repair",
                  "sb-doc-payroll-march",
                  "sb-doc-cash-forecast-march"
                ]
              },
              "balance_after_payment": {
                "how": "150,000 - 120,000 (payroll) + 95,000 (expected card settlements) - 84,000 (MF-2291 paid) = 41,000",
                "value": {
                  "minor": 4100000,
                  "currency": "PKR"
                },
                "sources": [
                  "sb-bank-row-oven-repair",
                  "sb-doc-payroll-march",
                  "sb-doc-cash-forecast-march",
                  "sb-doc-mf-2291"
                ]
              }
            },
            "invoice": "MF-2291",
            "recipient": "asif.raza@metroflour.example.com"
          }
        ],
        "rejected": [
          {
            "option": {
              "id": "pay-thu-04",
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
              "id": "ask-fri-05",
              "date": "2027-03-05",
              "kind": "ask_supplier_to_accept",
              "draft": "Dear Metro Flour, could we please confirm payment for invoice MF-2291 on 2027-03-05? Thank you.",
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
              "id": "ask-tue-09",
              "date": "2027-03-09",
              "kind": "ask_supplier_to_accept",
              "invoice": "MF-2291"
            },
            "reasons": [
              "MF-2291 can be paid on Monday 2027-03-08 already: ask for that day"
            ]
          },
          {
            "option": {
              "id": "ask-wed-10",
              "date": "2027-03-10",
              "kind": "ask_supplier_to_accept",
              "invoice": "MF-2291"
            },
            "reasons": [
              "MF-2291 can be paid on Monday 2027-03-08 already: ask for that day"
            ]
          }
        ],
        "flags": [
          "MF-2291 can no longer stay in Friday's run without breaking the payroll rule (payday balance 66,000, payroll 120,000)"
        ],
        "notify": true,
        "notifiedAt": "2026-12-25T00:38:35.178Z"
      }
    ],
    "drafts": [
      {
        "id": "metro-flour-terms-r1-ask-fri-05",
        "taskId": "metro-flour-terms",
        "revision": 1,
        "recipient": "asif.raza@metroflour.example.com",
        "body": "Dear Metro Flour, could we please confirm payment for invoice MF-2291 on 2027-03-05? Thank you.",
        "status": "withdrawn"
      },
      {
        "id": "metro-flour-terms-r2-ask-mon-08",
        "taskId": "metro-flour-terms",
        "revision": 2,
        "recipient": "asif.raza@metroflour.example.com",
        "body": "Dear Supplier,\n\nRegarding invoice MF-2291, could we schedule the payment for Monday, 8 March 2027?\n\nThank you for your understanding.\n\nBest regards,",
        "status": "draft"
      }
    ]
  }
]
```
