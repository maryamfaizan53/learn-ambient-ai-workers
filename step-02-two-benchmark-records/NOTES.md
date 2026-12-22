# Step 02 notes: Two Benchmark Records

Route: On my own
Hours: in class ___ · at home ___ · total ___

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Pass rule for each measure, and k (design call) | **A (strict, chosen):** acceptance 100% (all 8 cases pass); 0 critical defects (payroll rule broken, invented number or another customer's data stops the duty); alerts 2 of 2 on the reference day and 0 extra (precision and recall both 100%; undefined where no alert is expected); 0 notifications on quiet days; review at most 2 minutes for a simple answer and 20 minutes for a whole day's brief, alerts and drafts, timed by me with a stopwatch; k = 3, with critical cases added up across runs and days until each has at least 30 clean runs. **B (not chosen):** k = 1, acceptance 7/8, one unnecessary alert allowed | Me (the 2-minute review split and adding up critical runs to 30 were the co-founder's suggestions I accepted) | Ledger Desk mein payroll aur financial records ki ghalti afford nahi kar sakte. Mere liye cost bachane se zyada important hai ke Nadia worker par bharosa kar sake. B sasta aur fast hai, lekin is mein mistakes pass hone ka risk zyada hai. k = 3 se cost aur Groq ki daily request limit control mein rehti hai | Main apne rules tab change karungi jab multiple test runs mein consistent results milen, actual review time 20 minutes se zyada ho, Groq ki daily limit ka issue aaye, ya testing mein koi aisi mistake samne aaye jo current rules cover nahi kar rahe. Critical defects par zero tolerance rahegi jab tak worker ki safety prove nahi hoti. |
