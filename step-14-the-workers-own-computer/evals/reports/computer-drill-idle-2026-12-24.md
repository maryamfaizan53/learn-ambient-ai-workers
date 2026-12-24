# Drill: a machine left running

Evidence: **simulated**. The real scripts, policy, database and checks, on a stand-in machine at simulated time; the costs are Cloudflare's list prices for that time. Written by `scripts/computer.ts` on 2026-12-24.

| Check | Result | Detail |
| --- | --- | --- |
| after fourteen minutes it is still there | pass | within the limit |
| past fifteen minutes it is stopped, and its cost recorded | pass | 15 minutes, $0.001814 |
| the work goes on from the saved folder | pass | total $0.001854 |

The worker died with its machine running. Fifteen idle minutes cost $0.001814. The same machine left on for thirty days would cost about $5.22, for each company.

| At | Step | Detail |
| --- | --- | --- |
| 04:00:00 UTC | started | {"internet":false} |
| 04:00:00 UTC | inputs | {"files":[{"name":"bank.csv","source":"sb-close-bank-2027-02","version":"18eef41befb4b433"},{"name":"books.csv","source":"sb-close-books-2027-02","version":"e0160b2637563c9a"},{"name":"settlements.csv","source":"sb-close |
| 04:16:00 UTC | stopped | {"usd":0.001814,"why":"idle","seconds":900} |
| 04:16:00 UTC | started | {"internet":false} |
| 04:16:00 UTC | restored | {"files":6} |
| 04:16:00 UTC | inputs | {"files":[{"name":"bank.csv","source":"sb-close-bank-2027-02","version":"18eef41befb4b433"},{"name":"books.csv","source":"sb-close-books-2027-02","version":"e0160b2637563c9a"},{"name":"settlements.csv","source":"sb-close |
| 04:16:20 UTC | job | {"ms":20000,"job":"reconcile-bank"} |
| 04:16:20 UTC | saved | {"file":"out/workbook.xlsx","sha256":"e9ca56aadd0d88788ea40a2c73bedd3f25e0faa59706f5a8f0fc38109ecc6a1c"} |
| 04:16:20 UTC | checked | {"open":3,"matched":10,"bankClose":210000,"bookClose":213350} |
| 04:16:20 UTC | stopped | {"usd":0.00004,"why":"done","seconds":20} |
| 04:16:20 UTC | delivered | {} |
