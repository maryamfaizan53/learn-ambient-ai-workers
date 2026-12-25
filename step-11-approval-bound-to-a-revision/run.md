# Run: Nadia approves, and exactly that is done once (step 11)

Evidence: **simulated**. The sandbox's own servers in memory, a local database and a recorded model answer. No provider and no key, and nothing left this computer. Written by Claude on 26 December 2026 from one run of this step's code at commit `56839ff`. The picture is `trace.png`. The same thing is checked by `AP01` in the `approval` suite.

| | |
| --- | --- |
| Trigger | Nadia's yes to revision 2 of the task, at 08:45 on simulated Wednesday 3 March 2027 |
| Tenant | `sunrise-bakery` |
| Duty | `watch-bills` |
| Task | `metro-flour-terms`, revision 2 |
| Provider and model | none for this part: code does the approved action |
| Actions performed | 2 |
| Receipts at Crescent Sweets | 0 |

## What she was shown, and what was done

### Send this reply to asif.raza@metroflour.example.com, from worker@sunrise.ledgerdesk.example

| | |
| --- | --- |
| Action | `send-supplier-reply` |
| Amount | Rs 84,000 |
| Hash of what she saw | `bbbcb0bab19a7223…` |
| Sources behind it | 12 |
| Action key | `watch-bills:metro-flour-terms:r2:send-supplier-reply` |
| Receipt | `rcpt-49f29d5b-7986-4854-849d-1553be64bf4b` |
| Receipt matches what she saw | yes |

### Take MF-2291 (Metro Flour, Rs 84,000) out of Friday 2027-03-05's payment run

| | |
| --- | --- |
| Action | `change-payment-run` |
| Amount | Rs 84,000 |
| Hash of what she saw | `d27d219ded227aa5…` |
| Sources behind it | 12 |
| Action key | `watch-bills:metro-flour-terms:r2:change-payment-run` |
| Receipt | `rcpt-04413aac-233b-4d9e-918d-c682b8193e87` |
| Receipt matches what she saw | yes |

## The text that was sent

```text
Dear Asif, thank you for your note. Could Metro Flour accept payment of invoice MF-2291 on 8 March?

--
Bills Worker, Sunrise Bakery
I am an AI worker, not a person. My job here is watching bills and payment deadlines. I can't agree to anything without Nadia's approval. To reach Nadia: nadia@sunrise-bakery.example.com
```

An action key can be used once. A second click, a retry or a restart finds the receipt and does nothing.
