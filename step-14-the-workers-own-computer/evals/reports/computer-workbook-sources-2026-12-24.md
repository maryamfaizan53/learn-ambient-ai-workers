# February's workbook: its sources and its task

Evidence: **simulated**. The real scripts, policy, database and checks, on a stand-in machine at simulated time; the costs are Cloudflare's list prices for that time. Written by `scripts/computer.ts` on 2026-12-24.

## The sources sheet

| File | Source | Version | SHA-256 | Rows |
| --- | --- | --- | --- | --- |
| bank.csv | sb-close-bank-2027-02 | 18eef41befb4b433 | 18eef41befb4b4336bf896d7ae02a0f81d7c2ac56248b12e80194f48a060db6b | 13 |
| books.csv | sb-close-books-2027-02 | e0160b2637563c9a | e0160b2637563c9af4931ac90beac5ba0780331e5f4f2c636c6fc64dfff6f810 | 12 |
| settlements.csv | sb-close-settlements-2027-02 | 588fd305406fa9ea | 588fd305406fa9eaeb58aed7592937b6d79299b273013b3dcc8b9fff1047c814 | 4 |
| payroll.csv | sb-close-payroll-2027-02 | a0e98298d3685ad4 | a0e98298d3685ad4bb3ff3b7af45e743f46c942607f8c2ab12c3060d1e3b6ad3 | 1 |
| bills.csv | your-bills | 448be2ed529c6e27 | 448be2ed529c6e27bacbce44d60a28208e6b7abb6a51e542625d05e0ba41151e | 1 |
| statement.csv | portal-f272ae402c5b-57f36adab84a | 0f6a49fed7782c36 | 0f6a49fed7782c36ce97c4d5b2b7e5a74e8fd2bae9af01ba4a379bc920919125 | 1 |
| supplier-1.txt | portal-f272ae402c5b-57f36adab84a | 57f36adab84ae43d | 57f36adab84ae43d1bf35fcfca9a7de796161fe2e2928c993d46202b672e187c | 0 |

## The summary sheet

| Line | Amount | Source |
| --- | --- | --- |
| Company | Sunrise Bakery |  |
| Month | 2027-02 |  |
| Bank: opening balance | 140750 | sb-close-bank-2027-02#2 |
| Bank: money in | 394000 | sb-close-bank-2027-02 |
| Bank: money out | 324750 | sb-close-bank-2027-02 |
| Bank: closing balance | 210000 | sb-close-bank-2027-02#14 |
| In the books, not on the bank statement yet | -12000 | sb-close-books-2027-02 |
| On the bank statement, not in the books | -15350 | sb-close-bank-2027-02 |
| Bank balance after both | 213350 | sb-close-bank-2027-02; sb-close-books-2027-02 |
| Books: closing balance | 213350 | sb-close-books-2027-02 |
| Difference | 0 | sb-close-bank-2027-02; sb-close-books-2027-02 |

## The task record

Task `close-2027-02` (open), revision 1, duty `prepare-close-workbook`. Run `cr-9b82f0f4c775f5dc5ca0a976`: 20 simulated seconds, **$0.000040**.

> The workbook for February 2027's close is ready for Imran to review: https://desk.example.com/close/close-9b82f0f4c775-514f7b88e2c4
>
> The bank ends at Rs 210,000 and the books at Rs 213,350. 10 payments match, and these 3 explain the rest:
>
> - 2027-02-22, Cash withdrawal, Rs 15,000 out: on the bank statement, not in the books [sb-close-bank-2027-02#12]
>
> - 2027-02-26, Bank charges, Rs 350 out: on the bank statement, not in the books [sb-close-bank-2027-02#14]
>
> - 2027-02-27, Shelf repair by cheque, Rs 12,000 out: in the books, not on the bank statement yet [sb-close-books-2027-02#13]
>
> I checked every line and total against its source. My computer cost $0.0000 this month (list price), for this run.
