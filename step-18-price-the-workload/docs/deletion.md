# Deletion: what it covers and how a shop asks for it (step 30, DRAFT)

> The co-founder's draft, 14 Dec 2026. **Retention: the founder's decision "40a" (14 Dec 2026)**: records with no names or amounts are kept for **1 year** after a shop leaves, then deleted. Later, a qualified accountant or lawyer says what the law requires, and that replaces the 1 year. A lawyer should read this before a customer relies on it.

## How a shop asks

The owner tells the founder, on WhatsApp or in person: "mera record mita dein". The founder confirms it is the owner, then runs `npm run delete-company` (the company id typed twice), then finishes the stores listed as "not deletable here", and tells the owner when it is done.

## What is deleted

Everything in `stores.md` marked "script deletes": customers, entries, waiting entries, replies, events, summaries, usage, feedback, the linked WhatsApp numbers, and the people's sign-in, unless they also belong to another shop.

## What is kept, and why (her "40a": 1 year)

| Record | Kept for | Why |
| --- | --- | --- |
| `door_decisions` | 1 year after the shop leaves | proof that every posting was approved by the owner; no names or amounts |
| `case_records` skeleton (type and times; the content is erased) | 1 year after the shop leaves | the case file is append-only; an erasure record shows when and why |
| `deletion_lineage` | 1 year after the deletion | proof that the deletion happened |

## What deletion can't reach

The conversation Durable Objects (until a delete call is built), Workflow history and logs on Cloudflare's own schedule, Groq's handling under its terms, and the WhatsApp chat and Meta's copies under Meta's terms.

**Not built yet:** the scheduled job that deletes these after 1 year. It belongs to step 33's retention job, and until then the founder runs a reminder for each deletion request.
