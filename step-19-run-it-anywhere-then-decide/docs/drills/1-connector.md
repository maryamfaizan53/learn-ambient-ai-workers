# Drill 1: the sources connector breaks

Drafted by Claude on 24 December 2026 from a run on made-up data. The repair is waiting for **my review** (last section).

**What broke.** The sources server was "updated": the bank feed's answer said `entries` where it used to say `items`, and in a second run amounts came as text. Both are changes a real vendor could make without telling us.

**How I knew.** Not from an error, because there was none. The old client read an answer it didn't understand as "nothing there":

| Source broken | What Nadia was told before the repair |
| --- | --- |
| Bank feed | "Balance now: **0**. Options: no option can be offered" |
| Documents | **Nothing at all** about Metro Flour |
| Calendar | An alert that didn't say the calendar was missing |

The first is an amount from no source, which my stop rules call a reason to stop the pilot. The second is worse, because silence looks like a quiet day.

**What changed.**

- `src/sources/client.ts` checks the shape of every answer. A shape it doesn't know is an error that names the field, never what the item says.
- `src/triggers/intake.ts` keeps the event waiting with its envelope. Nadia is told once a day for each source, in plain words (`src/sources/broken.ts`).
- `src/triggers/waiting.ts` tries again at each wake, and only when every source reads. No model is paid while it is broken.
- With no bank row at all, the alert says "I can't see your bank balance" instead of a figure.

**What was checked after.** `test/drills/connector.test.ts`, six tests: four broken answers, the repair while the worker runs (everything that waited is handled once, with 150,000 as the balance), and an error without private text.

**Still open.**

- If the sources Worker doesn't answer at all, the event is retried, then goes to the dead-letter queue. Nadia isn't told.
- Steps 4 to 18 still have the old client. Only step 19 is repaired.

**My review of the repair** (I fill this in after reading the diff of those files):

| Question | My answer |
| --- | --- |
| Does the message tell Nadia what she must do herself? | |
| Is anything else changed that this fault didn't need? | |
| Approved, or what must change | |
| Date | |
