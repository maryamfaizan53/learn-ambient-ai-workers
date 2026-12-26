# Run: February's workbook, with the machine stopped halfway (step 14)

Evidence: **simulated**. The real scripts, policy, database and checks, on a stand-in machine on this computer, at simulated time. Written by Claude on 26 December 2026 from the three `computer` reports in `evals/reports/`. The picture is `trace.png`.

| | |
| --- | --- |
| Trigger | The close of February 2027 |
| Tenant | `sunrise-bakery` |
| Duty | `prepare-close-workbook` |
| Provider and model | none: the script does the work |
| Script | `reconcile-bank`, approved before the run; the machine has no internet |
| Files put in | 7, each with its source, version and SHA-256 |
| Result | bank Rs 210,000, books Rs 213,350, 10 payments matched, 3 lines explain the difference, 0 left over |
| Cost | $0.000040 for 20 simulated seconds at Cloudflare's list price |

| The stop | Workbooks | Machine starts | Cost |
| --- | --- | --- | --- |
| while the files go in | 1, the same file | 2 | $0.000040 |
| during the script | 1, the same file | 2 | $0.000040 |
| the worker dies after the script | 1, the same file | 1 | $0.001854 |

**Not measured:** Cloudflare's own isolation, start time and bill. Containers need the paid plan, and I use free plans only (my decision, 26 December 2026).
