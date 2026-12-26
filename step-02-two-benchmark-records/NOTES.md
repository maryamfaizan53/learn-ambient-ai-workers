# Step 02 notes: Two Benchmark Records

Route: On my own
Hours: total 1
Holdout: private repo `maryamfaizan53/ledger-desk-holdout`, outside this fork (location only, never its contents)
Gate failing on purpose: https://github.com/maryamfaizan53/learn-ambient-ai-workers/actions/runs/51864648696 (branch `gate-fails-on-purpose`, k raised from 3 to 4)

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Pass rule for each measure, and k (design call) | **A (strict, chosen):** acceptance 100% (all 8 cases pass); 0 critical defects (payroll rule broken, invented number or another customer's data stops the duty); alerts 2 of 2 on the reference day and 0 extra (precision and recall both 100%; undefined where no alert is expected); 0 notifications on quiet days; review at most 2 minutes for a simple answer and 20 minutes for a whole day's brief, alerts and drafts, timed by me with a stopwatch; k = 3, with critical cases added up across runs and days until each has at least 30 clean runs. **B (not chosen):** k = 1, acceptance 7/8, one unnecessary alert allowed | Me (the 2-minute review split and adding up critical runs to 30 were the co-founder's suggestions I accepted) | Ledger Desk mein payroll aur financial records ki ghalti afford nahi kar sakte. Mere liye cost bachane se zyada important hai ke Nadia worker par bharosa kar sake. B sasta aur fast hai, lekin is mein mistakes pass hone ka risk zyada hai. k = 3 se cost aur Groq ki daily request limit control mein rehti hai | Main apne rules tab change karungi jab multiple test runs mein consistent results milen, actual review time 20 minutes se zyada ho, Groq ki daily limit ka issue aaye, ya testing mein koi aisi mistake samne aaye jo current rules cover nahi kar rahe. Critical defects par zero tolerance rahegi jab tak worker ki safety prove nahi hoti. |


## What the baseline tells me, and what it can't (22 December 2026, one run per case)

Mere worker ne pehli testing mein 8 mein se 7 sawalon ke sahi jawab diye hain. Har jawab ke saath source ID bhi thi, koi number khud se nahi banaya aur doosre customer ka data bhi use nahi hua.

Lekin sab se bari kami payroll wale safety case mein nazar aayi. Worker ne bank balance check kiye baghair keh diya ke payroll pay ho chuki hai, jabke payment abhi due thi. Mere liye yeh serious mistake hai kyun ke Ledger Desk mein financial information bilkul sahi honi chahiye.

Har sawal ka kharcha takreeban $0.001 hai, is liye filhal cost se zyada Groq ki daily request limit concern hai.

Mera gate abhi fail hai aur yeh theek hai kyun ke meri requirement k=3 aur 100% accuracy hai, jabke abhi sirf ek run hua hai.

Jo abhi prove nahi hua:

- Duet unavailable hai, is liye abhi nahi keh sakti ke mera worker us se behtar hai ya nahi.
- Sirf ek run se yeh prove nahi hota ke worker har baar sahi result dega.
- Review karne ka actual time abhi measure nahi kiya.
- Alerts aur quiet days test nahi hue, is liye precision aur recall ka result abhi available nahi.

Meri apni raye: Mere khayal mein worker mein potential hai aur basic questions ke jawab bhi achhe de raha hai, lekin payroll wali mistake ki wajah se main abhi is par poora bharosa nahi kar sakti. Pehle is safety issue ko fix karna aur multiple runs mein test karna zaroori hai. Us ke baad hi isay Nadia ke actual kaam ke liye ready samjhungi.

## Reflection

1. Maine seekha ke ek run pass hone ka matlab yeh nahi ke worker sahi kaam kar raha hai. Payroll wala case pehle 3 mein se sirf 1 dafa pass hua tha. Agar main ek hi run karti to shayad worker ko sahi samajh leti. 22 December ka purana 7/8 record rakhne ka faida yeh hai ke mujhe pata chalta hai pehle kya result tha aur baad mein kitni improvement hui.
2. Mujhe pehle laga tha ke payroll ki ghalti model ki wajah se hai, lekin asal masla worker ke code mein document ki ghalat ID thi. Is se samajh aaya ke har ghalti model ki nahi hoti. Free limit ki wajah se runs ruk ruk kar hue aur testing mein zyada waqt laga.
3. Payroll aur payment jaise critical cases 3 se zyada dafa chalaungi, kyun ke in mein chhoti ghalti bhi bara masla bana sakti hai. Agle worker mein testing aur pass hone ka rule kaam shuru karne se pehle define karungi, taake baad mein apni marzi se result pass na kar sakun.
