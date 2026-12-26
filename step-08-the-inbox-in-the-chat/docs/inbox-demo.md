# The two screenshots: `claude.png` and `chatgpt.png`

Drafted by Claude on 26 December 2026. I ran steps 1 to 4 the same day, on free plans. The first check failed on the item's page: a Worker can't fetch another Worker of the same account unless `global_fetch_strictly_public` is set, and the config lacked it. With the flag, all six checks passed. The seed is also tested on a local database (`test/scripts/seed-inbox-demo.test.ts`).

A separate Worker, `ambient-step-08-inbox-demo` (`wrangler.demo.jsonc`), shows the inbox at one synthetic moment: Wednesday 3 March 2027, 08:35, after the oven repair. The bakery is made up. The Worker has no crons, no queue and no model key, so nothing wakes, pays or sends. The deployed `ledger-desk` Workers and their database aren't touched.

The founder runs every command, in the `step-08-the-inbox-in-the-chat` folder. Secrets go only into the founder's own terminal and local settings file, never into a chat.

1. **Database.** `inbox_demo`, on the Neon branch `ambient-step-04` (made on 26 December 2026, empty). Copy its connection string into this folder's local settings file, as `DATABASE_URL`.
2. `npm run demo:database`. It runs the migrations, then asks for an email and a new password for the demo account. It refuses any other database, and one that already has anyone in it. Good: `Ready. Waiting in the inbox: metro-flour-terms`.
3. **Deploy** the Worker with `wrangler.demo.jsonc`. The address must be the one in `BETTER_AUTH_URL` in that file.
4. `npm run demo:secrets`, then `npm run demo:check`. The first gives the Worker its secrets and shows none of them: the database, step 1's sources token from step 1's settings file, and random values for the rest. The second signs in as the demo account. Good: six `PASS` lines.
5. **Claude:** add a custom connector with the Worker's address and `/mcp`. Sign in with the demo account and press Allow. In a new chat: "Use Ledger Desk: what needs me?", then open the Metro Flour item. Screenshot: `claude.png`.
6. **ChatGPT:** the same address as a custom app, if the plan allows it. The same question. Screenshot: `chatgpt.png`.
7. **Afterwards:** delete the demo Worker, and drop the database `inbox_demo`.

Both screenshots were taken on 26 December 2026, on free plans: the inbox and the Metro Flour item open as a screen in Claude and in ChatGPT, with the same figures. They show no email address of a real person and no password.

**Seen in them, not repaired:** the owner's item lists her private calendar entry. In this made-up data its summary is only a label, and the entry's details aren't shown. In a real calendar the summary is the entry's own title, and it would reach the AI app she asks from. Before a real owner uses this in an AI app, that line should say only that she is busy.
