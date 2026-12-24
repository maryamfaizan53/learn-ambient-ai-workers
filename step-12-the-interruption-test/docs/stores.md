# Every store, its tenant key and how it is deleted (step 30)

> The co-founder's draft, 14 Dec 2026, from the code. "Script" means `npm run delete-company` (`src/deletion/delete-company.ts`), which is tested in `test/cross-tenant/deletion.test.ts`. ⚠️ marks a store with no tenant key, or one the script can't reach.

| Store | What it holds | Tenant key | How it is deleted |
| --- | --- | --- | --- |
| `customers`, `udhaar_movements` | customer first names, amounts, dates | `company_id`, forced RLS | script deletes |
| `udhaar_proposals`, `door_replies` | waiting entries (name, amount), the reply sent | `company_id`, forced RLS | script deletes |
| `door_decisions` | who did what and when (operation, outcome); no names or amounts | `company_id`, forced RLS | **kept** (draft default, proof of approvals), pending her retention decision |
| `matters`, `case_records` (SSoR) | month-close episodes, claims and decisions (they can quote amounts) | `company_id`, forced RLS | script **erases the content** and appends an erasure record; history is not rewritten otherwise |
| `outbox`, `processed_events` | posting events (amounts), handled event ids | `company_id`, forced RLS | script deletes |
| `owner_messages` | month-end summaries (names, amounts) | `company_id`, forced RLS | script deletes |
| `usage_events` | per-job tokens and cost | `company_id`, forced RLS | script deletes |
| `feedback_items` | feedback with no personal details | `company_id`, forced RLS | script deletes |
| `whatsapp_links`, `whatsapp_link_codes` | the owner's WhatsApp number, hashed codes | `company_id`, forced RLS | script deletes (numbers unlinked) |
| ⚠️ `whatsapp_rate` | message counts per number per day | **none** (`wa_id`, counted before the company is known); forced RLS, no policy | script deletes the rows of the company's linked numbers |
| ⚠️ Better Auth `user`, `session`, `account`, `verification` | email, name, password hash, sessions | **none** (auth tables, read by Better Auth as the owner role) | script deletes people who belong to no other company. `verification` rows expire by themselves |
| Better Auth `organization`, `member`, `invitation` | the company, who is in it, invitations (emails) | `organizationId` | script deletes |
| `deletion_lineage` | what each deletion did | `company_id`, forced RLS, no policy for the app | kept as proof; it holds no personal data |
| ⚠️ Durable Object `Conversation` (one per member) | the member's conversation with the worker (message text) | the object's name, `company:<c>:member:<u>` | **not deletable from the script.** It needs a Worker call that runs `storage.deleteAll()` (not built yet) |
| Durable Object `WorkerCoordinator` | the day's token budget, locks, the stop switch | none needed: no customer content | nothing to delete |
| ⚠️ Workflows (close, reminder) | step results, which can include the summary text | instance id holds the company id | Cloudflare keeps the history for its retention period. Can't be deleted early from here |
| ⚠️ Worker logs | company id, correlation id, kind; never message text | the company id in each line | expire on Cloudflare's schedule |
| ⚠️ Groq (model provider) | each message the worker reads | none on our side | governed by Groq's data terms. Nothing to call |
| ⚠️ WhatsApp (Meta) | the chat on both phones and Meta's copies | none on our side | Meta's terms. The owner can delete the chat on the phone |
| R2 receipt files | **not built** (Ledger Desk's slice 2 has no receipts yet) | will be `org:<orgId>/` | to add when receipts are built |
| AI Gateway | **not used yet** (calls go straight to Groq) | | to add in step 29 |
| Caches | none in the code | | |
