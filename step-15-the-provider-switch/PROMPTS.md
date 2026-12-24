# Step 15 prompts

## Keys, provider policy and the switch

```text
Copy step 14 into step-15-the-provider-switch by the copy rules. Build my step 15 call from the Decisions table of
NOTES.md: a checkpoint holds only the task status, the verified source IDs and the checked information; the old model's
approvals don't pass to the new one; with no approved model the financial work stops and Nadia is asked; she sees the
change, the pending work, what was carried and that no action was taken. The keys suite first, at least 10 cases, then
the policy and key references, then the switch suite: both directions three times each, and the prohibited run with the
zero-bytes check from two logs. The port checks policy first, capability second, cost last. No live runs, nothing
deployed.
```

Claude drafted this brief from the step's work items and my call.

What came up while building it:

- Step 3's record for gpt-oss-120b didn't count here: the rule file has gained duties since, so its version differs. The same 60 recorded answers were scored again under the current rule, with no new run. They pass, 60 of 60.
- The bills prompt named the earlier options by the names the old model gave them. It now names them by what they are: pay or ask, the bill and the date.
- Workers AI requests weren't in AI Gateway's log at all, so that log could prove nothing about them. They now go through the gateway.
- A key that is missing was first noticed after the change of model was recorded. The port now checks the key before that.

## The live scripts

```text
Write a run I can start myself: the reference day on real models, changing provider at 08:15, in either direction, and a
prohibited run, each with a budget it can't pass. It keeps the outbound log without any prompt, answer or key. Then a
check that reads that log and the gateway's for the same minutes and fails on any request to the prohibited provider.
Refuse to start, with nothing spent, if a model hasn't passed step 3's rule for a duty.
```

Claude drafted this brief from the evidence the step asks for.
