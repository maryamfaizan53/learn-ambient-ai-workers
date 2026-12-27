# Browser evidence

Three screenshots of the worker's own inbox page (`src/inbox/web.ts`), taken on 27 December 2026 in Microsoft Edge 159, headless, started by Claude.

**Local, not staging.** The step asks for staging with my own sign-in, and that wasn't done: step 9 isn't deployed. `scripts/inbox-local.ts` plays the recorded live Groq day up to each moment into a local database and serves the page on this computer. The viewer is fixed as Nadia, the made-up owner, so sign-in isn't tested here. No model was called, and nothing was clicked or sent.

| File | Moment | What the page showed |
| --- | --- | --- |
| `0730.png` | after the 07:30 brief | two running duties and no open item. below them her last brief: the balance of PKR 210,000, the two payments due, their total of 204,000 and the two open close questions, each with its source ID. The model's `**` marks show as plain text |
| `0830.png` | after the 08:30 oven repair | Metro Flour waiting, revision 2. One option, asking for Monday 8 March, with PKR 41,000 left. Paying on Thursday is withdrawn, with its reason and sources. The draft is marked not sent |
| `after-restart.png` | 08:30, after everything held in memory was built again from the same database | the same page, byte for byte, as `0830.png`'s |

**A gap found this way, then closed.** On the first screenshots of the same day the page at 07:30 showed neither the brief's text nor the balance (commit `487e434`). Now the owner sees her last brief there and in the chat; the accountant, the viewer and other companies never do (test `IN17`).

The pages have no script, and Edge logged no console error from them. This restart rebuilds the worker's objects in one process; a real restart of the Durable Objects is tested by `npm run test:restart`.

Again: `node --experimental-strip-types scripts/inbox-local.ts`, then open `http://127.0.0.1:8799/at/0730`, `/at/0830` and `/at/after-restart`.
