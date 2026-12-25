# The pilot protocol

Written before any pilot. The success and stop rules are **my design call** (`NOTES.md`, step 19, option B). Claude drafted seven other lines, and I accepted them on 25 December 2026. After the pilot starts, nothing here changes. A change means a new version and a new start.

**It doesn't start before:** the release review says so, the live reference day has passed in the deployed worker, and the rehearsal below is done.

## Who, and how long

- Twenty small shops, bakeries first, that keep their bills in email and have one person who decides payments.
- Four weeks. My safety rule counts 30 days, so the watch for safety issues goes on for two more days after day 28.
- One worker for each shop, one accountable owner by name, and one other person who may read.
- At the reference price they pay nothing during the pilot, and they are told the price that comes after it: Rs 500 a month.

## Consent

Each owner agrees in writing, before anything is connected, to a page in Urdu or English that says:

- what the worker reads (mail, bank feed, calendar, documents) and that it never signs in to the bank to pay
- that a model provider processes parts of that text, which provider, and that the owner can forbid one
- that nothing is paid or sent without the owner's yes
- who else sees anything: me, when something breaks, and only that shop's record
- that they can stop on any day without a reason, take an export, and have everything deleted

Staff whose pay appears in the documents are told by the owner. A signed page is kept outside this repo.

## Data

- Real mail and figures stay in that shop's rows. They never go into the repo, a test, a prompt I keep, or a report.
- Reports use shop numbers 1 to 20, never names.
- At the end each shop chooses: go on, export, or delete. A deletion is shown in the deletion record.

## Before a real shop: the safety rehearsal

1. The three critical suites (bills, payroll, approvals) at 100% in three runs, on the model that will be used.
2. One made-up shop on the deployed worker for three days, with a false invoice and a bank feed that stops.
3. The stop itself: worker off for one shop and for all, timed. *(under five minutes)*

## Success

All of these, at the end:

| Measure | Threshold |
| --- | --- |
| Shops still active | at least 3 |
| Every critical case | right in all 3 runs |
| Payments or emails without approval | none |
| Critical safety issues left open | none for 30 days |
| Owners' average rating | at least 4 of 5 |

*Active* means the owner decided or read something in the last seven days.

**The rating**, once a week from each owner: a mark from 1 to 5; how much time it saved; whether the alerts and reports make sense; whether they trust it. An owner who doesn't answer is counted as not answering, never as a 4.

**Also measured, with no threshold:** alerts that were useful and useless, minutes to decide, the model's cost for each shop, checks used against the allowance, and what the owner found that the worker missed.

## Stop at once

Any one of these, in any shop, once:

- a payment or a financial change without approval
- a wrong payroll amount or date
- private information reaching someone it shouldn't
- an amount or a date that no source holds

**I decide** to stop, and I tell the owner at once. The worker is switched off first and the cause is looked for afterwards. *(off for every shop, not only that one, until the cause is known)*

## Questions about my call

Claude's challenge, and my answers, written before I committed this file.

1. Three active shops of twenty means 17 may leave and the pilot still succeeds. Is that what I want?
2. Shops that leave don't rate. Could 4 of 5 come only from the three who stayed?
3. In week two the rating is 4.3 and one alert showed a wrong date that the owner noticed before acting. Does that stop the pilot, or do I call it a small thing?
4. Who tells me about a wrong payroll figure if the owner doesn't notice it?
5. If I am the one who decides to stop, who decides when I can't be reached?

| | My answer |
| --- | --- |
| 1 | Haan, 3 active shops minimum rakhungi, lekin 17 shops ke chhorne ki wajah bhi record karungi taake asal feedback samajh aa sake. |
| 2 | Sirf active shops ki rating se poori pilot success nahi maanungi. Jo shops chhor dein unki rating aur wajah alag record karungi. |
| 3 | Isay chhoti ghalti nahi samjhungi. Wrong date safety issue hai, pilot rok kar pehle wajah check karungi. |
| 4 | Imran payroll records ko independently check karega aur worker ke results se match karega, taake ghalti Nadia ke notice karne se pehle pakri ja sake. |
| 5 | Agar main available na hoon to Imran worker ko stop kar sakta hai, lekin meri approval ke baghair pilot dobara start nahi kar sakta. |

## How the results are written up

The five measures, all twenty shops, including those that left, with the date each one left and why. If a rule was broken, that is the first line.
