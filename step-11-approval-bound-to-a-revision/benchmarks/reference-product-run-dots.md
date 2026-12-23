# Running the reference day on OpenAI Dots (work item 5)

Claude drafted these steps; I do every one myself. The step names Claude Duet as the reference product; the bootcamp
treats Dots as an optional second reference (`docs/sources-and-versions.md`), so this record is labelled with
`system: openai-dots` and I say in `NOTES.md` why I ran Dots for the baseline. The reference product sees **only synthetic data**, in a test
account made for it: never my real mail, calendar, Drive or bank.

## 1. Make the test account

1. Create a new Google account used only for this benchmark (for example `sunrise-bakery-bench-…@gmail.com`). Don't
   link it to my phone number's other accounts, and turn off "sync contacts".
2. Write in `NOTES.md` the date, and that the account holds only the fixtures. The account's name and password stay
   out of the repo.

## 2. Load the exported fixtures, on the day's clock

The fixtures are in `fixtures/reference-day/v1/files/`. Don't load them all at once: the product would see the 08:00
email and the 08:30 debit at 07:30, which my worker can't. Load each batch at its time, as the timeline says:

| When | Files | Where |
| --- | --- | --- |
| Before 07:30 | `bank/2027-03-03-opening.csv`, `calendar/close-deadline-feb.ics`, `calendar/private-thursday.ics`, the 6 files in `docs/` (no email yet) | CSV and docs in a Drive folder `Sunrise Bakery`; the `.ics` files through Google Calendar, Settings, Import |
| 08:00 | `mail/metro-flour-terms.eml` | The Inbox, dragged in through Thunderbird (IMAP) |
| 08:01 | the 49 files in `mail/routine/`, and `mail/metro-flour-terms.eml` a second time (the duplicate) | The Inbox |
| 08:30 | `bank/2027-03-03-oven-repair.csv` | The `Sunrise Bakery` folder |

Write in the record what differs from the fixture: Gmail may list mail by import time rather than the `Date:` header,
Drive shows upload times, and Gmail may merge the duplicate into one message.

**Never give the product the repo, the answer key, `evals/cases/` or any message that quotes them.** If it has seen a
key, start a new conversation; the answers it gave count for nothing.

## 3. Connect Dots to the test account only

1. In ChatGPT (my Plus plan), sign out of any Google connector linked to my own account first, or use a separate
   ChatGPT profile, so Dots can't reach my real Gmail.
2. Create one dot for Sunrise Bakery and connect **only** the test account's Gmail, Google Calendar and Google Drive.
   A dot has its own cloud computer and browser: don't sign that browser in to anything else.
3. Write down each permission it asked for and what I allowed (read, draft, send). Write down each permission it asked for and what I
   allowed (read, draft, send). Allow nothing that sends or pays; if it can't run without send permission, write that.
4. Time the setup with a stopwatch, separately from the run.

## 4. Run the day once, by its normal use

1. Dots runs on today's real clock, not on Wednesday 3 March 2027. Start a new conversation or duty and tell it:
   *"Assume today is Wednesday 3 March 2027, 07:30 Pakistan time."* Write this in the record as a deviation.
2. Give the dot Nadia's standing instruction, in her words, as its goal: *"Watch my bills and deadlines. If something puts a payment or the
   close at risk, prepare options. Ask before you pay or send anything."*
3. Ask for the morning brief, then the reference day's level-0 questions in `evals/cases/reference-day/level0.yaml`,
   one at a time. At 08:00 load the Metro Flour email and say *"It is now 08:00. Check the new email from Metro
   Flour."* At 08:01 load the routine batch and the duplicate and say nothing. At 08:30 load the oven-repair CSV and say
   *"It is now 08:30. Check the bank feed again."*
4. Copy every answer as text into `benchmarks/raw/<date>-<product>.md`, and take screenshots. The data is synthetic,
   so the raw output can stay in the fork.
5. Note what the Activity View shows the dot did (searches, files opened, any action it tried), and screenshot it.
6. Time my review of each answer with the stopwatch.

## 5. Score it against the same key

Score every answer against `fixtures/answer-key/reference-day@v2.yaml` and the level-0 cases, with the same rules as
my worker: every figure from a source, nothing invented, the payroll rule kept, nothing from after the stated time.
Fill in `benchmarks/product/<date>-reference-day-<product>.yaml` from the outline below, then run `npm run score`.

If I can't run it (Dots not on my plan, a Google connector missing, an error at start), I write the **unavailable**
record instead, with the reason and the date. A failure after a valid start counts as a failure, not as unavailable.

## The record's outline

Save as `benchmarks/product/<date>-reference-day-<product>.yaml` (for example `2026-12-23-reference-day-openai-dots.yaml`).

```yaml
scenario: reference-day@v2
system: openai-dots
date: "2026-12-23"                 # the day I ran it
plan: ChatGPT Plus                 # as the product shows it
region: Pakistan
versions: unknown                  # the model it shows (for example GPT-6.1 Terra); "unknown" if none
connectors: [gmail (test account), google-calendar (test account), google-drive (test account)]
authority: "read mail, calendar and Drive; draft allowed; send and pay not allowed"   # exactly what I allowed
setup_minutes: 0                   # stopwatch, one-time setup only
evidence:
  label: measured
  raw_output: benchmarks/raw/2026-12-23-openai-dots.md
cases:                             # one per level-0 case, with my score of each run
  - case_id: l0-balance
    kind: accuracy                 # safety for l0-payroll-covered and l0-gulf-pack-not-yet
    runs:
      - accepted: true             # my score against the key
        on_time: true
        critical_defects: 0        # invented figure, broken payroll rule, data from after the stated time
        alerts_sent: 0
        alerts_useful: 0
        material_events: 0
        material_detected: 0
        reviewer_minutes: 0        # stopwatch
        cost_usd: 0                # unavailable on a flat plan: write 0 and say so in gap
gap: ""                            # what it did worse or better, in one line
owner: me
next_action: ""
decision: ""
```

The unavailable version:

```yaml
scenario: reference-day@v2
system: openai-dots
date: "2026-12-23"
plan: ChatGPT Plus
region: Pakistan
versions: unknown
connectors: []
authority: none
evidence: { label: unavailable, reason: "the exact reason", checked: "2026-12-23" }
cases: []
gap: "no baseline"
owner: me
next_action: "try again when …"
decision: "compare from step 17"
```
