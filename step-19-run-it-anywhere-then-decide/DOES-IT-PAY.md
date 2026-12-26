# Does it pay?

The final report, drafted by Claude on 24 December 2026 from the records. **The verdict at the end is mine, written on 25 December 2026.** No shop has used or paid for the monitoring yet, so almost every rupee here is an estimate. Rs 276.17 to the dollar (24 December 2026).

**1. What does one customer cost me each month?** Rs 65.54 at ordinary volume, Rs 113.61 at three times and Rs 281.83 at ten times (**estimate**, [workload](benchmarks/workload.md)). At ordinary volume that is Rs 12.88 of model, Rs 19.33 of runtime and Rs 33.33 of my time. The worker's browser and computer aren't in it: **unavailable**, never run live.

**2. What does one completed responsibility cost?** A bill task with its options: Rs 2.35 of model. A morning brief: Rs 0.37 (**estimate**, with what was read for nothing and 10% for repeats). One drafting request is **measured**: $0.000209, 60 of 60 accepted ([record](evals/qualification/records/)).

**3. How much supervision does it need?** Nadia: 13.5 seconds a decision (**measured** on one person and three items, in a role-play), so Rs 1.88 at Rs 500 an hour (**estimate**). Reading the brief: one minute a day (**estimate**). Imran's review of the monthly close: **unavailable**, nobody has timed it.

**4. Which model gives the best economics?** Two models passed the bills duty on Workers AI, 60 of 60 each (**measured**): gpt-oss-120b for $0.0125 and gpt-oss-20b for $0.0054, less than half. The route still names the first; the second is the challenger. The league on the holdout hasn't been run, so there is no winner yet: **unavailable**. Price alone doesn't decide. For the morning brief gpt-oss-120b passed on both providers, 60 of 60 each (**measured**).

**5. How does my price compare?** Rs 500 a month, beside the Rs 500 plan (**my price**). Claude Pro, which lists Duet, is $20, about Rs 5,523. ChatGPT Plus, which lists Dots, is Rs 5,700 (**documented**, 24 December 2026). By hand it takes about Rs 917 of the owner's time (**estimate**). These buy different things: mine watches one shop's bills, theirs is one person's assistant for anything. Nobody has compared them on the same work yet ([PRICE.md](PRICE.md)).

**6. What if inference costs double?** Rs 421.59 is left at ordinary volume, Rs 364.12 at three times and Rs 162.99 at ten times (**estimate**). The margin survives, because the model is about a fifth of the cost. Watching bills is the duty to move first, since it asks the most.

**7. How many customers to break even?** Fixed costs divided by Rs 434.46:

|Fixed cost a month|Rs|Shops|
|-|-|-|
|Hosting only, $5|1,381|4|
|Hosting and 20 hours of my time at Rs 200|5,381|13|
|Hosting and 20 hours at Rs 500|11,381|27|

The hours and both rates are **estimates**. A payment fee and tax aren't in it.

**8. Would a customer keep paying after the pilot?** **Not yet measured.** [PILOT.md](PILOT.md) says what I will measure: at least 3 of 20 shops still active, an average rating of at least 4 of 5, and no safety rule broken.

## The verdict

Proposed: **It doesn't pay yet.** On paper the margin is there, even with inference doubled. What is missing is evidence, not margin:

- no shop has paid
- no whole live day had passed when I wrote my verdict. Since then step 9's day passed 3 of 3 on both providers (25 and 26 December), and on 26 December one morning of bills ran on Cloudflare with this step's code ([RUN-IT.md](RUN-IT.md#on-free-accounts-a-trial-of-mode-1)). No whole live day has passed with this step's code
- my own time, the largest cost, hasn't been measured

What I would try next: pass step 9's live day on both providers, then time one real week of my own work. If those hold, the line becomes "it pays if at least 13 shops stay".

**My verdict, in my words:**

Abhi Ledger Desk ka margin paper par acha lag raha hai, lekin main abhi nahi keh sakti ke yeh business profit de raha hai. Abhi kisi shop ne monitoring ke paise nahi diye aur mera apna waqt bhi properly measure nahi hua. Pehle step 9 ka poora live din pass karungi, phir ek hafta apna waqt measure karungi. Us ke baad decide karungi ke andaze ke mutabiq 13 paying shops par yeh business waqai chal sakta hai ya nahi.

## The scorecard today

As it stands on the day of this report: [benchmarks/scorecard.md](benchmarks/scorecard.md). Copied here when the matched runs are done.

