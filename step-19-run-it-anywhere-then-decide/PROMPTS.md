# Prompts for step 19

## Export, restore and the three modes

```text
Copy step 18 into step-19-run-it-anywhere-then-decide by the copy rules. One shop's work leaves in one checked file: its
duties, tasks, corrections and records, with no key and every approval void. Restore it in a second account where every
action asks again. Prove it with a day that starts in one account and finishes in the other, and run the same day hosted, on
the shop's own key and independently. Nothing deployed and no live model.
```

Claude drafted this brief from the step's work items.

What came up while building it:

- A shop with an event waiting at its limit couldn't be exported, because that event counts as being handled. The export looks at what is waiting too.
- User IDs differ between accounts. The restore refuses until every person in the file is named.
- A stop she set at a limit comes along, and only she lifts it.

## The drills

```text
Break a sources connector the way a vendor would, see what Nadia is told, repair it and leave the repair for my review.
Rehearse a Pi upgrade on a copy with a run waiting for her yes. Check the model for drift, shop by shop. Write a short
incident note for each: what broke, how I knew, what changed, what was checked after.
```

Claude drafted this brief from the step's work items.

- The broken connector gave no error at all: the old client read a changed answer as an empty one and said "Balance now: 0".
- The first repair called the bank feed's own balance row broken. The drill's second half, after the repair, caught it.

```text
Approve, magar shart ke saath. Agar sources Worker bilkul response na de to Nadia ko bhi bataya jaye, sirf dead-letter
queue mein event na chala jaye.
```

My condition from the review, word for word.

- The connection was opened before the event was known, so there was nothing to keep and nobody to tell. It is opened at the first question now.
- Telling her at the first failure would make news of every short gap, so the queue tries three times first.

## The papers

```text
Draft PILOT.md from my design call and mark every line that is yours. Draft RUN-IT.md so that a classmate needs nothing from
me. Collect the evidence for the release review and leave the decision empty. Answer the eight questions of the final report
from the records, with a label on every number.
```

Claude drafted this brief from the step's work items and my call.

## A calendar that doesn't answer (26 December 2026)

```text
kia faisla han clanedar khrab ho to bill pe check ho han or nadiya ko bhi btaya jai
```

My decision after the first drill: a broken calendar no longer stops a bill. The bill is still checked, and Nadia is told that the calendar couldn't be read.

## Free plans only (26 December 2026)

```text
paid mjhe nahi lagana free hi lagana hai har jaga, or ye baat hum saaf likhenge k free account use kioa hai
```

My decision. What it left unmeasured is in `RELEASE-REVIEW.md`, under "Built on free accounts".

## The stop for every shop (26 December 2026)

```text
5 min me band karne ka tareeq kia hoga? kia isko banna chahaye?
```

I asked while weighing the release decision. Claude found that only one shop at a time could be switched off, added the stop for all and tested it ([drill 5](docs/drills/5-the-stop.md)).

## The worker on Cloudflare, on free accounts (26 December 2026)

```text
ye abhi start krwao Alag database, queue, secrets aur sources Worker chahiye. Worker ki apni email ke liye domain bhi.
```

I asked for the bills worker to run on Cloudflare the same day. Claude wrote the free config, the helper and its test. I ran the deploys and the check. I have no domain, so the worker's own email isn't part of the trial. The first check failed on a fault in our code, and the second passed ([RUN-IT.md](RUN-IT.md#on-free-accounts-a-trial-of-mode-1)).
