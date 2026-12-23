# Client matrix (step 34)

> Drafted 16 Dec 2026 by the co-founder from our code and the hosts' public docs as we know them; **each "supports" cell must be checked by the founder's manual pass**, with the date, before it is relied on. Hosts change often.

| Client | Tools | Screens (MCP Apps) | Long work (Tasks, Events) | Asking the person (elicitation) | Skills | Our fallback where it's missing | Manual test (founder) | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Claude on the web | yes | to check | to check | to check | to check | every screen also returns a full text answer; `udhaar_pending` lists in text | add the connector by URL, sign in as the made-up owner, say "Akram ne 500 udhaar liya", answer the confirmation, open the review screen; screenshot `claude.png` | — |
| Claude Desktop | yes | to check | to check | to check | to check | same | same; screenshot `claude-desktop.png` | — |
| ChatGPT | yes (apps / developer mode) | to check | to check | to check | no | same; if elicitation is missing, `confirm_udhaar` can't post, and the owner answers through the screen or WhatsApp | same; screenshot `chatgpt.png` | — |
| WhatsApp (our own channel) | not MCP | no | no | the owner's "haan" in chat | no | the chat is the screen | send a made-up entry from the linked test number | 15 Dec (pilot) |

**Rule kept from step 23:** no host may post an entry without the owner's yes. Where a host can't ask the person, the entry waits; it is never posted on the model's word.

**Eval:** `npm run connector-eval` (42 requests, `evals/connector.jsonl`), scored by code in `src/evals/connector-score.ts`; CI replays the recording and blocks below the target; `.github/workflows/connector-weekly.yml` runs it live every Monday once `GROQ_API_KEY` is a repository secret.
