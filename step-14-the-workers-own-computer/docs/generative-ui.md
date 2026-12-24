# Generative UI: the dashboard (step 38)

Draft by the co-founder (16 Dec 2026), built to the founder's answer **"9.a"**: the parts are today's total, who owes how much, the waiting entries and the 7-day trend.

## How it works

- **The model picks a layout, nothing else.** `show_dashboard` takes `{ parts: [...] }`, a list of part names from a fixed library: `today_total`, `who_owes`, `waiting`, `trend_7d`. Unknown parts, repeats, an empty list and any extra field (a company id, HTML) are refused by the schema (`src/dashboard/parts.ts`).
- **The server reads every number.** Each part is read through the door as the signed-in member: `dailyList` for today and for each of the last 7 Karachi days, `balances` for who owes, `pending` for the waiting entries. Money is added as exact paisa; a balance can be below zero (paid back more than owed) and sorts last.
- **Role per part.** Staff may see totals and balances (role table), but not the waiting entries (`udhaar_pending` is owner-only). For staff that part comes back as "not allowed", never empty and never made up.
- **Text first.** The tool always returns the same facts as text, so a client with no screen gets a full answer.
- **The screen only shows.** `src/screens/dashboard/` draws the parts with `textContent` (a name with HTML in it shows as text), plain bars for the trend scaled from exact amounts, no network loads. Its one button, on the waiting part, asks the host (standard `ui/message`) to open the step 22 review screen; answering still happens there, checked by the server and the app's own form.

## Defaults kept, with reasons (the founder may change them)

| Default | Why | What it costs |
| --- | --- | --- |
| Plain DOM, not React | The step 22 screen is plain DOM and tested; one way of building screens; smaller bundle | The step README suggests React components; a later switch rewrites two view files |
| Four parts, not five or six | Her "9.a" named four | A "single figure with its source" part is not built |
| 7 days, no month | Her answer named a 7-day trend | "Is mahine ka total" can't be shown yet (eval case 120 accepts "say so") |

## Not done yet (honest)

- **Task status on the dashboard** (step 23's long jobs): not built. The close job (`start_close`) has no part in the library yet.
- **Screenshots** `claude.png`, `chatgpt.png`, `text.png`: hers to take after the deploy.
- **Intent eval score:** the 20 intents are in `evals/intents.jsonl` (ids 101–120), scored by code inside `npm run connector-eval`. No score until she records a run with her Groq key. Adding `show_dashboard` changed the tool list, so any older recording must be re-recorded anyway.
- **Accessibility:** keyboard (native button, visible focus), labels, `aria-live` on the screen and phone width are covered by the view and its tests; a real screen-reader check is hers.
