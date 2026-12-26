# Run: two models share one duty (step 16)

Evidence: **scripted**. Two scripted models behind the real port, on simulated time and a local database. No provider was called. Written by Claude on 26 December 2026 from case RT01 in `evals/reports/routes-2026-12-24.md`. The picture is `trace.png`.

| | |
| --- | --- |
| Trigger | The reference day's events, Wednesday 3 March 2027 |
| Tenant | `sunrise-bakery` |
| Duties | `classify-events` on one model, `watch-bills` on the other |
| Requests | 7, each to the model named for that work and to no other |
| Result | 16 of 16 checks of the reference day pass |

**What passes between the two models:** a typed record with the event's ID, its class after code has checked it, and the bill. No free text crosses: the first model's reason is in no prompt of the second (RT03), and a class that code overruled arrives corrected (RT02).

| When something goes wrong | What happened | Case |
| --- | --- | --- |
| The provider is down | the next model on the route answers | RT08 |
| The next model hasn't qualified | refused, nothing sent | RT09 |
| The next provider is prohibited | refused, zero requests | RT10 |
| Escalation reaches its cap | it stops, and the log says why | RT06, RT07 |

**Not measured:** the league and the shadow week with live models. So no model has been promoted, and the routes are the ones from before the league.
