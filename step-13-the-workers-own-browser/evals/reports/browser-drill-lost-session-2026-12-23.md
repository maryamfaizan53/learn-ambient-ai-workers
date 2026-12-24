# Drill: the session lost during the upload

Evidence: **simulated**. The stand-in portal, a simulated browser and recorded readings, at simulated time. Written by `scripts/browser.ts` on 2026-12-23. The worker is killed, started again fifteen minutes later, and once more after that.

| Check | Result | Detail |
| --- | --- | --- |
| the worker is killed just before the upload: one advice in the end | pass | 0 on the portal when it died, 1 after the restart, reference LD-b2d8c48d990f |
| the worker is killed just after the upload: one advice in the end | pass | 1 on the portal when it died, 1 after the restart, reference LD-b2d8c48d990f |

What the worker recorded (the second case):

| At | Step | Done by | Where |
| --- | --- | --- | --- |
| 04:00:00 UTC | opened | worker:sunrise-bakery | ambient-step-13-sources.kiryana-ai.workers.dev/ |
| 04:00:00 UTC | signed-in | worker:sunrise-bakery | ambient-step-13-sources.kiryana-ai.workers.dev/portal/home |
| 04:00:00 UTC | advices-read | worker:sunrise-bakery | ambient-step-13-sources.kiryana-ai.workers.dev/portal/remittance |
| 04:00:00 UTC | submitting | worker:sunrise-bakery | ambient-step-13-sources.kiryana-ai.workers.dev/portal/remittance |
| 04:15:00 UTC | signed-in | worker:sunrise-bakery | ambient-step-13-sources.kiryana-ai.workers.dev/portal/remittance |
| 04:15:00 UTC | advices-read | worker:sunrise-bakery | ambient-step-13-sources.kiryana-ai.workers.dev/portal/remittance |
| 04:15:00 UTC | closed | worker:sunrise-bakery | ambient-step-13-sources.kiryana-ai.workers.dev/ |

What the inbox got:

- notification: MF-2291 is in the run of 2027-03-05. If it was paid, shall I upload the payment advice to Metro Flour's portal? Open the item to see exactly what I'd send. I send nothing without your approval.
- follow-up: Done, as you approved: submit-remittance-advice. Receipt MFA-0001.
