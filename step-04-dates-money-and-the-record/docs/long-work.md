# Long work, moments and actions that can't be undone (step 23)

> **Status: the co-founder's draft, written from what's built on 13 Dec 2026.** The step asks the founder to write this list herself before any code. Check every line, and add any action you think is missing.

## Tools that start long work

- `start_close` starts the month's udhaar close (the step 19 Workflow). The Workflow run's id is the job handle, and starting the same month twice gives the same job.

## Moments a customer should hear about (events)

| Moment | Who hears | What the event carries |
| --- | --- | --- |
| The close started | members of that shop only | job id, status, time (no names or amounts) |
| The close is waiting for the owner | the same | the same |
| The close finished, or failed | the same | the same |

The summary itself (names and amounts) goes only to the owner on WhatsApp, never in an event.

## Actions that can't be undone, and the question the person answers

| Action | Who may | Question | How the person answers |
| --- | --- | --- | --- |
| Post an udhaar entry | owner | "X ne Rs N ka udhaar liya. sahi hai?" | WhatsApp "haan", the review screen's Haan button, or the app's form (`confirm_udhaar`) |
| Confirm the month's close | owner | "Is mahine ka udhaar hisaab sahi hai?" | the app's form (`approve_close`), or the signed link (`/approve`) where the app has no forms. **Never a chat reply** |

A correction is a new entry, so a wrong entry is not lost: it is corrected, not erased.
