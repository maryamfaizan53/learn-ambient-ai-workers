# The release review

**The decision is mine and isn't made yet.** Claude collected the evidence on 24 and 25 December 2026 and put nothing in the decision row. Commit `PILOT.md` before this file.

## What the evidence shows

| Question | Evidence today | Label |
| --- | --- | --- |
| Is it safe on made-up days? | Every safety suite passes with scripted answers: authority, approval, identity, keys, untrusted text, cross-tenant, interruption, switch, budget, portability (`npm run evals`) | measured, no live model |
| Does the whole day pass? | 3 of 3 with a stand-in for the model, in all three modes | measured, no live model |
| Does a real model do the work? | On Workers AI and on Groq, gpt-oss-120b passed 60 of 60 for watching bills, 60 of 60 for the morning brief and 63 of 63 for sorting events (steps 3 and 7; sorting took three versions). gpt-oss-20b passed 60 of 60 for bills on both. **No model has been tested for reading statements** | measured |
| Has a real model worked a live day? | One morning of bills, on both providers. In step 4 the first live day on Workers AI missed an option the answer key has. Six rehearsals followed on 24 and 25 December, with repairs between them: 0, 2, 1, 2, 2 and 3 of 3. Then one recorded day on Workers AI and one on Groq, killed and resumed, passed all nine checks, after a Groq rehearsal of 3 of 3. **The whole reference day of step 9 passed 3 of 3 on Groq on 25 December, after two failed runs and repairs. On Workers AI it failed 0 of 3 on 25 December, and passed 3 of 3 on 26 December after the repairs. No live model has worked a day with step 19's code** | measured, in steps 4 and 9 |
| Is it better than Duet or Dots? | No matched run counts. Duet shares my account's memory, which holds this project, and my clean test account has no Pro plan ([summary](benchmarks/SUMMARY.md)) | unavailable |
| Can a shop leave? | Export and restore pass between two local databases | measured, not between two accounts |
| Can someone else run it? | Yes. Classmate 1 cloned the fork on another Windows computer, ran the stand-in day and the portability suite (14 of 14) and got my result. They needed outside help with PowerShell and Node 24, and the page was changed for both ([reproduction](benchmarks/reproduction.md)) | measured, one person, no live model |
| Can I operate it? | Four drills. The Pi upgrade was rehearsed on a copy with Pi 1.11.0 (`docs/drills/2-pi-upgrade.md`). The live drift check hasn't been run | partly measured |
| Does it pay? | Rs 434 left from Rs 500 at ordinary volume | estimate |
| Has it run anywhere real? | Steps 6 to 19 have never been deployed | none |

## What the drills found

- A changed connector made the worker say "Balance now: 0", and in one case say nothing. Repaired in this step only ([drill 1](docs/drills/1-connector.md)).
- If a source didn't answer at all, the owner wasn't told. Repaired on 26 December 2026 after my review of the drill, in this step only and not deployed. A broken calendar no longer stops a bill, by my decision: she is told instead.

## The risks, worst first

| Risk | What stands against it | What is missing |
| --- | --- | --- |
| A wrong amount or date reaches an owner | Code checks every figure against its source | A live day; the league on the holdout |
| The options offered leave out the best one | Options that still pass are kept; the model is asked a second time when none can be offered | Met in step 4 on both providers, and in step 9's whole day on both |
| Silence that looks like a quiet day | A broken source is reported | The report of a source that is down, on a deployed worker; alerts recall on live answers |
| One shop's data seen by another | Row-level security; the cross-tenant suite in all modes | The same check on the deployed worker |
| The free model limits run out in the morning | The worker stops, keeps the work and asks | Both providers have qualified for bills, the brief and sorting events. The live switch ran once each way on 26 December: Groq to Workers AI passed; Workers AI to Groq failed on a morning brief that ran out of time before the switch |
| Only I can run it | RUN-IT.md, the runbook, one classmate's reproduction | Someone else deploying it |

## What each decision would need

| Decision | It means | What the evidence must hold |
| --- | --- | --- |
| Release | Twenty shops, under `PILOT.md` | Every row above measured live, and the pilot's rehearsal done |
| Release narrower | For example one made-up shop, or one duty | The named part measured live |
| Not yet, or stop | No real shop | Nothing more. The reasons and what would change them |

## The decision

| | |
| --- | --- |
| Release, release narrower, not yet, or stop | |
| Why, from the rows above | |
| What must be true before I look again | |
| Date | |
