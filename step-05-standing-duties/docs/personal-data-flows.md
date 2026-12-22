# Personal data flows (step 31, draft of facts, 15 Dec 2026)

> The co-founder listed every place customer text goes **today**, from reading the code. The "Action" column is the founder's decision (step 31, instruction 4) and is empty until she writes it. Nothing here is masked yet.

| # | Flow | What goes there | Where in the code | Leaves our systems? | Action (her decision) |
| --- | --- | --- | --- | --- | --- |
| 1 | The worker's model call | The owner's message (customer names, amounts), the tool results | `src/worker/index.ts` (`Conversation`, Groq through `pi-ai`) | **Yes**: Groq's API | **Built 15 Dec (her route c):** phones, CNIC-shaped ids, emails and card numbers removed; known customer names swapped for `[C:xxxxxx]` placeholders in the message and in tool results, restored before the door and the owner see them (`src/privacy/privacy.ts`). Fails closed if the customer list can't be read. **Accepted limit:** a new or misspelled name goes through unmasked the first time |
| 2 | Conversation history | Every message and tool call, per member | Durable Object SQLite (Pi Durable) | No | ⏳ |
| 3 | The books (DSoR) | Customer names, amounts, dates | Neon `movements`, `proposals` | No (Neon) | ⏳ |
| 4 | Case file (SSoR) | Episodes and decisions, with message text | Neon `case_records` | No | ⏳ |
| 5 | Feedback | Free text from owners and staff | Neon `feedback` (phones, emails and CNICs refused by `looksPersonal`) | No | ⏳ |
| 6 | Logs | Company id, tool, correlation id, outcome, budget reason; **no message text** | `console.log` in `src/worker/index.ts` and `src/mcp/server.ts` | Cloudflare's logs | ⏳ |
| 7 | WhatsApp sending | Reply text to the owner's number | `fetch` to `graph.facebook.com` (`src/worker/index.ts`), off until the Meta app exists | **Yes**: Meta | ⏳ |
| 8 | Month-end summaries by hand | Balance lines in a `wa.me` link | `src/process/summaries.ts`, `npm run summaries` | Yes, from her own WhatsApp | ⏳ |
| 9 | Eval sets and recordings | Made-up names only (rule: never real data) | `evals/`, `test/` | GitHub | ⏳ check, no real data |
| 10 | Opening-balance import | Customer names and amounts from her private sheet | `POST /api/v1/import/opening-balances` | No | ⏳ |
| 11 | Receipts (parchi photos) | Images that can show names and numbers | Not built yet (R2 later) | | ⏳ |

Not yet in the product: OpenTelemetry traces, AI Gateway logs, search index (step 32), memory (step 43). They join this table when they are built.

**Through Claude or ChatGPT (the MCP connector):** the owner's words go to the host's own model before our server sees them. That flow is the host's, under the customer's agreement with it, and our masking can't reach it. Our tool results back to the host still carry names, because the owner asked for them.
