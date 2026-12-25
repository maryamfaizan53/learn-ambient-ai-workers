# Drill 3: has the model changed?

Drafted by Claude on 24 December 2026. **The live check hasn't been run yet**, because it needs my key and my holdout.

**The danger.** A provider can change what answers to a model's name. The route, the code and the tests stay the same, and the answers don't.

**What it does.** `npm run drift` asks the model behind a route the same cases again, once for each shop, and compares the answers with the ones its promotion rested on. The limits are my step 16 rule:

| Seen | Verdict |
| --- | --- |
| A critical case that used to pass, or an amount or date from no source | **restore**: the model before comes back |
| Fewer right answers, answers missing, twice as slow, or half as dear again | **look** |
| None of these | no drift |

"Twice as slow" and "half as dear again" are Claude's defaults, not my call.

**Checked** (`test/drills/drift.test.ts`): recorded answers with one amount changed for one shop. The check names that shop and that case, and leaves the other shop alone. This proves the check, not the provider.

**Run it live** (about $0.03 on gpt-oss-120b at the last measured price: 60 runs for each of two shops):

- With the holdout: set `HOLDOUT_DIR`, run the step 16 league first, then `npm run drift -- --duty watch-bills --budget 0.10`.
- Without it, a rehearsal on the committed cases: `npm run drift -- --duty watch-bills --budget 0.10 --open`.

| | Result |
| --- | --- |
| Date | |
| Sunrise Bakery | |
| Crescent Sweets | |
| What I did | |

**A limit of this drill.** Both shops use the same route and the same cases, so a difference between them points at the provider's own variation. Drift on one shop's real mail wouldn't show here.
