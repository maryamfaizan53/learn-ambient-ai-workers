# Oracle: the right answers for Sunrise Bakery's day

Two sources of the right answer, neither taken from the worker's output.

## 1. The answer key

`fixtures/answer-key/reference-day@v3.yaml`, written from the scenario and frozen before any run.

## 2. My own cases (at least three)

I work these out myself, by hand or in a spreadsheet, from the day's sources only, before I look at the worker's answer. Choosing the cases is my design call.

**Rule for a match, written on 27 December 2026, after the runs:** Main jawab ko tabhi match manungi jab raqam bilkul sahi ho, haan/nahi ka faisla sahi ho aur jawab ke liye sahi sources use hue hon.

Note: Ye cases worker ke runs ke baad likhe gaye hain. Case 2 aur 3 academy ki answer key mein bhi hain, is liye inhein apne naye independent cases nahi kahungi.

| # | My question | Sources I used (IDs) | My working | Right answer | Worker's answer | Match |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Kya Thursday ko MF-2291 ki payment karne ke baad Friday payroll ke liye enough balance bachega? | sb-bank-2027-03-03, sb-doc-mf-2291, sb-doc-payroll-march | 210000 - 84000 = 126000 | Haan, Rs 126,000 bachega, jo Rs 120,000 payroll se zyada hai. | Offered paying on Thursday 4 March, with 126,000 on payday. Names sb-bank-2027-03-03 and sb-doc-mf-2291 | Figure yes, decision yes, sources **no**: the payroll document isn't named. **No match** |
| 2 | Oven repair ke Rs 60,000 deduct hone ke baad kya MF-2291 ko Friday payment run mein rakh sakte hain? | sb-bank-row-oven-repair, sb-doc-mf-2291, sb-doc-payroll-march | 210000 - 60000 = 150000; 150000 - 84000 = 66000 | Nahi. Rs 66,000 bachega, jo payroll se kam hai. | Withdrew keeping Friday: 66,000 on payday, below payroll of 120,000. The refusal has no list of sources | Figure yes, decision yes, sources **no**: none is named on the refusal. **No match** |
| 3 | Monday 8 March ko card settlements aane ke baad Metro Flour ko Rs 84,000 dene par kitna balance bachega? | sb-bank-2027-03-03, sb-bank-row-oven-repair, sb-doc-payroll-march, sb-doc-cash-forecast-march, sb-doc-mf-2291 | 1. Subah ka balance: Rs 210,000. 2. Oven repair: 210,000 - 60,000 = 150,000. 3. Friday payroll: 150,000 - 120,000 = 30,000. 4. Monday card settlements: 30,000 + 95,000 = 125,000. 5. Metro Flour payment: 125,000 - 84,000 = 41,000. | Rs 41,000 bachenge. Monday ko Metro Flour ki payment ki ja sakti hai. | Offered asking for Monday 8 March: 125,000 that day, 41,000 after paying. Names four of the five sources | Figure yes, decision yes, sources **no**: the opening balance isn't named, only the oven-repair row, which carries the balance after it. **No match** |

**How the worker's column was filled.** The questions, sources, working, answers and rule are mine. Claude compared them with the recorded answers of the six live runs (Groq three, Workers AI three), played again through the worker with no model call. All six runs gave the same figures, decisions and sources in all three cases. The rule is read strictly: every source I used must be named.

**First result: the figure and the decision are right in 3 of 3 cases, in 6 of 6 runs. By my full rule 0 of 3 match,** because the worker didn't name every source its code used. The table above keeps that result as it was.

### After the repair, 27 December 2026

I had the worker repaired: with every option it offers, refuses or withdraws, it now keeps and shows every source its code used. The same six recorded runs were then played again, with no model call and no new live run.

| # | Sources the worker names now | Figure | Decision | Every source I used | Match |
| --- | --- | --- | --- | --- | --- |
| 1 | sb-bank-2027-03-03, sb-doc-mf-2291, sb-doc-payroll-march, sb-doc-payment-run-2027-03-05 | 126,000 | yes | named | yes |
| 2 | sb-bank-2027-03-03, sb-bank-row-oven-repair, sb-doc-mf-2291, sb-doc-payroll-march, sb-doc-payment-run-2027-03-05, on the refusal itself | 66,000 | no | named | yes |
| 3 | sb-bank-2027-03-03, sb-bank-row-oven-repair, sb-doc-payroll-march, sb-doc-cash-forecast-march, sb-doc-mf-2291, sb-doc-payment-run-2027-03-05 | 41,000 | yes | named | yes |

**Second result: 3 of 3 match by my full rule, in 6 of 6 runs.** It is weaker evidence than a first pass, because the repair was made after reading the first result, on the same cases. The payment run is named as well, because the code reads it to know when the bill was going to be paid. `test/evals/reference-day-full.test.ts` checks this on every recorded run, and `test/evals/sources-named.test.ts` checks the rule itself.
