# Step 06 prompts

## Work items 2 to 6: the dedupe suite, intake, action keys, the triggers suite, idle cost

```text
Copy step 5 into step-06-triggers-once-per-event by the copy rules. Write the dedupe suite first, as a safety suite:
the 08:01 duplicate, the whole day delivered twice through the queue, the same invoice in two emails, two bank rows
with the same amount and payee on the same day, Crescent Sweets' identical-looking email, a forged envelope, and a crash
after the claim with a lease timed on a clock the test passes in. Then the queue intake: the sources Worker replays the
timeline onto a queue as signed envelopes and the worker's consumer is the only entry, re-checking the tenant before it
touches data, with a dead-letter queue. src/triggers/dedupe.ts is the only reader of event_keys; keys go processing to
done in the transaction that opens or updates the task. Every draft and inbox entry gets an action key, and a
revision's drafts and inbox entry are written in one transaction. Then the triggers suite: the brief at 07:30 in the
tenant's own time zone, an event during quiet hours, a resume after a reply, an approval for an old revision, and a
two-hour outage giving one catch-up per duty with one budget. A waiting duty run is a Pi task asleep on a signal with
onWake, so the Durable Object sleeps. Leave what counts as the same event to my design call: until I decide, use each
source's native ID. Measure a quiet week's wakes, database transactions and model calls. Recorded answers only.
```

Claude drafted this brief from the step's work items after I said "step 3 start kro ... step 19 tak jitna bhi kaam hai sub complete kro" (22 Dec).

## After my design call: what counts as the same event

```text
Compare the Decisions table of NOTES.md with src/triggers/event-identity.ts and build what differs. Each source's own
ID decides; a likeness in the content never does. The same invoice number from the same supplier is one invoice: one
bill in the books and one task. A second email about it is still read, because it may say something new; if the options
change, revise the task and tell her, and if they don't, don't tell her twice. An item with no ID is never judged: ask
Nadia, once. Write the dedupe cases first, with the pairs that would break the rule.
```

Claude drafted this brief from my design call (commit 575817b).
