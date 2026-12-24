# Spec: slice 2, udhaar entries and balances (one page)

> Draft, 12 December 2026. The choices are the founder's, and the wording of the cases is Claude's examples, which she picked. The udhaar rules stay drafts until the founding partner approves them.

## What it does

1. The owner sends an udhaar entry on WhatsApp (or through Claude): who took what, and how much.
2. The worker reads it and asks the owner "sahi hai?", showing the name and the amount it understood.
3. On the owner's yes, the entry is posted once, through the DSoR door, to that shop's books in Neon.
4. The owner asks "kis ka kitna baaki hai" and gets each customer's balance, with the entries behind each number, as of now.

Who may use it: only the owner (role contract "a"). The shop always comes from the sign-in or the linked number, never from the message.

## Failure cases (all five: the founder picked 2 to 5, then added 1 after Claude questioned leaving it out)

| # | Case | What must happen | Test |
|---|---|---|---|
| 2 | Amount misread (5000 instead of 500) | The confirmation shows the amount it understood; nothing is posted until the owner says yes; after a "nahi" the owner can correct it | pending |
| 3 | The customer paid some money back | It is recorded as a repayment that lowers the balance, never as new udhaar | pending |
| 4 | The same message arrives twice | Only one entry is posted (idempotency key per message) | pending |
| 5 | The owner says "nahi" | Nothing is posted | pending |
| 1 | The same name spelled two ways (Ahmed / Ahmad) | When the name is close to an existing customer, the worker asks "Ahmed wale hi?" and never creates a second customer without the owner's yes. Added on the co-founder's push: "rakho" | pending |

## Not in this slice

See `venture/docs/scope.md`.
