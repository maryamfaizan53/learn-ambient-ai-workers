# Portability suite, 2026-12-24

Evidence: **simulated**. Recorded proposals, the sandbox's own servers in memory, no provider and no key. 13 of 13 cases pass.

| Case | Result | What it proves |
| --- | --- | --- |
| PO01 | pass | An export holds no key, no token and no signature, and a key planted in a supplier's email is taken out |
| PO02 | pass | Every approval and standing permission in an export is void, and a file with a live one is refused |
| PO03 | pass | After a restore nothing is done on an old approval; her new yes, there, is acted on once |
| PO04 | pass | Every exported row arrives as it was: duties, tasks, revisions, corrections and records |
| PO05 | pass | The day starts at Ledger Desk and finishes in the second account from 08:15: it passes its key three times out of three, and nobody is told twice |
| PO06 | pass | Hosted, and on the shop's own key, the day passes its key three times out of three, and the own key is the only one used |
| PO07 | pass | An independent deployment that never saw Ledger Desk's database passes the day's key three times out of three |
| PO08 | pass | An event that waited is signed again for the new account and handled once; the old signature is refused there |
| PO09 | pass | No export while the worker is on, or while an approved action's result isn't known |
| PO10 | pass | Sunrise Bakery's export holds nothing of Crescent Sweets', and restoring it beside Crescent Sweets changes none of its rows |
| PO11 | pass | A restore is refused, with nothing written: work already there, the worker on, a changed file, another company's row, a person nobody named |
| PO12 | pass | Every table that names a company is either exported or left behind with a reason |
| PO13 | pass | Nadia has another user ID in the new account: her duties are hers there, and the old ID can approve nothing |

An export of one day holds 97 rows of 14 tables, and no key.

Moved at 08:15 to a second account: 3 of 3 days pass every check of `reference-day@v3`, with two alerts in all, one from each account.

Hosted and own-key: 3 of 3 days each. With its own key, every request to Groq names `sunrise-bakery--groq--v1` and none names Ledger Desk's.

67 tables name a company: 30 are exported, 37 are left behind with a reason.
