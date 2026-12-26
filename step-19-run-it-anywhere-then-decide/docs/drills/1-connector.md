# Drill 1: the sources connector breaks

Drafted by Claude on 24 December 2026 from a run on made-up data. **Approved with a condition** by me on 26 December 2026 (my review, below). Claude then made the change the condition asks for (last section).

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

- If the sources Worker doesn't answer at all, the event is retried, then goes to the dead-letter queue. Nadia isn't told. *(True when I reviewed it. Changed since: see the last section.)*
- Steps 4 to 18 still have the old client. Only step 19 is repaired.

**My review of the repair** (I fill this in after reading the diff of those files):

| Question | My answer |
| --- | --- |
| Does the message tell Nadia what she must do herself? | Haan, message usay batata hai ke bank aur email khud check kare aur pending tasks par action na le. Lekin message mein yeh aur clear hona chahiye ke source theek hone tak kya nahi karna. |
| Is anything else changed that this fault didn't need? | Nahi, changes isi problem ko fix karne ke liye hain. Lekin calendar kharab hone par bhi bill rukna thora zyada sakht lagta hai. |
| Approved, or what must change | Approve, magar shart ke saath. Agar sources Worker bilkul response na de to Nadia ko bhi bataya jaye, sirf dead-letter queue mein event na chala jaye. |
| Date | 26 December 2026 |

**Meri main concern:** System ko kabhi bhi missing data ko zero ya normal result samajh kar nahi dikhana chahiye. Aur jab source bilkul band ho, Nadia ko khamoshi mein nahi rakhna chahiye.

## After my review: the condition

Made by Claude on 26 December 2026.

- **A source that gives no answer** (`SourceDown` in `src/sources/client.ts`) is asked again by the queue. If the third try finds none either, about five minutes later, the event waits with its envelope like any other, and Nadia is told once that day. The dead-letter queue is no longer where it ends.
- **What not to do** is now in the message: "Until I can read it again: look at your mail and your bank yourself, don't act on the options in an open task, and don't take my silence as a quiet day."
- **Her email alert goes out on its own** (`src/triggers/worker-entry.ts`). Before, other work that stopped on the broken source could have held it back.
- **Checked:** three more tests in `test/drills/connector.test.ts`: down all morning (told once, nothing made up, nothing in the dead-letter queue, no model asked), back again (everything handled once, balance 150,000), and a short gap (she hears nothing of it).
- **Not checked:** the email change, by a test of its own. It was read and type-checked only, and nothing is deployed.

## My decision on the calendar

I called it a little too strict that a broken calendar stops a bill. On 26 December 2026 I decided: the bill is still checked, and Nadia is told. In my words: "calendar khrab ho to bill pe check ho or nadiya ko bhi btaya jai". Claude made the change the same day.

- **Why it is safe for bills:** no figure, date or option on a bill comes from the calendar (`src/money/ledger.ts` reads the bank and the documents). The mailbox, the bank feed and the documents still stop a bill.
- **Where the calendar does matter:** the month's close date comes from it. Code used to wave away an urgent message about the close when it found no close date. Without the calendar it can't know, so such a message now reaches her.
- **What she is told, once a day:** "I can't read your calendar right now. I still check your bills, because no figure or date on a bill comes from your calendar. Until I can read it again, look at your calendar yourself: I won't notice anything new or changed in it, and I tell you of any message about the month's close that sounds urgent, because I can't check its date."
- **The task still opens** in her inbox, with a line that says the calendar is missing.
- **Checked:** the same morning with and without the calendar gives the same tasks, options, figures and alerts (`test/drills/connector.test.ts`).
- **A difference from the other sources:** she is told at the first failure, not after three tries, because the bill doesn't wait for a retry.
