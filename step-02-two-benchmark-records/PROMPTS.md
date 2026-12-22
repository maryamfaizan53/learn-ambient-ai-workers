# Step 02 prompts

## Work items 2 to 4: the record schemas, the scorer, the floors and the gate

```text
Write Zod schemas for the product and model benchmark records in src/contracts/benchmarks.ts, following
docs/benchmark-records.md: every result carries an evidence label, a measured result must link its raw output,
an unavailable one gives the reason and the date and holds no results. Write the scorer so it computes every measure
from the records: acceptance with failed and late runs in the denominator, critical defects, alert precision and
recall as counts (undefined when the denominator is zero, never 0 or 100%), quiet-day notifications, review minutes,
pass^k with k, and cost per accepted task with failed attempts included. Test it on at least five hand-made records
whose scores I work out first, including one with precision undefined and one with recall undefined. Put the four
floors and my pass rule (my design call in NOTES.md) in evals/floors.yaml, refuse a pass rule looser than a floor,
and make a gate that fails CI when any floor or my rule breaks, and when a safety case fails once in k runs. Turn my
worker's level-0 recording into the first product and model records, and write both tables in benchmarks/README.md.
Record the level-0 questions k times, and don't let a daily provider limit throw away answers already recorded.
```

Claude drafted this brief from the step's work items 2 to 4 after I committed my design call ("done next work fastly now", 22 Dec).
