# Verification: step 10, 23 December 2026, with one line added on 27 December

The code and tests here are those of commit `487e434` (27 December 2026). Until the live runs, this file shows what is proven and what is not.

| Level | What ran | Result | Evidence |
| --- | --- | --- | --- |
| 1. Source code | typecheck, architecture check, a build without deploying | pass | `npm run typecheck`, `npm run check:architecture`, `wrangler deploy --dry-run` |
| 2. Automated tests | the full test suite, with recorded or scripted answers and no key | 920 of 948 pass, 24 skipped, 4 fail (below) | the run of 24 Dec, in four parts |
| 2. Automated tests | the `identity` suite, 19 cases | pass | `evals/reports/identity-2026-12-23.md` |
| 2. Automated tests | the reference day's activity record and cost per task | every effect has its record, and the costs match the meter | `evals/reports/identity-day-2026-12-23.md` |
| 2. Automated tests | the loop drill at 08:30 | stopped after 39 looping calls, $0.0465 of the $0.05 task limit, one inbox item | case ID06 |
| 2. Automated tests | a real restart of every Durable Object | pass | `npm run test:restart` |
| 2. Automated tests | the reference day and quiet days on Groq and on Workers AI | **not run** | needs step 3's rule and a qualified route |
| 3. Browser | mail to and from the worker's address, `/activity` | **not run** | needs a domain, verified addresses and a deploy |
| 4. Domain | cases of my own | **not written yet** | |

## What failed and what I changed

- **Four tests failed on 24 December, all carried from earlier steps**: the old level-0 payroll recording, and three plugin tests that look for the Academy's `plugin/` folder, which this fork doesn't have. On 27 December those two test files ran again: the newer recording passes, and the three plugin tests are skipped, not passed. The full suite wasn't run again that day.
- **Waiting events could never be taken up again.** They were stored in a form that changed their key order, so their signature no longer matched. The suite caught it; they are now stored as signed.
- **The suite ran on step 9 and could not load**, because step 9 has no `src/identity/`. The code was drafted before that run, so this was not strictly test first.

## What this does not prove

- That any email arrives or leaves: no domain, address or principal is set up, and every test uses a stand-in mailbox.
- What a task really costs: the token counts are made up (700 in, 150 out per call; more in the loop drill).
- That a provider's bill matches the meter. A failed call that reports no usage counts as zero.
- That Part I's chat is limited in money: it still shares keys and has only daily token caps.
- That the limits are the right size: the starting ones ($0.05 a task, $0.25 a duty a day, $5 a company a month) are guesses until real use is measured. The owner sets her own at `/limits`.
- That every email about a new bank account is noticed: the check looks for words in English and Roman Urdu. Whatever it misses still can't move money, because the worker has no way to pay.
