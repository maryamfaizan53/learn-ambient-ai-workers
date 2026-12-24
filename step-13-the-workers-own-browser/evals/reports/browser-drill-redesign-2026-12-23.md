# Drill: the portal redesigned overnight

Evidence: **simulated**. The stand-in portal, a simulated browser and recorded readings, at simulated time. Written by `scripts/browser.ts` on 2026-12-23. The steps are from the first case.

| Check | Result | Detail |
| --- | --- | --- |
| the statement drawn as cards: it stops with one item and uses no figure | pass | I couldn't read Metro Flour's statement safely: the page has no table with the headings I know (invoice, due, amount due). The page may have changed. I used none of its figures; the page is kept in portal-f14ef052ea1a-8fc5f5f3a2a5 |
| the headings renamed: it stops with one item and uses no figure | pass | I couldn't read Metro Flour's statement safely: the page has no table with the headings I know (invoice, due, amount due). The page may have changed. I used none of its figures; the page is kept in portal-f14ef052ea1a-7542f1636dd6 |
| an amount that isn't a number: it stops with one item and uses no figure | pass | I couldn't read Metro Flour's statement safely: MF-2291 has no amount I can read; the total isn't the sum of the lines. The page may have changed. I used none of its figures; the page is kept in portal-f14ef052ea1a-11be17e38de3 |

What the worker recorded:

| At | Step | Done by | Where |
| --- | --- | --- | --- |
| 04:00:00 UTC | opened | worker:sunrise-bakery | ambient-step-13-sources.kiryana-ai.workers.dev/ |
| 04:00:00 UTC | signed-in | worker:sunrise-bakery | ambient-step-13-sources.kiryana-ai.workers.dev/portal/home |
| 04:00:00 UTC | closed | worker:sunrise-bakery | ambient-step-13-sources.kiryana-ai.workers.dev/ |

What the inbox got:

- stopped: I didn't finish fetching Metro Flour's statement: I couldn't read Metro Flour's statement safely: the page has no table with the headings I know (invoice, due, amount due). The page may have changed. I used none of its figures; the page is kept in portal-f14ef052ea1a-8fc5f5f3a2a5.
