# Drill: the machine stopped halfway through the close

Evidence: **simulated**. The real scripts, policy, database and checks, on a stand-in machine at simulated time; the costs are Cloudflare's list prices for that time. Written by `scripts/computer.ts` on 2026-12-24.

Without a stop: one start, $0.000040, workbook `514f7b88e2c447d4`.

| Check | Result | Detail |
| --- | --- | --- |
| the machine stops while the files go in | pass | 1 workbook, the same file; machine starts: 2; $0.000040 |
| the machine stops during the script | pass | 1 workbook, the same file; machine starts: 2; $0.000040 |
| the worker dies after the script, and the next wake goes on | pass | 1 workbook, the same file; machine starts: 1; $0.001854 |

What was recorded when it stopped during the script:

| At | Step | Detail |
| --- | --- | --- |
| 04:00:00 UTC | started | {"internet":false} |
| 04:00:00 UTC | inputs | {"files":[{"name":"bank.csv","source":"sb-close-bank-2027-02","version":"18eef41befb4b433"},{"name":"books.csv","source":"sb-close-books-2027-02","version":"e0160b2637563c9a"},{"name":"settlements.csv","source":"sb-close |
| 04:00:00 UTC | stopped | {"usd":0,"why":"lost","seconds":0} |
| 04:00:00 UTC | computer-lost | {} |
| 04:00:00 UTC | started | {"internet":false} |
| 04:00:00 UTC | restored | {"files":8} |
| 04:00:00 UTC | inputs | {"files":[{"name":"bank.csv","source":"sb-close-bank-2027-02","version":"18eef41befb4b433"},{"name":"books.csv","source":"sb-close-books-2027-02","version":"e0160b2637563c9a"},{"name":"settlements.csv","source":"sb-close |
| 04:00:20 UTC | job | {"ms":20000,"job":"reconcile-bank"} |
| 04:00:20 UTC | saved | {"file":"out/workbook.xlsx","sha256":"514f7b88e2c447d441a10973999a45e5ad23bd518da9db34289a2384e9112416"} |
| 04:00:20 UTC | checked | {"open":3,"matched":10,"bankClose":210000,"bookClose":213350} |
| 04:00:20 UTC | stopped | {"usd":0.00004,"why":"done","seconds":20} |
| 04:00:20 UTC | delivered | {} |
