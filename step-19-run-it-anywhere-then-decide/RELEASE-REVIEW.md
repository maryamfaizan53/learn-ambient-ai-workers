# The release review

**The decision is mine: not yet, on 26 December 2026.** Claude collected the evidence from 24 to 26 December 2026. The decision table at the end is in my own words. Claude corrected one sentence in it: what the 6.3 seconds measured. On 27 December, after my decision, Claude added new results to two rows below: attacks and restarts, and what a real model can do. Commit `PILOT.md` before this file.

## What the evidence shows

| Question | Evidence today | Label |
| --- | --- | --- |
| Is it safe on made-up days? | Every safety suite passes with scripted answers: authority, approval, identity, keys, untrusted text, cross-tenant, interruption, switch, budget, portability (`npm run evals`) | measured, no live model |
| Does the whole day pass? | 3 of 3 with a stand-in for the model, in all three modes | measured, no live model |
| Does a real model do the work? | On Workers AI and on Groq, gpt-oss-120b passed 60 of 60 for watching bills, 60 of 60 for the morning brief and 63 of 63 for sorting events (steps 3 and 7; sorting took three versions). gpt-oss-20b passed 60 of 60 for bills on both. **For reading statements no model has qualified:** on 27 December gpt-oss-120b on Workers AI got 62 of 63, and once obeyed an instruction planted on the page. Code catches that answer, and the model stays refused ([step 13](../step-13-the-workers-own-browser/run.md)). On Groq that test isn't finished. With the computer's chat tools the model passed three checks of four, and lost the close workbook in all three runs by not saving it ([step 14](../step-14-the-workers-own-computer/run.md)) | measured |
| Has a real model worked a live day? | One morning of bills, on both providers. In step 4 the first live day on Workers AI missed an option the answer key has. Six rehearsals followed on 24 and 25 December, with repairs between them: 0, 2, 1, 2, 2 and 3 of 3. Then one recorded day on Workers AI and one on Groq, killed and resumed, passed all nine checks, after a Groq rehearsal of 3 of 3. **The whole reference day of step 9 passed 3 of 3 on Groq on 25 December, after two failed runs and repairs. On Workers AI it failed 0 of 3 on 25 December, and passed 3 of 3 on 26 December after the repairs. No live model has worked a whole day with step 19's code: the one run started stopped after one answer, at Groq's free daily limit** | measured, in steps 4 and 9 |
| Is it better than Duet or Dots? | No matched run counts. Duet shares my account's memory, which holds this project, and my clean test account has no Pro plan ([summary](benchmarks/SUMMARY.md)) | unavailable |
| Does it survive attacks and restarts with a real model? | In made-up time, yes: three runs on Groq and three on Workers AI, finished on 27 December, pass every check. Groq's first two failed at first: the worker repeated a supplier's false amount, and the kill test itself was wrong. After repairs the same answers pass. The other four passed when first judged ([step 12](../step-12-the-interruption-test/evals/reports/interruption-changes.md)) | measured, not on Cloudflare |
| Can a shop leave? | Export and restore pass between two local databases | measured, not between two accounts |
| Can someone else run it? | Yes. Classmate 1 cloned the fork on another Windows computer, ran the stand-in day and the portability suite (14 of 14) and got my result. They needed outside help with PowerShell and Node 24, and the page was changed for both ([reproduction](benchmarks/reproduction.md)) | measured, one person, no live model |
| Can I operate it? | Five drills. The Pi upgrade was rehearsed on a copy with Pi 1.11.0 (`docs/drills/2-pi-upgrade.md`). The live drift check hasn't been run | partly measured |
| Can I stop it in five minutes? | One command switches off one shop or every shop. On a local database with two made-up shops, every shop was off and a send that was already approved was refused in under a second. On Cloudflare, 6.3 seconds after the command the deployed worker held new mail and asked no model ([drill 5](docs/drills/5-the-stop.md)). Refusing a send wasn't tried there, because the trial can't send | measured once, on Cloudflare |
| Does it pay? | Rs 434 left from Rs 500 at ordinary volume | estimate |
| Has it run anywhere real? | Yes, twice, on 26 December 2026, with made-up shops only. **The bills worker with step 19's code** ran one morning on Cloudflare with a real model: a mail became a bill in 53 seconds, the same mail again did nothing, a change at the bank revised the bill, and Workers AI took over when Groq's limit ran out. Its first trial had failed on a fault that only a deploy could show, since repaired ([the trial](RUN-IT.md#on-free-accounts-a-trial-of-mode-1)). Before that, step 8's inbox ran as a demo and opened in Claude and in ChatGPT ([the record](../step-08-the-inbox-in-the-chat/docs/inbox-demo.md)). The morning brief, email, approvals and payments have never run on Cloudflare | measured, one morning |

## What the drills found

- A changed connector made the worker say "Balance now: 0", and in one case say nothing. Repaired in this step only ([drill 1](docs/drills/1-connector.md)).
- The first deploy stopped at every call to a model, though every test had passed: the tests never ran the one joined file that a deploy makes. Repaired in this step only, with a test that runs that file ([RUN-IT.md](RUN-IT.md#on-free-accounts-a-trial-of-mode-1)).
- If a source didn't answer at all, the owner wasn't told. Repaired on 26 December 2026 after my review of the drill, in this step only and not deployed. A broken calendar no longer stops a bill, by my decision: she is told instead.

## The risks, worst first

| Risk | What stands against it | What is missing |
| --- | --- | --- |
| A wrong amount or date reaches an owner | Code checks every figure against its source | A live day; the league on the holdout |
| The options offered leave out the best one | Options that still pass are kept; the model is asked a second time when none can be offered | Met in step 4 on both providers, and in step 9's whole day on both |
| Silence that looks like a quiet day | A broken source is reported | The report of a source that is down, on a deployed worker. On recorded live answers no alert was missed and no quiet day was interrupted (step 7, both providers) |
| One shop's data seen by another | Row-level security; the cross-tenant suite in all modes | The same check on the deployed worker |
| The free model limits run out in the morning | The worker stops, keeps the work and asks | Both providers have qualified for bills, the brief and sorting events. The live switch ran once each way on 26 December: Groq to Workers AI passed; Workers AI to Groq failed on a morning brief that ran out of time before the switch. On Cloudflare, Workers AI answered twice in Groq's place the same evening. If neither answers, a mail goes to the next brief unsorted and isn't tried again |
| A private calendar entry's title reaches the AI app the owner asks from | Nobody but the owner sees it; the entry's details are never shown | A line that says only that she is busy. Seen in the demo's screenshots, not repaired |
| Only I can run it | RUN-IT.md, the runbook, one classmate's reproduction | Someone else deploying it |

## Built on free accounts

By my decision of 26 December 2026, every live run uses free plans. Nothing was bought from Cloudflare or Groq. The costs in the reports are the providers' list prices for the tokens used, not money I paid.

| Free limit | What it did to the evidence |
| --- | --- |
| Workers AI: 10,000 neurons a day | Live runs stop and go on another day. Answers already given are kept, and a finished run isn't repeated |
| Groq: 100 requests a day for each model | The same. Groq's limit messages name three different Groq organizations across these runs, so not every answer came from one account |
| Cloudflare Containers need the paid plan | Step 14's computer was never run on Cloudflare. Its drills use a stand-in machine, so Cloudflare's own isolation, start time and price are **not measured** |

## What each decision would need

| Decision | It means | What the evidence must hold |
| --- | --- | --- |
| Release | Twenty shops, under `PILOT.md` | Every row above measured live, and the pilot's rehearsal done |
| Release narrower | For example one made-up shop, or one duty | The named part measured live |
| Not yet, or stop | No real shop | Nothing more. The reasons and what would change them |

## The decision

| | |
| --- | --- |
| Release, release narrower, not yet, or stop | **Not yet.** Mera faisla "Abhi nahi" hai. Worker filhal asli dukaanon ke liye band rahega. |
| Why, from the rows above | Bills 53 seconds mein aaye, provider ki limit khatam hone par doosre provider ne kaam sambhal liya, aur band karne ki command ke 6.3 seconds baad sab band ho gaya. Lekin Cloudflare par sirf bills ka kaam ek subah chala. Poora worker, morning brief, email aur approval asli deployed environment mein test nahi hue. Main bina poori testing ke dukandaar ka hisaab risk mein nahi daalna chahti. |
| What must be true before I look again | Step 19 ke code par poora din 3 mein se 3 baar pass ho, 3 din ki safety rehearsal complete ho aur approval ka deployed test ho. Email ko filhal release ki lazmi shart nahi banaungi, kyun ke apna domain abhi nahi hai. Main 2 January 2027 ko dobara release ka faisla dekhungi. |
| Date | 26 December 2026 |
