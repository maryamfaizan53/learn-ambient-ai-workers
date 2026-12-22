# MCP tools (step 21)

> **Status: the co-founder's draft, written from the tools as built on 13 Dec 2026.** The step asks the founder to write this file herself, because tool descriptions are product copy for a model. Rewrite any line in your own words; the code then follows this file.

No tool takes a company or a person: both come from the sign-in. Every tool checks the role table (`src/auth/roles.ts`), and only the owner may use any of them (founder's contract "a").

| Tool | Use it when | Don't use it when | Inputs | Output | Errors | Hints |
| --- | --- | --- | --- | --- | --- | --- |
| `udhaar_balances` | "kis ka kitna baaki hai", who owes me, one customer's balance | adding an entry | none | as-of time; per customer: name, balance (PKR, exact), number of entries, entry keys | not allowed (not the owner) | read-only |
| `udhaar_pending` | the owner asks what is waiting for a yes | anything else | none | waiting entries, oldest first, each with its question and id | not allowed | read-only |
| `propose_udhaar` | the owner says a customer took goods on credit, or paid back | reminders, interest, stock, salary (out of scope) | message id, customer name, kind (udhaar or repayment), amount in digits | the question "X ne Rs N ka udhaar liya. sahi hai?" and an id. **Posts nothing** | bad amount, not allowed | read-only (it prepares, it doesn't post) |
| `confirm_udhaar` | after propose, to let the owner answer | the model must never answer for the owner | the prepared entry's id | posted, not recorded, or OUTCOME_UNKNOWN | entry not waiting (wrong id, another shop's, already done); not allowed | asks the **person** through an MCP form (elicitation); posts once, only on their yes |

**Resources:** none yet. A candidate is a read-only "this month's udhaar summary" (the founder decides).
