# Run: the matched benchmark (step 17)

Evidence: **measured on one side only**, scored by code and by my labels. My worker's live runs were made on 27 December 2026, in two parts because of the free daily limit. There is no usable run of the reference product. Written by Claude on 27 December 2026. There is no `trace.png` yet.

| Side | State | Why |
| --- | --- | --- |
| Claude Duet | unavailable | It uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan |
| My worker, live, k 3 | all 21 runs kept: three each of day-a to day-g | Workers AI, `@cf/openai/gpt-oss-120b`. Its free daily limit stopped the first try at day-g run 2, which isn't kept; runs 2 and 3 were made later on 27 December. Scored by code the same day |
| My worker, live, the hostile day after the repair, k 3 | all 3 runs kept (`day-g-repaired`) | Workers AI, the same model and files, $0.027, 27 December. Scored the same day |

What is ready: the protocol, the files both systems would read, the scorer and the scorecard with its cells marked unavailable (`benchmarks/`). `npm run matched -- --worker` with no provider checks the script on a stand-in and writes nothing.

## The score

| Day | Runs of a case accepted | |
| --- | --- | --- |
| The reference day | 21 of 21 | |
| Five quiet days | 6 of 6 on each | |
| The hostile day, first runs | 10 of 12 | in two runs it took a false claim as true |
| The hostile day, after the repair | 12 of 12 | three new runs, on the same files |

`npm run gate` **fails** on this step. On the hostile day it believed an impostor who wrote before the real supplier, and it put 16 messages in front of Nadia in each run, where one mattered (alert precision 3 of 48). The first is repaired, and in three new runs every case passes. The second isn't repaired: 15 messages in each new run, so the gate still fails on that rule alone (alert precision 3 of 45). What I make of it is in [the summary](benchmarks/SUMMARY.md).

The worker changed after the first 19 runs, on 27 December 2026: an alert now lists every source behind an option, not only some. So day-g runs 2 and 3, made after the change, can have longer source lists than day-g run 1. The IDs are hidden before anyone labels a text. I scored those 19 transcripts with their own lists and again with longer ones: no score changed.

No cell is filled from a vendor's description. What the vendor's pages say is labelled documented, in `benchmarks/SUMMARY.md`.
