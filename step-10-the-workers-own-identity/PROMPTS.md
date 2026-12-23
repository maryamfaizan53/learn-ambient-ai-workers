# Step 10 prompts

## Work items 1 and 3 to 8: the worker's own identity, the identity suite and the loop drill

```text
Copy step 9 into step-10-the-workers-own-identity by the copy rules. First list every place the worker acts under a
borrowed identity or spends with no limit. Write the identity suite before the code (at least 12 cases) and show it
failing on step 9's worker. Then src/identity/: a principal per company that the worker can read but never change; its
own address, with mail in as signed events (company from the address, never the text) and mail out with an honest
signature; one key per company and service, opened only where it is used; an activity record in the same transaction as
every action; and a spending meter checked before each model call, with limits per task, per duty per day and per
company per month. At a limit the work waits and Nadia is told once.

Then the drill: make the 08:30 model loop and show the task limit stops it, with one inbox item and the cost so far.
How the worker introduces itself and who sets its limits is my design call: until I decide, no email leaves. Live runs
are mine, with my keys. Nothing is sent, paid or deployed.
```

## After my design call

```text
Build my step 10 call from the Decisions table of NOTES.md: a name for each duty in the signature, replies to the worker
and to Nadia, limits only she can set after a read-back, stop and ask at a limit, and a new bank account in an email
changes nothing. Keep every rail. Tests from recorded answers only.
```

Claude drafted this brief from the step's work items after I said "step 3 start kro ... step 19 tak jitna bhi kaam hai sub complete kro" (22 Dec).

What came up while building it:

- The suite could not even load on step 9 (there is no `src/identity/`), which is the failing run the step asks for. The code was drafted in the same session before that run, so this was not strictly test first.
- Waiting events were first stored as `jsonb`. Postgres reordered their keys, the signature no longer matched and nothing was ever taken up again. The suite caught it; they are now kept as the signed text.

## Work item 1: what the inventory found in step 9

| Borrowed or shared | Where | Now |
| --- | --- | --- |
| Duties acted as nobody: tasks, drafts and alerts named no actor | `src/records/`, `src/duties/` | the company's principal, on every action |
| One secret held every company's sources token | `src/inbox/wire.ts`, `src/triggers/worker-entry.ts` | one key per company |
| Model provider keys shared by every company | `src/models/port.ts` | one key per company in the duties; Part I's chat still shares |
| One WhatsApp token for every company | `src/worker/index.ts` | unchanged |
| Drafts ended "Kind regards, Nadia" | recorded answers, `src/duties/bills.ts` | the prompt says not to sign; a text signed as a person can't be sent |
| Model spending limited only by daily token counts, or checked after the run | `src/worker/index.ts`, `src/models/` | duties: checked in dollars before each call; Part I's chat unchanged |
