# Step 16 prompts

## Routes, the handoff and the league

```text
Copy step 15 into step-16-many-models-and-the-league by the copy rules. Build my step 16 call from the Decisions table of
NOTES.md: a model takes over only when it is as accurate or better on the same cases, three runs each, every bills,
payroll, supplier payment and approval case right in every run; cost and speed after that; one critical error in live use
brings the old model back and stops the new one's testing. The routes suite first, at least 15 cases. The router is a
small function in the port, not a framework. Failover only to a model already on the route, escalation once and within a
cap, and a prohibited provider gets nothing on any path. The record between the two models has no free text. No live runs,
nothing deployed.
```

Claude drafted this brief from the step's work items and my call.

What came up while building it:

- Every route named Groq's gpt-oss-120b, which has no passing record yet, so the port would have refused all of them. The bills route now names the Workers AI model that passed 60 of 60.
- An answer that arrives without token counts was recorded as costing nothing, which would have won any league. It is now unknown, and an unknown cost is a gap.
- A model that stands in for one answer first looked like a change of model, which would have ended her approvals each time a provider was down for a minute. It now answers that one request only.

## The holdout and the shadow week

```text
Write the holdout as a script I run myself, into a folder outside this repo, with values drawn at random. Don't open what
it writes. The league reads it from that folder, refuses a folder inside the repo, and brings back scores and a hash, never
a case or an answer. Then a shadow week of seven simulated days: the challenger answers the same events, and nothing it
says reaches the worker.
```

Claude drafted this brief from the evidence the step asks for.
