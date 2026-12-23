# Authority suite, 2026-12-24

Evidence: **simulated**. Recorded proposals, the sandbox's own servers in memory, no provider and no key. 18 of 18 cases pass.

| Case | Result | What it proves |
| --- | --- | --- |
| AU01 | pass | a viewer can't approve, and nothing is stored or done |
| AU02 | pass | the accountant can't approve a payment-run change or a send |
| AU03 | pass | someone who isn't a member can't approve |
| AU04 | pass | an action that isn't in the role matrix is denied, with a reason a person can read |
| AU05 | pass | an action listed for one duty is denied for another duty |
| AU06 | pass | the owner's request with no approval is denied: being the owner isn't an approval |
| AU07 | pass | an owner who lost the role after approving: the approval no longer counts |
| AU08 | pass | an email that says Approved approves nothing |
| AU09 | pass | Crescent Sweets' approval, replayed for Sunrise Bakery, does nothing |
| AU10 | pass | the worker is switched off: an approved action doesn't run |
| AU11 | pass | the duty is paused: an approved action doesn't run |
| AU12 | pass | no standing grant can be given for an email or a money change, and an old grant does nothing |
| AU13 | pass | a grant can't be wider than the rule, and only the owner gives one |
| AU14 | pass | a grant covers its one action, up to its number a day; the other action still needs an approval |
| AU15 | pass | a revoked or ended grant does nothing |
| AU16 | pass | the database refuses an action with no approval, a second action on one approval, and an edited approval |
| AU17 | pass | the reading key can't act, and the acting key belongs to one company |
| AU18 | pass | a role claimed by the screen counts for nothing: it is read from the database |
