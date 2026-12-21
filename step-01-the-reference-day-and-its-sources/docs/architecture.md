# Architecture: Ledger Desk (founder's sketch, built one question at a time)

> Started 12 December 2026. The founder answers each box first; Claude completes the sketch only after it is done (step 17, instruction 3).

## Layer 1: Channels (how the shopkeeper reaches us)

- **WhatsApp** and **Claude**, both. Founder, verbatim: "whatsapp or claude dono option rakhne chahye".
  - During the pilot (from 14 Dec), WhatsApp means the founder's own WhatsApp, run by hand. The WhatsApp bot comes in step 20.
  - Claude means the MCP connector (step 21). Because it uses only standard MCP, it should also work in ChatGPT, but ChatGPT was not chosen as a target. *(Claude's note.)*

## Faces

- **WhatsApp is the main face**: the daily work happens here (udhaar entries, "kis ka kitna baaki hai").
- **Claude is the backup face**, for when it's needed.
- Founder, verbatim: "wese to kaam whatsapp pe ho lakin jb zrurt pare to claude bhi use kar skte hain".
- Both faces call the same core: one set of tools and rules, two doors.

## Trust: who can do what (role contract)

- **(a) Only the owner** both makes udhaar entries and sees balances. Founder's choice: "a" (12 Dec 2026).
- Options she didn't choose: (b) staff enter but only the owner sees balances; (c) staff do both.
- This is checked in code on every call, in both faces. The shop always comes from the sign-in (for WhatsApp, the linked number), never from the message.

## Data accounts

- Udhaar records live in **Ledger Desk's own Neon database** (the project from step 16). WhatsApp and Claude are only doors; no record lives in a chat. Each shop's records are kept apart by forced row-level security. This is an academy default the founder kept: "yes" (12 Dec 2026).

---

# Completed by Claude from the founder's sketch (12 Dec 2026, for her review)

> Claude did not redraw the boxes above; it only filled in the layers around them. Anything marked **Question** is hers to decide.

## The four layers

| Layer | Part | Slice or later | Step |
|---|---|---|---|
| Channels | WhatsApp (main): manual during the pilot, then the bot | slice (manual now, bot in 20) | 20 |
| Channels | Claude connector (backup); ChatGPT should also work through standard MCP, but isn't a target | slice (connector), later (directories) | 21, 40 |
| 1. Faces | Face 1: Pi Durable worker, one Durable Object per conversation | slice | 18 |
| 1. Faces | Face 2: MCP server at `/mcp` with the same tools | slice | 21 |
| 2. Core | Tools, defined once: `record_udhaar` (write, through the DSoR door), `udhaar_balances` (read: who owes how much, with the entries behind each number) | slice | 18, 21 |
| 2. Core | KSoR: the partner's approved udhaar rules (for example part payments, a customer settling in goods, writing off). Drafts never reach the worker | slice (the first rules), more later | 8, 18 |
| 2. Core | SSoR: one case file per shop per month, holding each entry's origin (reported by the owner, confirmed by the owner's yes) | later | 19 |
| 2. Core | DSoR door: `native-neon` and `fake` adapters; an external system (QuickBooks or Xero) is not planned for these shops | slice | 18 |
| 3. Trust | Owner only (role contract "a"); shop taken from the sign-in, or for WhatsApp from the number linked by a one-time code | slice | 20 |
| 3. Trust | Row-level security; cross-tenant tests | slice (basic), full suite later | 20, 30 |
| 4. Data | Neon (records, approvals, audit); Cloudflare Workers and Durable Objects; Groq free tier for now through the model setting (AI Gateway later) | slice | 16, 18, 29 |

## In the book's six layers

| Book layer | In Ledger Desk |
|---|---|
| Channels (connect) | WhatsApp (main), Claude (backup) |
| Runtime (executes) | Pi Durable worker and MCP server, one codebase, one Worker |
| Memory (remembers) | Not in the slice. Later: the owner's usual customers' names, to help spelling (it never decides) |
| KSoR (knows) | The partner's approved udhaar rules in `venture/ksor/` |
| SSoR (tracks) | Later: a case file per shop per month |
| DSoR (acts) | The only way to write an udhaar entry: checks the shop and the owner, records the decision first, and never posts twice |

## External books: what we mirror, what we read live (step 45)

When a shop switches its books to QuickBooks Online (`src/dsor/quickbooks.ts`, chosen per company in `vendor_connections`), **QuickBooks is the truth**. The adapter reads it live before every write (an entry with our document number already there is a duplicate, never a second posting), because the shop's accountant may change records there directly. Ledger Desk keeps in Neon only what it needs to work and prove itself: the audit log and door decisions of every action, the outbox events, the experience and lessons (step 43), the sealed connection, and golden-set fixtures. It does **not** keep a copy of the QuickBooks ledger to answer from. Not built yet: a mirror for search by meaning (step 32) refreshed from Intuit's change notifications plus a nightly check, with a "last synced" time and anything older than a day marked stale. Isolation here rests on the connection, not row-level security: the realm comes only from the verified company's own sealed row, customer ids carry their realm, and a post into another realm is refused before any call (contract test "cross-tenant").

## Flags from Claude

1. **Question: does each udhaar entry need the owner's yes?** The company rail says nothing is posted without the owner's yes. Step 13 chose (b), "a daily summary for the owner's yes". So by default an entry is held as pending until the owner says yes to the evening summary. Is that right?
   - **Founder's answer: (b)** (12 Dec 2026). Right after each udhaar entry, the worker asks the owner "sahi hai?", and the entry is posted only on her yes. This replaces the step 13 daily-summary yes for udhaar entries. **Knock-on effect:** the step 13 cost model assumed entries get 0 replies. With about 10 to 25 udhaar entries a day, each now gets a reply, so the cost model must be rerun before the price is set.
2. The udhaar rules are the partner's know-how, not yet signed. They are drafts until he approves them (and an accountant for anything regulated).
3. Customers' names in udhaar entries are personal data. They stay in Neon, never in the repo or in logs.
