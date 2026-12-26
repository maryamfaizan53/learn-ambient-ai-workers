# The two screenshots: `claude.png` and `chatgpt.png`

Drafted by Claude on 26 December 2026. **Nothing here has been run on Cloudflare or Neon yet.** The seed was tested on a local database (`test/scripts/seed-inbox-demo.test.ts`).

A separate Worker, `ambient-step-08-inbox-demo` (`wrangler.demo.jsonc`), shows the inbox at one synthetic moment: Wednesday 3 March 2027, 08:35, after the oven repair. The bakery is made up. The Worker has no crons, no queue and no model key, so nothing wakes, pays or sends. The deployed `ledger-desk` Workers and their database aren't touched.

The founder runs every command, in the `step-08-the-inbox-in-the-chat` folder. Secrets go only into the founder's own terminal and local settings file, never into a chat.

1. **Database.** In the Neon console, on the branch `ambient-step-04`: a new database named `inbox_demo`. Copy its connection string into this folder's local settings file, as `DATABASE_URL`.
2. `npm run migrate`, then `npm run seed:inbox-demo`. It asks for an email and a new password. It refuses a database that already has anyone in it. Good: `Waiting in the inbox: metro-flour-terms`.
3. **Deploy** the Worker with `wrangler.demo.jsonc`. The address must be the one in `BETTER_AUTH_URL` in that file.
4. **Four secrets** on that Worker: `DATABASE_URL`, `BETTER_AUTH_SECRET` and `APPROVAL_LINK_SECRET` (random, 32 bytes each), and `SOURCES_TOKENS_BY_TENANT` (JSON: the company `sunrise-bakery` and the token that step 1's sources Worker knows for it).
5. **Claude:** add a custom connector with the Worker's address and `/mcp`. Sign in with the demo account and press Allow. In a new chat: "Use Ledger Desk: what needs me?", then open the Metro Flour item. Screenshot: `claude.png`.
6. **ChatGPT:** the same address as a custom app, if the plan allows it. The same question. Screenshot: `chatgpt.png`.
7. **Afterwards:** delete the demo Worker, and drop the database `inbox_demo`.

The screenshots show the app's name and the item, and no email address or password.
