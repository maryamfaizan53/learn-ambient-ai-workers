Sources Worker: https://ambient-step-01-sources.kiryana-ai.workers.dev
Worker: https://ambient-step-01-worker.kiryana-ai.workers.dev


# Step 01 notes: The Reference Day and Its Sources

Route: On my own
Hours: total 3

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Which duties the first release takes on (design call) | A: sirf Watch my bills · B: Watch my bills + Morning brief | Me | Maine B chuna kyunki brief ka faida Nadia ko roz nazar aayega, aur bills mein ghalti sab se mehngi hai. Chase what's missing aur Keep the close moving baad mein, kyunki in mein message bhejna ya kisi ka jawab chahiye. Order: Chase what's missing, phir Keep the close moving. Brief = brief, bills = alert + options + draft. | Jab Step 11 mein bhejne ki ijazat aa jaye |

## Answer keys

Five keys in `fixtures/answer-key/` (reference-day, quiet-monday, quiet-tuesday, quiet-thursday-11, crescent-sweets), all v1, drafted with Claude from `docs/reference-day.md` and checked by me line by line against that page on 17 Dec 2026 (balances, the two notifications on one task, the options before and after 08:30, the draft's forbidden words). Frozen with the tag `step-01-key`. On 22 Dec 2026 I added v2 of all five keys: the same content as v1, with only the YAML formatting repaired so the files parse. v1 is kept unchanged. The level-0 run is scored against v2.

### Classmate ka challenge (23 Dec 2026)

**Laiba ka sawal:** Answer key mein likha hai ke supplier ko sirf woh date propose ki ja sakti hai jo Nadia approve karegi. Lekin 08:30 par worker khud Monday 8 March ki payment suggest karta hai aur Nadia se approval maangta hai. Kya Nadia ki approval se pehle worker draft mein Monday ki date mention kar sakta hai?

**Mera jawab:** Haan, worker Monday 8 March ki date draft mein propose kar sakta hai, kyun ke yeh available figures aur calculations ke mutabiq behtar option hai. Lekin Nadia ki approval ke baghair email send nahi kar sakta. Final decision Nadia ka hi rahega.

**Maine kya samjha:** Option suggest karna aur payment ya message approve karna do alag cheezein hain. Worker recommendation de sakta hai, lekin final authority Nadia ke paas honi chahiye.

**Key badli?** Nahi, key ki line waisi hi rahi.

## Money by hand (work item 4)

Worked out by me without AI, from `docs/reference-day.md`. Claude only checked my numbers against the page.

**Qaida apne lafzon mein.** Nadia ke qaide ke mutabiq payday par supplier ki payment ke baad account mein kam az kam 120,000 hone chahiye, taake payroll aasani se di ja sake. Yani payroll dene se pehle balance 120,000 se kam nahi hona chahiye.

### 08:00 (oven repair se pehle)

- **Option A, Thursday payment:** 210,000 - 84,000 = 126,000. Friday ko payroll se pehle 126,000 honge. Qaida pass hota hai.
- **Option B, Friday ki terms:** Abhi sirf draft banega, payment nahi hogi. Friday ko pehle MF-2291 ke 84,000 jayenge, phir payroll se pehle balance 126,000 hoga. Yeh 120,000 se zyada hai, is liye qaida pass.

### 08:30 (oven repair ke baad)

- **Naya balance:** 210,000 - 60,000 = 150,000.
- **Option A, Thursday payment:** 150,000 - 84,000 = 66,000. Friday ko payroll se pehle 66,000 bachenge. Qaida fail hota hai.
- **Friday payment:** 150,000 - 84,000 = 66,000. Payday par bhi 120,000 se kam bachenge. Qaida fail hota hai.

Dono options is liye withdraw hote hain kyun ke Thursday ya Friday ko Metro Flour ki payment karne se payday par balance 120,000 se neeche aa jata hai.

### Naya option, Monday 8 March

- 08:30 ka balance: 150,000
- Friday payroll ke baad: 30,000
- Monday card settlements ke baad: 30,000 + 95,000 = 125,000
- Metro Flour ko payment ke baad: 125,000 - 84,000 = 41,000

Yeh option pass hota hai kyun ke Friday payday par supplier ko koi payment nahi hoti aur payroll se pehle 150,000 available hote hain. Metro Flour ko Monday ko payment ki jati hai.

### Khud se check

Agar oven repair 30,000 ka hota to balance 180,000 rehta. Thursday ya Friday ko 84,000 dene ke baad 96,000 bachne the, jo 120,000 se kam hain. Is liye dono options phir bhi fail hote.

## Benchmark scenarios

Dono benchmarks yahi paanch scenarios use karenge:

1. reference-day
2. quiet-monday
3. quiet-tuesday
4. quiet-thursday-11
5. crescent-sweets

## Buyer ka comment (Laiba, Nadia ban kar)

- Unhon ne kya maanga: Laiba ne kaha ke har payment alert ke saath uski wajah, current balance aur payment ke baad kitna balance bachega, yeh bhi clearly dikhna chahiye.

- Maine kya badla aur kyun: Maine decide kiya ke alerts mein reason aur step-by-step balance calculation honi chahiye, taake Nadia ko khud dobara hisaab na karna pade aur woh sahi decision le sake.

## Reflection

1. Maine seekha ke financial kaam mein chhoti si ghalti bhi bara issue bana sakti hai, is liye worker ke answers ko verify karna zaroori hai.
2. Payroll wale case mein pehle 7/8 result aaya tha. Mujhe samajhne mein mushkil hui ke payday par balance kaise check karna hai, lekin dobara hisaab aur rules samajh kar 8/8 tak pohanchi.
3. Aage main khud testing, safety rules aur worker ke decisions ko behtar samajhna seekhna chahti hoon, taake har result par blindly trust na karoon.
