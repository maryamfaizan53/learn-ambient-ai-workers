# Drill 4: a shop leaves in the middle of a morning

Drafted by Claude on 24 December 2026. The step's checklist asks for four drills and its text names three, so this fourth one is Claude's choice.

**What happened.** At 08:15 on the reference day, after the first alert, Sunrise Bakery moves to a second account. The worker is switched off, its work is exported, and the export is restored in an empty database with other keys and another signing key.

**What was checked** (`npm run evals:portability`, on two local databases with scripted answers):

| Question | Result |
| --- | --- |
| Does the day still pass its answer key in the new place? | 3 of 3 |
| Is Nadia told anything twice? | No: two alerts in all, one from each account |
| Does an old approval still work? | No. Nothing is sent until she says yes again |
| Is an event that was waiting handled? | Once, signed again for the new account |
| Does a file changed on the way get in? | No, and nothing is written |

**What it found.** An event that waits at a limit counts as "being handled" in the record, so the first version refused to export any shop with waiting work. The export now looks at what is waiting too.

**Still open.** The same move between two real accounts hasn't been done ([RUN-IT.md](../../RUN-IT.md), mode 3).
