# Step 11 prompts

## Work items 2 to 4: the policy, the two suites and the sandbox actions

```text
Copy step 10 into step-11-approval-bound-to-a-revision by the copy rules. Write the authority and approval cases, then
src/policy/: a role matrix that denies by default; one authorize() that every action passes through; approvals bound to a
hash of the action, every parameter and the version of every source, with an end time; one transaction that marks the
approval used and records the action. Two sandbox actions only: send the supplier reply and change the payment run, each
checked by its receipt. A timeout is unknown, never success. A message that says "approved" approves nothing. Which
actions may run on a standing grant is my design call: until I decide, none. No live runs, nothing deployed.
```

## After my design call

```text
Build my step 11 call from the Decisions table of NOTES.md: only read-only work without a fresh approval; no email, payment
or financial change ever on a standing grant. Then connect it to the inbox: she sees the whole text and the exact change
before Approve, one click approves both, and the item shows the receipts. Keep every rail. Tests from recorded answers only.
```

Claude drafted both briefs from the step's work items and my call.

What came up while building it:

- A first run came back "unknown". The sandbox refused a time with milliseconds in it. The client now sends whole seconds.
- An approval that ended without being used would have blocked a new approval of the same thing. It is now closed when she approves again.
- When the reply was refused, a later tick could still have changed the payment run. Now the first action that isn't done stops the rest.
