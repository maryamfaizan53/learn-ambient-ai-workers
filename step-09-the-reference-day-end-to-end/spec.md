# Spec: the first worker (step 16)

> Step 16 practice build for the service-first pilot (Idea gate decision, 12 December 2026). **Made-up records only**; no customer data. Written by the founder one question at a time; Claude records it.

## The one question (founder, 12 December 2026)

"Aaj kitni entries hui?" (How many entries were recorded today?)

- **Read-only:** the worker reads the shop's own entries for today and counts them. It never writes, changes or deletes anything.
- **One tool:** `count_entries_today`. The company comes from the sign-in, never from the question.

## What counts as a wrong answer (failure tests)

The founder chose all five (12 December 2026, "sab"). The answer is wrong if the worker:

1. counts yesterday's entries too;
2. counts another shop's entries (**also an academy rail**: the company always comes from the sign-in);
3. counts a deleted entry;
4. says anything other than "0" when there are no entries;
5. writes or changes anything while counting.

Each becomes a failure test, written first and shown failing before any code.

## What "aaj" (today) means

**(b), the founder, 12 December 2026:** from the shop opening to its closing. An entry after midnight still counts as "aaj" until the shop closes. **Default cut-off: 4 AM Karachi time** (UTC+5). The day before 4 AM belongs to the previous business day. 4 AM comes from the example in the option she picked, so she can change it, and later each shop could set its own closing time.
