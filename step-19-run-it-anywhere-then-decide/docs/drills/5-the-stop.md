# Drill 5: stop every shop

Drafted by Claude on 26 December 2026, after I asked how the worker is switched off in five minutes. `PILOT.md` asks for a stop for one shop and for all, timed. Only the first existed.

**What was added.** `npm run worker:switch -- --all --off --yes`, run by the database owner. Switching on again is one shop at a time, so a shop that was off before the stop stays off.

**What was checked** (`test/identity/stop-everyone.test.ts`, a local database, two made-up shops, scripted answers):

| Question | Result |
| --- | --- |
| How long from the stop until a send is refused, with both shops on? | 40 ms in one run. The limit in `PILOT.md` is five minutes |
| Is an email sent that was approved before the stop? | No |
| If one shop is switched on again, does the other stay off? | Yes |
| Does the command say "stopped" when it can't see the shops? | No. With the wrong database user it says that nothing was switched off |

**What the time leaves out.** Noticing the problem, opening a terminal and reaching the real database. Those take longer than the command.

**On Cloudflare, 26 December 2026.** In the free trial, `npm run free:check` switched off both made-up shops from my computer and then sent the deployed worker 50 new mails. 6.3 seconds after the stop began, the worker held the mail and asked no model. One run. The trial can't send or pay, so a refused send was checked only on the local database.

**Still open.** The stop timed by me with a clock, from the moment I hear of a problem. It belongs to the three-day rehearsal in `PILOT.md`.
