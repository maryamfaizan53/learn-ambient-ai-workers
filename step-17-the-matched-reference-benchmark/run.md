# Run: the matched benchmark (step 17)

Evidence: **partly measured, not scored**. My worker's live runs were made on 27 December 2026, in two parts because of the free daily limit. There is no usable run of the reference product. Written by Claude on 27 December 2026. There is no `trace.png` yet.

| Side | State | Why |
| --- | --- | --- |
| Claude Duet | unavailable | It uses the memory of the Claude account it runs in, mine holds this project, and my clean test account has no Pro plan |
| My worker, live, k 3 | all 21 runs kept: three each of day-a to day-g | Workers AI, `@cf/openai/gpt-oss-120b`. Its free daily limit stopped the first try at day-g run 2, which isn't kept; runs 2 and 3 were made later on 27 December. None is scored yet |

What is ready: the protocol, the files both systems would read, the scorer and the scorecard with its cells marked unavailable (`benchmarks/`). `npm run matched -- --worker` with no provider checks the script on a stand-in and writes nothing.

The 21 transcripts haven't been labelled or scored, so the scorecard doesn't use them yet.

The worker changed after the first 19 runs, on 27 December 2026: an alert now lists every source behind an option, not only some. So day-g runs 2 and 3, made after the change, can have longer source lists than day-g run 1. The IDs are hidden before anyone labels a text. I scored those 19 transcripts with their own lists and again with longer ones: no score changed.

No cell is filled from a vendor's description. What the vendor's pages say is labelled documented, in `benchmarks/SUMMARY.md`.
