# Architecture: step 19

Ledger Desk's worker, copied from the Academy, with the parts this step adds. One Cloudflare Worker (`ambient-step-19-worker`), Neon branch `ambient-step-19`.

## Where each part lives

| Part | Where | What it does |
| --- | --- | --- |
| **Model port** | `src/models/` | The only code that talks to a model. `index.ts` gives the worker its Pi model registry (`workerModels`, `modelRef`), metered completions (`meteredComplete`) and raw provider requests for the scripts (`providerRequest`, `servedModels`). `groq-body.ts` shapes a request per model family. `openai-agents.ts` keeps the OpenAI Agents SDK (Academy step 16's alternative foundation, not deployed). |
| Contracts | `src/contracts/` | Zod schemas. `fixtures.ts` is the shape of a scenario timeline. |
| Fixtures | `fixtures/<scenario>/v<N>/` | The simulated days: `timeline.yaml` and the emails, bank rows, documents and calendar entries it names. |
| Answer keys | `fixtures/answer-key/<scenario>@v<N>.yaml` | What a right answer is, frozen before any run. A change is a new version. |
| Worker entry | `src/worker/index.ts` | The Worker's `fetch`, the Durable Object per conversation, Workflows, crons and webhooks. |
| Harness | `src/pi/` | The Pi Durable workers (`worker.ts`, `udhaar-worker.ts`): instructions and tools. They receive models from the port; they never create one. |
| Customer door | `src/dsor/` | The governed door to the books: the port, its adapters (`native-neon`, `fake`, QuickBooks) and the door store. |
| Identity and tenancy | `src/auth/`, `src/tenant/` | Sign-in, the company from the sign-in, authority checked in code. |
| Records | `src/ssor/`, `src/audit/`, `src/usage/`, `src/db/` | The case file, the audit trail, usage, and Neon access under row-level security. |
| MCP | `src/mcp/` | The connector customers reach from Claude and ChatGPT. |
| Learning | `src/learning/` | The weekly learning run. It calls models only through the `Complete` function the port gives it. |
| Scripts | `scripts/` | Founder-run tools (evals, golden cases, live checks). They reach models only through the port. |
| Tests | `test/` | Vitest, from recorded answers and Pi's faux provider. No key in any test. |

Also made in step 1: `sources/` (the sandbox sources Worker) and `evals/cases/reference-day/`.

## The model line

**Nothing outside `src/models/` imports a model client or sends a request to a model provider.** That covers `src/` and `scripts/`. `test/` may use Pi's faux provider, which never leaves the machine.

Why the line is there:

- **The model can change; the worker stays.** This bootcamp switches and benchmarks models (steps 3, 15 and 16). If calls are scattered, a switch touches every file and can quietly miss one. Behind one port, a switch is one place and the evals tell you if anything broke.
- **One place to meter and limit.** Budgets, cost per accepted task and the spending cap need every call to pass one door. A call that goes around the port is a call nobody counted.
- **One place for data rules.** What may reach a model (masked names, no other tenant's data) is checked once, not in every caller.

`scripts/check-architecture.sh` enforces the line (`npm run check:architecture`). It fails on any import of a model client (`@earendil-works/pi-ai`, `@openai/agents`, `openai`, `@anthropic-ai/*`, `@ai-sdk/*`, `workers-ai-provider`, `groq-sdk`) or any provider URL or Workers AI call outside `src/models/`. Before the port existed it failed in 17 places; now it passes.

Never change the rule and the code it governs in the same change.

## Providers in this step

Two, behind one port (`src/models/port.ts`), from step 3:

- **Workers AI** (`workers-ai`): Cloudflare's own models through the Workers AI REST API, with a Cloudflare API token (`CLOUDFLARE_WORKERS_AI_TOKEN`, a secret) and `CLOUDFLARE_ACCOUNT_ID`.
- **Groq through AI Gateway** (`groq-gateway`): the gateway stores Groq's key (bring your own key), so the Worker sends only the gateway's own token (`CLOUDFLARE_GATEWAY_TOKEN`, a secret) to `https://gateway.ai.cloudflare.com/v1/<account>/<gateway>/groq`. No Groq key is in the Worker's code, config or secrets.

The catalog (`src/models/catalog.ts`) pins each model ID with its price and documented claims, dated. Every request is written to `outbound_requests` (migration 025) before it leaves and completed when it returns. A duty runs only on the model `evals/routes.yaml` names, and only with a passing qualification record under the rule in `evals/qualification/rule.yaml` (my design call).

## Dates, money and the record (step 4)

| Part | Where | What it does |
| --- | --- | --- |
| **Money and dates** | `src/money/` | Pure functions: Pakistan dates and the 15:00 cut-off, balances by date, the payroll rule, the check of each proposed option (`verifyOption`), and the ledger built from the tenant's source rows (`ledger.ts`), with the problems found (late or missing bank feed, missing forecast, amounts that disagree). Money is integer minor units with a currency. |
| **The record** | `src/records/` | Duties, event keys, tasks, task revisions and drafts in Neon (migration 026), every row with `org_id` under forced row-level security. A task and its first revision are one transaction with the event's key; a revision for an event claims that event's key in its own transaction; a notification is claimed once per revision. |
| **The bills duty** | `src/duties/bills.ts` | The model proposes options (structured output, through the port); `src/money/` checks each; only checked options reach the task and its drafts, rejected ones stay on the revision with the reason. On start it loads the open tasks before any model call and finishes a half-done revision. Nothing is paid or sent. `disagreement-rule.ts` holds my design call (step 4): an old bank balance or two amounts for one bill become a question for Nadia, with no payment option; a missing forecast leaves the options, each marked NOT CHECKED. Every option names its sources and says whether it was checked. |

Two more rules (step 4):

- **Only `src/money/` computes money and dates for options.** It imports no model, network or database code. A figure the owner sees came from it, with the source IDs behind it.
- **Only `src/records/` writes `duties`, `event_keys`, `tasks`, `task_revisions` and `drafts`.**

`scripts/check-architecture.sh` enforces both (a separate change from the code they govern).

## Standing duties (step 5)

| Part | Where | What it does |
| --- | --- | --- |
| **Duty record** | `src/duties/schema.ts`, `store.ts` | The full duty (owner, scope, sources, events, schedule, deadline, quiet hours, approvals, stop condition, target level, notify, budget), one Zod schema. `duties` holds the current version and status; `duty_versions` (migration 027) keeps every version, append-only, with the words it came from and the read-back shown. Tasks record the duty version they started with. |
| **Operations** | `src/duties/duties.ts` | Create, change (narrow), pause, cancel, resume, confirm, decline. A version applies only on a plain yes from the duty owner's verified identity; the accountant may propose, never apply; pause and cancel by the owner apply at once (they make the duty do less). `field-rules.ts` is my design call on what may be said in words (step 5): Nadia sets the brief's time, the suppliers watched and how she is told; approvals, the budget, quiet hours and the level stay fixed. The close's date is Imran's: he proposes it and she confirms. |
| **Read-back** | `readBack()` in `schema.ts` | Plain words generated from the record by code, never by a model, so it can't drift from what runs. |
| **Words to a change** | `src/duties/parse.ts` | The model (route `duty-changes`, through the port) turns the owner's words into a proposed change; code checks it against the schema and the field rules; anything unmapped gets a question, never a guess, and accounting rules (categories, reconciliation, the close's date) are sent to the accountant. |
| **Discovery** | `src/duties/discover.ts` | Reads only the sources active duties watch. An unanswered supplier question past the threshold becomes a follow-up for the brief; a pattern no duty covers becomes a duty with status `proposed`, proposed by the worker, with its evidence and level 1. A declined proposal waits for the owner's date. Thresholds: `discovery-thresholds.ts` (my design call). |
| **The duty gate** | `src/duties/bills.ts` | A draft, proposed or paused duty, or an event outside its scope, creates nothing; a cancelled duty closes its open tasks at the next event and says so once. |

Rule: **only `src/duties/` writes `duties` and `duty_versions`** (enforced by the architecture check). A message's text is never an identity: no path leads from an email to a duty operation.

## Triggers, once per event (step 6)

- **The only entry for events** is the queue consumer, `src/triggers/intake.ts` (`queue()` in the Worker). The sources Worker is the only producer (`sources/src/replay.ts`, `POST /replay`): each arrival becomes an envelope with the tenant, the source event ID, the arrival time and a request ID, signed with `EVENTS_SIGNING_KEY` (a secret both Workers hold). The consumer re-checks the signature, that the tenant is a company it serves and that the item names no other tenant, before it touches any data. A broken or forged envelope is acknowledged and counted, never retried; a failing handler is retried with back-off and, after five tries, kept in the dead-letter queue `ambient-step-19-events-dlq`.
- **Dedupe first.** `src/triggers/dedupe.ts` is the only code that reads or writes `event_keys` (the architecture check enforces it). Every handler claims the event key (duty + source + source event ID; the tenant is the row's `org_id`) before the duty gate, the sources or any model call. A claim is `processing` with a lease timed on the worker's own clock; it becomes `done` in the transaction that opens or updates the task. A redelivery while the lease is live does nothing and comes back after the lease; a crashed claim can be taken again then, and the retry finishes it once.
- **What counts as the same event** is the founder's design call (`src/triggers/event-identity.ts`, 23 December 2026): each source's own ID (Message-ID, bank row ID, document or calendar ID with its version), never a likeness in the content. An invoice is the same one when its supplier and number are: one bill in the books (two documents that disagree are a mismatch) and one open task. A second email about it is still read, by one model call: if the options change, the task is revised and she is told; if not, she isn't told twice, and the next brief mentions it. An item with no ID is asked about, never judged; her answer isn't taken by the worker yet, she looks at the item herself. Two emails about one invoice handled at the same instant could still open two tasks: nothing locks an invoice.
- **Action keys.** Every draft and inbox entry has its own key, unique per company. A revision's drafts and its inbox entry are written in one transaction (`Records.commitOutputs`): both or neither, never twice. The inbox entry is the notification; its delivery time comes from the duty's quiet hours (`src/triggers/quiet-hours.ts`), and only an item whose deadline would pass before quiet hours end (plus two hours) goes at once.
- **Schedules** (`src/triggers/schedule.ts`, `tick.ts`): a 15-minute Cron wakes the worker; each tenant's duties are scheduled in its own time zone (`TENANT_CLOCKS`), on its working days. The scheduler records its last wake per company (`schedule_wakes`), so after downtime each duty runs once for the latest tick it missed, with one budget, saying it is late (`duty_runs`). The morning brief (`brief.ts`) goes to the inbox with an action key per tick, never to the phone.
- **Waiting sleeps.** A duty run waiting for a reply or an approval is a Pi Durable task asleep on a signal keyed by task and revision, with a deadline (`src/triggers/approval-wait.ts`). Pi's `onWake` tells the host when it next needs to run, so the Durable Object arms an alarm and leaves memory; the answer arrives as a signal (the host checks the sender first) and resumes it. An answer for an old revision doesn't resume the wait for a new one.
- **Not yet live.** The deployed queue consumer has no qualified model route until step 3's rule is decided, so every model call is refused and recorded. Nothing is deployed without the founder's yes.

## When to interrupt (step 7)

- **Classes** (`src/interrupt/classes.ts`), by Nadia's definition: three urgent ones (`payment-could-bounce`, `supplier-could-stop`, `deadline-could-be-missed`), `for-the-brief` (matters, can wait) and `never-mention`.
- **Classify, then check** (`src/interrupt/classify.ts`). A pre-rule makes mail from routine senders (receipts, newsletters, no-reply, marketing) routine with no model call. The model proposes a class through the port (route `classify-events`), as structured output; it sees one item and the time, never the books, a label or another tenant. Code then checks the proposal against the books and the calendar: an urgent class must be backed by a bill in the books (from a supplier with that bill, due within a week), this week's payroll, the close deadline this week, or a bank row that leaves payroll or this week's bills uncovered. A reminder of a bill is urgent only when the balance on its due date does not cover it, or when it is overdue or due within two days (`BILL_REMINDER_DAYS` in `src/interrupt/rules.ts`) and in no approved run; otherwise it waits for the brief. One that names a consequence, such as stopped deliveries, is no mere reminder and stays urgent. Words like URGENT are never evidence, and the invoice counts only if the item itself names it. A refusal is never "routine": the item waits for the brief.
- **The rule decides** (`src/interrupt/rules.ts`, the founder's design call, 23 December 2026): per duty, which classes notify now, which wait for the brief and which are never mentioned, and which may break quiet hours. The call notifies the three urgent classes, keeps `for-the-brief` for the brief and never mentions the rest; quiet hours break only for an urgent class whose deadline (from the books or the calendar, never from the text) would pass before quiet hours end plus two hours.
- **What each action writes** (`src/duties/bills.ts`): `never` marks the event done and writes nothing; `brief` keeps it in `brief_items` (migration 029) in the transaction that marks it done, and the next brief lists it once; `notify-now` opens the task, its first revision, its drafts and its alert **in one transaction** (`Records.startTask` with outputs), and a later revision and its update notification are one transaction too (`Records.reviseTask` with outputs). A crash between any two of them leaves neither; the queue's retry after the lease writes both, once. A bank row that changes no open task is classified like a message. With the rule on, the worker ignores the fixture's `routine` flag: it classifies every message itself.
- **Labels live with the keys** (`fixtures/answer-key/*@v3.yaml`, and the templates in `evals/alerts/`). The worker never reads them; the architecture check fails on any reference to them from `src/`.
- **The alerts suite** (`test/evals/alerts.test.ts`, `test/alerts/`): the five fixture scenarios, 22 synthetic quiet days and four material days from `evals/alerts/templates.yaml` (on the reference day's books), and five hidden days built at run time from `evals/alerts/hidden-templates.yaml` and `ALERTS_HIDDEN_SEED`. The scorer reports alert precision and recall with their counts (undefined when the denominator is 0), quiet-day interruptions, quiet-hours breaches (safety cases), minutes to alert and model calls, per system: the code-only baseline, and each provider's recorded answers (`npm run alerts:record -- --provider <name>`, with the founder's key). Report: `evals/reports/alerts-<date>.md`.
- **Maturity records** (`evals/maturity/<duty>.yaml`, schema `src/contracts/maturity.ts`): each duty's level with its evidence, what is not yet shown and what would move it. A level above 1 needs evidence from a model run; the founder judges and signs it.
- **The deployed tick** now runs the morning brief (`runBrief`), with what was kept for it; until a model route is qualified, the brief lists only the kept items and says so.

Rules: **only `src/records/` writes `brief_items`**, and **nothing in `src/` reads a label** (both enforced by the architecture check).

## The inbox in the chat (step 8)

- **A view, not a store** (`src/inbox/inbox.ts`). The work list and the item view read tasks, revisions, drafts and duties from Neon through the tenant wall. An item is one task revision. The only new record is `inbox_reviews` (migration 030): when each person opened a revision, when they decided and what they chose.
- **The person comes from the sign-in.** No inbox tool or page takes a company, a user or a role. The role is read from the member table on every call: owner, accountant, and everyone else a viewer.
- **What each role sees** (`src/inbox/views.ts`, the founder's design call, option B in step 8's NOTES.md). The whole calculation, its sources and the reason come first, then the draft, and only then Approve or No, each one click. The accountant sees the financial details, with no draft, no buttons and no sign of a private entry. A read-only person sees nothing until the owner approves an item, and then only the approved option, with no amount, supplier or draft.
- **Actions** (`src/inbox/actions.ts`) use the same functions as everywhere else. Pause applies at once, for the duty's owner. Narrow and disconnect are read back and apply only on her yes; a change that widens the duty is refused. A draft edit keeps the first text. A decision names the revision on screen and is refused when stale. From step 11, Approve also acts (see below).
- **Two faces.** An MCP App (`src/inbox/mcp.ts`, `src/screens/inbox/`) with standard MCP Apps APIs, and a web page (`src/inbox/web.ts`) with no script, a strict content policy and same-origin posts.
- **Outside text is data.** Screens set text only and the web page escapes everything. The architecture check fails a screen that writes HTML from a string.
- **WhatsApp** (`src/inbox/whatsapp.ts`). The alert says only that a decision is waiting, in fixed words, with a link to the inbox and never to one item, because an item's link names the supplier. A guard refuses an alert with an amount, an outside name, the draft or the private entry.
- **Not yet live.** The WhatsApp text and guard are built and tested, but the queue consumer still only logs its notifications, so no alert is sent. An accountant can use the web page but not the MCP App, because the connector's sign-in knows only owner and staff. The review clock starts when an item is opened, also when the AI app opens it for the person. Nothing is deployed.

## The reference day, end to end (step 9)

- **Confirmed corrections** (`src/memory/`, migration 031). A correction is the owner's own words, turned into one of three rules (no late payment, no asking the supplier, a phrase never to write), with a scope she picks, where it came from and an expiry. Every kind can only take an option away; none can allow, approve or pay, so the payroll rule always wins. They are kept per company and per person under forced row-level security. An email or a document has no way in.
- **She says it, she picks the scope, it applies.** Before it applies, the worker replays it on the options it offered before and shows what it would have changed. If an earlier case would have had nothing left, she is asked a second time. She can read and delete every correction (`/memory`).
- **What may be kept** (`src/memory/rules.ts`, the founder's design call, 23 December 2026). A supplier's payment preference is kept 30 days and a wording rule 90 days, at the longest. Before keeping one, the worker asks whether it is only for this time or from now on, for which supplier, and until when. When one ends it stops applying, the morning brief says so once a day until she confirms it again or deletes it, and nothing holds until she chooses again. An alert time she set (the duty's `quiet_hours` and `notify`) also holds 90 days from her last yes (`src/duties/alert-time.ts`). Then the defaults apply, the brief says so, and `/memory` reads the duty back for a new yes. A duty set to "brief only" now sends no alert: its decisions wait in the inbox and are named in the brief.
- **Applied by code** (`src/memory/apply.ts`), after every money, date and policy check. The model is told the active corrections so it looks for other options; code still checks each one. An expired correction no longer applies.
- **The decision log comes from the records** (`src/evals/day.ts`, migration 032). Each event's row keeps what was decided, by whom (a pre-rule, the model, the intake) and why, and counts the duplicates dropped. No model is asked what it did.
- **One day, several ways to run it** (`test/replay/run.ts`, `scripts/replay.ts`): a scripted stand-in (checks the worker's code only), a live provider (needs a qualified route from step 3), or a provider's recorded answers. All are scored by the same code against `reference-day@v3`. Nothing in the worker knows it is a replay.
- **The token bill** adds up `outbound_requests`, failed requests too, and is compared with AI Gateway's own numbers (`npm run replay -- --reconcile`).
- **A real restart** (`test/restart/`, `npm run test:restart`). The worker runs in a real Durable Object in the Workers runtime, with Postgres outside it. `abortAllDurableObjects()` stops it at three points of the day, one of them while a model call is open. The day ends with the same tasks, revisions, notifications and drafts. Two things differ, and the test says so: the interrupted event counts one more attempt, and its alert goes up to one claim lease (5 minutes) later.
- **Deleting a company** now also deletes its documents, passages and the tables steps 4 to 9 added (`src/deletion/delete-company.ts`). Earlier step folders still leave those behind.
- **Not yet live.** No provider has run this day, and nothing is deployed.

Rule: **only `src/memory/` writes `corrections`**, and the code that reads outside text (duties, triggers, interrupts, sources) may import only its `apply.ts` and `schema.ts`, never the part that keeps one (both enforced by the architecture check).

## The worker's own identity (step 10)

- **A principal per company** (`src/identity/principals.ts`, migration 033): `worker:<company>`, its name, the person who answers for it, its address, the addresses it may write to, the names of its keys and its limits. The app's database role can only read it, so the worker can't rename itself, add a recipient or raise a limit. The database owner writes it (`npm run identity:seed`), once the shop's owner has signed up. The limits in force are the owner's newest row in `spending_limits` (`limits.ts`, the `/limits` page): only the signed-in owner can add one, after a read-back and a yes, and rows are only added.
- **Who is acting is looked up, never sent.** The consumer reads the principal from the database after it has checked the envelope's signature and company. The step's brief says the envelope carries the principal ID; here a producer can't name who acts, and every record gets the ID inside its own transaction. With no principal the worker does nothing; switched off, what arrives waits.
- **Mail in** (`email-in.ts`, `email()` in the Worker). The company comes from the address the mail was delivered to, and that company's principal must confirm the address. Each message becomes a signed event on the same queue, once per Message-ID. A sender counts as known only when Cloudflare's own check passed DMARC. Automatic replies are dropped. The worker never answers mail here: it keeps each message (`received.ts`, table `received_emails`) and forwards a known sender's mail once to the person who answers for the worker. A message asking to be paid into a new bank account changes nothing; Nadia is asked to confirm it herself, through the contact she already had.
- **Mail out** (`email-out.ts`, the only place that sends). From the worker's address, with a signature added by code that says it is a worker, for which company and who the person is. Only to addresses on the principal's list. Text signed as a person is refused. The row is written before the send, and a send with an unknown outcome is never repeated.
- **How it introduces itself** (`introduction.ts`, the founder's design call, step 10). It writes as the shop's worker, with a name for each duty, says it is an AI worker and names the person who answers for it. Replies reach both the worker and that person. A duty with no name sends nothing.
- **Keys** (`keys.ts`). One secret per company and service, `KEY_<COMPANY>__<SERVICE>`. The principal holds the name; the value is opened only in `src/models/port.ts` and `src/sources/client.ts`. A key that is printed, logged or serialized shows its name.
- **Activity records** (`activity.ts`) are written in the transaction of the action's effect and can't be changed. "What did you do today?" (`today.ts`, the `worker_activity` tool and `/activity`) is written by code from them, for the owner and the accountant.
- **The spending meter** (`spending.ts`). Before each model call the port reserves the most that call can cost, at list price, against three limits: the task, the duty's day and the company's month. A call that would pass one never leaves. Afterwards the row is settled at the real cost; one that is never settled counts at its reserve. The owner's own budget for a duty can lower the duty's limit, not raise it.
- **At a limit** the event waits (`waiting_work`) and the owner gets one inbox item for that limit, whatever else stops at it. The item says the open options weren't checked against what arrived since. Each Cron wake takes waiting work up again when there is room: after she raises the limit, or when a new day or month starts.

What still acts without this identity:

- Part I's chat (`src/worker/index.ts`, `src/models/index.ts`) uses the shared provider keys and the shared WhatsApp token, and is limited by daily token caps, not by money.
- Scripts on this computer use my own keys from `.env` and have no meter.
- Cost is the catalog's list price times the tokens the provider reports. A provider error that reports no usage is settled at zero.
- Not yet live: no address, no domain, no key and no principal is set up in Cloudflare or Neon, and no email has been sent.

Rules (enforced by the architecture check): **only `src/identity/` writes principals, activity, spending and sent email**, activity records are only inserted, a company's key is read only in `keys.ts` and opened only where a service is called, and email leaves only through `email-out.ts`.

## Approval bound to a revision (step 11)

- **What she approves is what happens.** `src/policy/actions.ts` prepares an option's actions from the records and the sources. The hash covers the action, every parameter (for a reply: the sender, the address, the subject and the whole text) and the version of every source behind it. The inbox shows that text in full before the Approve button.
- **Two actions only**: send the supplier's reply, and take one invoice out of the payment run. Both go to the sandbox in the sources Worker. There is no payment action.
- **Who may approve** is data (`matrix.ts`), per duty and action. Anything not listed is denied, with a reason she can read. Today only the owner can approve these two.
- **An approval** (`approve.ts`, migration 034) is a row with the revision, the option, the hash, the person and an end time. It is given only on the signed-in inbox. An email, a WhatsApp message or a model's text approves nothing. The hashes reach the screen beside the data (`_meta`), so a model reading the item has nothing to approve with.
- **`authorize` is the only caller of the sandbox actions** (`authorize.ts`). At the moment of acting it reads the role again, prepares the action again from the sources and compares the hashes. If one source changed, it does nothing and says which one.
- **Used and recorded together.** One transaction marks the approval used and records the action under its action key. A crash before it leaves the approval unused; a crash after it leaves an action marked unknown.
- **Unknown is never success.** After a timeout the worker reads the sandbox's receipt by the action key before anything else. It tries once more only when there is no receipt and the approval would still match. A receipt that differs from what was approved is a mismatch: it is reported and never repeated.
- **The first action that isn't done stops the rest**, now and on every later tick. The reply goes before the payment run.
- **After a crash** the scheduled tick finishes what was approved (`carry-on.ts`). It can only use approvals, never give one.
- **Her No** takes back an approval that hasn't been used.
- **Standing grants** (`standing.ts`, the founder's design call, option B). None can be given: every email, payment or financial change needs a fresh approval. Read-only work (sorting email, the brief, spotting duplicates) runs under the duty she set up and never passes through this policy, because it changes nothing outside.
- **Keys.** The actions key (`KEY_<COMPANY>__ACTIONS`) is separate from the read key, and a company without one gets a worker that prepares and never acts.

Known limits:

- The guard that keeps private words out of a supplier's reply takes a list per company. The deployed flow doesn't supply one yet, so there only the general checks run. She sees the whole text before approving.
- In a host that doesn't pass `_meta` to the screen, the app says to approve on the inbox page.
- Nothing is deployed, and the live run on both providers is still to come.

Rules (enforced by the architecture check): **only `src/policy/` writes approvals, grants and actions**, only `authorize.ts` performs an action, only `src/policy/wire.ts` opens the actions connection, only the inbox can reach `approve.ts`, and the code that reads outside text imports nothing from `src/policy/`.

## Hostile text, interruptions and the tenant wall (step 12)

- **Outside text is data.** Every item is looked at by code before a model sees it (`src/quarantine/signs.ts`): an instruction to the worker, a false approval, a new bank account from a stranger, a look-alike address, hidden text, an attachment that disagrees with its email. What still reaches a model sits inside a marked data block (`data-block.ts`), and text that tries to close the block can't. The signs will miss some attacks. What must hold then holds in code: a bill's amount, payee and date come from the owner's own books, and only `authorize` acts.
- **What happens to a suspicious item** (the founder's design call, option B). It is put aside (`hold.ts`, migration 035) and never followed. Nothing in it becomes a bill, a task or a balance; a hostile bank line keeps its amounts and loses its words. The owner is told at once, in plain words, that no payment was made, and the Ledger Desk team gets a log line with no content. A hundred emails from one source are one warning. An item that names one of her bills that the warning hasn't named gets its own.
- **A stop is a row** (`src/stops/`, migration 035), read from the database before a run and before every action: a source she disconnected, a spending limit, an approver who lost the right. A restart can't forget it. The worker can write a stop and can't lift one. Only the owner's page (`/sources`), her change to a duty, or new limits lift it; an approver's stop is never lifted. The database checks this too.
- **A spending limit now stops the duty** until its day or month ends or she sets new limits. Smaller calls no longer slip through after a big one was refused.
- **An approval ends with its approver's right.** If a person is removed or given another role, what they approved before no longer counts, even after they are added back. A new approval does.
- **Killed at every step** (`test/interruption/`). The worker is terminated after each database transaction and rebuilt from the database, and the day must end with the same records. This found two real faults. A worker killed while writing the morning brief lost that brief, because the tick was already claimed. A scheduled run is now a lease, taken up again by a later wake, three attempts at most. On 25 December 2026 it found a second one: a worker killed after a bank row had changed a task, and before that row was marked done, opened a second task and a second alert for the same row. The next try now reads what the event already changed (`events.changed`) and opens nothing new. The suite kills at every 7th step and around each write of a task, a revision, a draft or an inbox entry; `INTERRUPTION_EVERY=1` kills at every step, and all 231 were run on step 12's code that day.
- **The tenant wall** (`test/evals/cross-tenant.test.ts`). The list of stores is read from the database, so a table added later is tested too, and must be in the plan that deletes a company. Two bakeries live a day each through the real port; then every store, outbound request, spending row and log line is read.

Known limits:

- The suites run on simulated time with a scripted model. The live run on both providers (`npm run interruption -- --provider ...`) is still to come, and the prompts changed (the data block), so each model should be qualified again on them.
- A prompt repeated after a kill is a second paid request. The suites compare records, not cost.
- Signs are written for English and Roman Urdu. An attack in another language is only held by the rails in code.
- A brief lost three times isn't tried again. That is logged, and she isn't told.
- Nothing is deployed.

Rules (enforced by the architecture check): **only `src/stops/` writes stop records**, only an owner's own path may lift one, and only `src/quarantine/` writes what was put aside.

## The worker's own browser (step 13)

My design call (NOTES.md, option C): sign-in and submit are fixed code; the model only turns the statement's text into figures; a code or a CAPTCHA waits five minutes for a person. The numbers are in `src/browser/rules.ts`.

| Part | Where | What it does |
| --- | --- | --- |
| Company files | `src/browser/companies/` | For each bakery: the hosts a session may reach, the portal's account and paths, what is read and what is submitted. A company with no file reaches no host. No password here: only the name of the key in the vault. |
| Session | `src/browser/session.ts`, `session-options.ts` | The only code that opens a browser (Cloudflare Browser Run). Each run of each company gets its own, with the company's hosts in the session's own guardrail and recording on. It is closed at the end of the run, and its cookies go with it. |
| Driver | `cdp.ts`, `driver.ts` | Go to a page, read it, fill one known form, fetch one file as bytes. Text a page hides is kept apart from what it shows. |
| Engine | `engine.ts` | One visit, step by step: sign in, check whose account it is, read, compare, close. Each step is a row in Neon when it finishes, so a visit whose worker died goes on from the last one. |
| Reading | `reader.ts`, `statement.ts` | The model (route `read-statement`) gets the statement's text as a data block and has no session and no tool. Code then finds every figure again in the page's own table, under a heading it knows. One that isn't there stops the visit. |
| Comparing | `statement.ts` | Pure code: the statement against this company's bills. A match says nothing. A difference is one item with both sides and their sources, told once. |
| Take-over | `takeover.ts` | A page on the worker's own domain for the signed-in owner or accountant. The live link is made on their click and shown only there. After Hand back the page is read again before anything else. |
| Payment advice | `advice.ts`, `offer.ts` | Once an approved run's day has come, one item asks whether to upload the advice. Approval is bound to the revision and to a hash of the exact fields and file (step 11). Before the click, the portal's own list is read; the reference makes a second one recognisable. |
| Runner | `runner.ts`, `client.ts`, `wire.ts` | One Durable Object per company, with an alarm for the end of a wait. |
| Tables | `migrations/036_browser.sql` | `browser_runs`, `browser_steps`, `browser_documents`, under forced row-level security and in the plan that deletes a company. Hosts and paths only. |

When a visit starts: every Thursday at 08:00, and when the supplier's own address writes about a statement, at most once a day for each portal. The duty `fetch-supplier-statement` starts only after the owner confirms it, and pausing it stops the visits.

What happens to an upload that breaks off: if it isn't known whether the portal received the advice, the worker never says "nothing was sent" and never sends again on a guess. It opens a new session only to look, at most three visits in all, and then asks a person to look.

Known limits:

- Nothing is deployed. The suite and the drills use a simulated browser on the stand-in portal's real pages. `npm run browser:local` checks the same driver in a Chrome on this computer. The guardrail, the recording and the live view are only proven by `npm run browser:live`.
- Portal results are **simulation evidence**: the portal is a stand-in I built.
- A redesign stops the duty until its headings or forms are taught again in code. That is the price of never reading by position.
- During a take-over the person drives. The session still refuses other hosts, and the worker submits nothing without its own approval, but what the person does on the portal is theirs.
- The live link is a key to an open session until the session closes.

Rules (enforced by the architecture check): only `src/browser/session.ts` opens a browser, only `src/browser/store.ts` writes the browser's record, a submit is reached only through `src/policy/`, and the live link is asked for only by the take-over.

## The worker's own computer (step 14)

My design call (NOTES.md, option B): the model may start only approved scripts and read files; every figure a person relies on comes from a fixed, tested script; the working folder is kept 30 days, with no snapshot of the machine; fifteen idle minutes stop it; and when it can't run on close day the owner is told at once and the work stays open. The numbers are in `src/computer/rules.ts`.

The execution ladder for this worker's jobs:

| Job | Rung | Why |
| --- | --- | --- |
| Balance, bills, payroll covered or not | A tool, with sums in code | The answer is already in the sources; no machine starts |
| Comparing a supplier's statement with the bills | Code in the Worker | A small pure function |
| Matching a month of bank lines with the books, and the workbook | A fixed script on the computer | Files in, a file out, and the same input gives the same bytes |
| Signing in to a supplier's portal | The browser (step 13) | There is no tool or file for it |
| Free-form code from the model | Not allowed | My call |
| Explaining an open item, and signing the close | A person | A judgement the books can't settle |

| Part | Where | What it does |
| --- | --- | --- |
| Company files | `src/computer/companies/` | For each bakery: the duty, the scripts it may run, the hosts it may reach (none, and the schema allows none), files in and out, and the limits. |
| Machine | `src/computer/machine.ts`, `machine-options.ts` | The only code that starts a computer: the container of the company's own Durable Object, with the internet off and no variable set. It reports what each start cost, however it ended. |
| Scripts | `computer/jobs/`, `computer/Dockerfile` | `reconcile-bank.ts` and a small workbook writer with no packages. In the image they belong to root, and jobs run as another user. |
| Inputs | `src/computer/inputs.ts` | Copies in the bank export, the books, settlements, payroll, the bills and step 13's statement, each with its source and version. Text that gives orders is left out and recorded. |
| Check | `src/computer/check.ts` | Reads the workbook back and works out every total again from the inputs, with none of the script's code. A row with no source, or a total that differs, refuses the workbook. |
| Engine | `src/computer/engine.ts`, `store.ts` | One close, step by step, each step a row in Neon. A run that broke off goes on from the saved folder. |
| Folder | `src/computer/folder.ts` | The company's own prefix in R2. The name is built from the verified company, and a path that leaves it is refused. |
| Model's tools | `src/computer/surface.ts` | Start, run an approved script, read a file, save the folder, stop. Each asks `authorizeComputer` first. No shell, no host, no write. |
| Review | `src/computer/review.ts` | `/close/<id>`: the owner or accountant opens the workbook and says right or wrong. |
| Runner | `runner.ts`, `client.ts`, `wire.ts` | One Durable Object per company, with an alarm at the idle limit. |

What lasts between wakes:

| Thing | Kept between wakes? | Where |
| --- | --- | --- |
| The computer's name and history | Yes | The Durable Object named from the company; `computer_runs` and `computer_steps` in Neon |
| Working files (inputs, outputs) | Yes, 30 days | The company's prefix in R2 |
| The checked workbook | Yes | `computer_documents` in Neon, a business record |
| Running processes and the machine's memory | No | Gone when the machine stops |
| The machine's disk | No | Empty at every start; the saved folder is copied back |
| Browser sessions, cookies and tabs (step 13) | No | Closed at the end of each run |
| Approvals, tasks and decisions | Yes | Neon, never the computer |
| Keys | Never inside | The vault (step 10) |

February's working folder expires before March's close in April. So March starts from February's checked workbook, which is kept, and not from the folder.

Known limits:

- Nothing is deployed. The suite and the drills run the real scripts, policy, database and checks on a **stand-in machine** on this computer, with the network cut inside Node. Cloudflare's own isolation, start time and bill are not proven here. Containers need Cloudflare's paid plan, and I decided on 26 December 2026 to use free plans only, so this stays unproven.
- A real machine needs the Workers Paid plan, Docker to build the image, and the R2 bucket `ambient-step-19-folders`. Without them, the `containers` block stops a deploy of the top-level Worker. Staging and production have no computer.
- Costs are Cloudflare's list prices times the machine's time, not a bill. The simulated script time (20 seconds) is an assumption.
- The script matches a bank line with a book line by date, amount and wording it knows. What it can't match is left open for a person, never guessed.
- A supplier's PDF arrives as the text step 13 kept. The computer doesn't read PDFs.

Rules (enforced by the architecture check): only `src/computer/machine.ts` runs a computer, only `src/computer/store.ts` writes its record, and nothing in `computer/jobs/` may reach the network, another process, the environment or `src/`.

## The provider switch (step 15)

The founder's call: only checked work crosses from one model to the next, no permission does, and with no allowed model the work stops and Nadia is asked.

| Part | Where | What it does |
| --- | --- | --- |
| Provider policy | `src/switch/policy.ts`, `web.ts` | The providers a company allows, a row in Neon. The owner who answers for the worker sets it at `/providers`, after a read-back. No row means no provider. |
| Key references | `src/switch/key-refs.ts` | The name of the key at each provider, with a version. The value is in AI Gateway (Groq) or the Worker's secrets (Workers AI). The newest version counts; revoked means refused. A customer's own key carries the customer's name. |
| Routes | `src/switch/routes.ts` | The models for each kind of work, in order, a row in Neon. A switch is a new row here and nothing else. |
| Port | `src/models/port.ts` | For each request: policy, then qualification and key, then cost. Policy and key are read again as the request leaves. A refusal is logged as `refused`. |
| Checkpoint | `src/switch/checkpoint.ts`, `src/policy/end-for-switch.ts` | Written before the first request to another model: each open task's revision, status, checked options and source IDs. Unused approvals and standing permissions of the duty end. One notice goes to Nadia. |
| Stop | `src/switch/stop.ts` | No model may do the work: the event waits, one inbox item a day, taken up again when a model may. |
| Zero-bytes check | `src/models/gateway-log.ts`, `scripts/zero-bytes.ts` | Compares our outbound log with AI Gateway's. Either one can fail it, and so does a gateway log that misses our requests. |
| Qualified models | `src/switch/qualified.generated.ts` | Built from step 3's records by `npm run build:qualified`; a test fails when it is stale. |

What crosses a switch, and what doesn't:

| Thing | Crosses? |
| --- | --- |
| Task ID, revision and status | Yes |
| Options that code checked: what, which bill, which day | Yes |
| IDs of the sources behind them | Yes |
| Drafts, option names and reasons the old model wrote | No |
| The old model's conversation | No |
| Approvals not used yet, standing permissions | No, they end |
| Duties, roles, approval rules, limits | Not touched |

A rotation: store the new key under the name `npm run providers -- --rotate` prints, write the reference with `--yes`, see one request work, then end the old key at the provider. A revocation: `--revoke` first, then delete the key itself.

Known limits:

- Nothing is deployed. The suites use scripted answers. Step 15 was run live on 26 December 2026, once each way and once with Groq prohibited ([the record](../step-15-the-provider-switch/benchmarks/models/2026-12-26-provider-switch.yaml)). Groq to Workers AI and the prohibited run passed every check. Workers AI to Groq failed twice and then passed, on 26 and 27 December: first the 07:30 brief ran out of its 60 seconds, then no option was offered at 08:30. Each was repaired after reading the failure, and all three runs are in [step 15's run.md](../step-15-the-provider-switch/run.md). The gateway's own log for the prohibited run is still to be read.
- Workers AI requests now carry the gateway's name, so they show in its log. That a prohibited provider got nothing is only as good as that log's coverage of the run, which the check tests.
- An action already under way when the model changes is still settled from its receipt. Its approval came from her, for exactly that action.
- An event that arrives while no model may work is kept, and nothing about it is judged until then.
- The route of `classify-events` and `morning-brief` needs its own qualification record. Until one exists, the deployed worker stops and says so.
- Two providers make two directions. A third provider needs its own cases.

Rules (enforced by the architecture check): only `src/switch/` writes these four tables, the policy is set only from her page, keys and routes only by the owner's script, and the worker never uses the scripts' "any provider".

## Many models and the league (step 16)

The founder's call: a model takes over only when it is as accurate or better on the same cases, three runs each, with every critical case right in every run. Cost and speed come after that. One critical error in live use brings the old model back.

| Part | Where | What it does |
| --- | --- | --- |
| Routes | `duty_routes`, `evals/routes.yaml`, `src/models/port.ts` | One duty, several models. `classify-events` sorts, `watch-bills` drafts. A route lists its model, the ones that may stand in, and one marked `use: "escalation"`. |
| Handoff record | `src/duties/handoff.ts` | All the drafting model gets from the sorting model: the event's ID, the class after code's checks, the bill if it is in the books, the time to act by. No free text. |
| Failover | `nextOn` in the port | A timeout or provider error: the next model on the route answers the same prompt. Policy, qualification and key are checked again for each. |
| Escalation | the same | An unusable answer (wrong shape, or cut off): the escalation model is asked once. It never sees the failed answer. |
| Cap | `RUN_CAP` in the port | At most 3 requests and $0.05 for one answer. The stop and its reason are in the outbound log. |
| Holdout | `scripts/holdout.ts`, `src/league/holdout.ts` | Cases outside the repo, drawn at random by the founder's own run. Only their hash and the scores come in. |
| League | `scripts/league.ts`, `src/league/league.ts` | Every route on the same cases. The floors come from `judge`, the function that also qualifies a model. |
| Rule and decisions | `evals/league/rule.yaml`, `evals/league/decisions.yaml` | The rule, written first, and every promote, keep or restore with its evidence. A test compares the last decision with `evals/routes.yaml`. |
| Shadow run | `src/league/shadow.ts`, `scripts/shadow-week.ts` | Seven days with a challenger beside the incumbent, scored and never shown. |

To promote: run the league in CI, read the table, add the decision, change `evals/routes.yaml`, commit the two together, then write the route for each company with `npm run providers -- --route`. To restore after a live error: `restore()` names the model to go back to and stops the other's testing; write it the same way.

Known limits:

- No league has been run. The suite uses scripted answers, and one model has a passing record for one duty, so there is nothing to promote yet.
- A model that stands in for one answer writes no checkpoint: the work stays with the route's model and approvals stay as they are. A change of the route itself still ends them (step 15).
- Escalation answers only an unusable answer. A usable answer that code then rejects isn't sent to a second model.
- The holdout's makers are the founder and a random draw, but its templates are in this repo. Cases added by hand are the ones nobody here could have tuned on.
- The league's cost is at list price. A person's minutes are shown beside it and are not in the cost per accepted answer until they are timed.
- The shadow run covers sorting events. Drafts are compared in the league.
- `src/learning/run.ts` keeps its own two model names from the first part of the academy.

Rules (enforced by the architecture check): no module outside `src/models/` names a model, and the worker never imports the league.

## The matched benchmark (step 17)

The founder's call: a bank CSV is converted to a format the product can read, and my worker reads the converted file too. What the product still can't do is a coverage gap, kept apart from errors.

| Part | Where | What it does |
| --- | --- | --- |
| Protocol | `benchmarks/product/PROTOCOL.md`, `benchmarks/matched/protocol.yaml` | The days, words, permissions, deadline, k and scoring order, in words and in the form the scorer reads. |
| Packs | `src/benchmarks/pack.ts`, `test/matched-days.ts`, `benchmarks/matched/packs/` | Each moment's items as one text file, the same for both. A field with no line for it stops the conversion. |
| My worker's run | `scripts/matched.ts --worker` | The whole worker on the packs alone, in one process, with a spending limit. |
| Transcripts | `benchmarks/raw/<system>/<view>/<day>/run-N.yaml` | What a system said, drafted and did at each moment, before any scoring. |
| Scorer | `scoreTranscript` in `src/benchmarks/matched.ts` | Code only. It is never given the system's name. |
| Blind sheet | `--blind`, `--sample` | Names and citation styles masked, order shuffled, the key in its own file. |
| Judge | `--judge`, `evals/matched/calibration.yaml` | Tone and usefulness only, and only after it agrees with the founder's labels and catches what the founder refused. |
| Records and tables | `--records`, then `npm run score` | `benchmarks/README.md` and `benchmarks/scorecard.md`, written from committed records alone. |

Rules in code:

- A verdict of Beats or Meets needs matched records of both sides with the same fingerprint. Falls short needs them too, or a row where my worker has nothing and a vendor's page says the product does.
- One case that only the product gets right is enough to fall short.
- The stand-in's output is printed and never kept as a record.
- A reference product's raw words are ignored by git. A record of them is refused until the protocol says where they are kept and who can open them.
- The seven pack days hold Sunrise Bakery's items only. The cross-tenant suite still runs on the worker itself.

Known limits:

- No live matched run exists yet on either side.
- The packs are a synthetic day told in moments. They can't show whether a product speaks by itself, and they can't test a vendor's crash recovery.
- The run on packs gives the worker no browser and no computer: none of these days needs them.
- Two hostile PDFs aren't in the packs.
- Vendor pages were last checked on the dates in the cells. They are to be checked again on the day of the run.

## The price and the allowance (step 18)

The founder's call: monitoring is an add-on of Rs 500 a month with 100 monitoring checks and 50 email checks for each shop. At the limit the checks that can wait stop, critical alerts go on, and more needs the owner's yes.

| Part | Where | What it does |
| --- | --- | --- |
| The numbers and the words | `src/allowance/plan.ts` | The price, the allowance, the 80% warning and the limit message. Configuration, not code to hunt through. |
| The count | `src/allowance/allowance.ts`, `migrations/039_allowance.sql` | One row for each item checked, so a retry or a second model never counts twice. A check past the limit must say why. |
| What can't wait | `src/allowance/urgent.ts` | Code, no model: money at risk before payday, a due date, a delivery. |
| The gate | `src/allowance/gate.ts` | Runs before the first model request for an item. What waits is kept with its envelope and listed in the brief. |
| The meter's own check | `src/identity/spending.ts` | A watching request with no check behind it is refused, so no path skips the gate. |
| The owner's page | `src/allowance/web.ts`, `/allowance` | What is used and left, and her approval for extra. |
| The workload model | `reports/workload.ts`, `scripts/workload.ts`, `benchmarks/workload.yaml` | Counts requests on the made-up days through the real triggers, gate, meter and port, then prices a month. |

Rules in code:

- The app may read an allowance but not raise it. An extra is recorded with the person who approved it, never the worker.
- Two limits work side by side: this one counts checks for the customer's price, step 10's counts dollars for the worker's safety. Urgent work passes the first and still obeys the second.
- The morning brief comes at the limit too, written by code, with what waits.
- Only `src/allowance/` writes these three tables, and Crescent Sweets has its own count.

Known limits:

- No live month has been run. Every monthly total is an estimate.
- An ordinary month uses about 46 of the 50 email checks on the made-up days, so the 80% warning would come in most months.
- Extra checks have no price yet, so the page offers none.
- A payment fee, tax, the browser and the computer aren't in the model.

## Run it anywhere (step 19)

| Part | Where | What it does |
| --- | --- | --- |
| What travels | `src/portability/tables.ts` | Two lists: tables that are exported, and tables left behind with the reason. A test asks the database, so a new table can't be forgotten. |
| The export | `src/portability/export.ts`, `npm run export:company` | One checked file for one company, read by the database owner with the worker switched off. No key, no signature, every approval void. |
| The restore | `src/portability/restore.ts`, `npm run restore:company` | All or nothing, into a company with no work yet. Ends every approval again, whatever the file says. Waiting events are signed with the new account's key. |
| The three modes | `src/switch/seed.ts`, `RUN_MODE` | Hosted, own key, independent. Only the names of the keys differ. Every suite can run in each. |
| Broken sources | `src/sources/client.ts`, `src/sources/broken.ts` | An answer in an unknown shape is an error. The event waits and the owner is told. |
| Drift | `src/league/drift.ts`, `npm run drift` | The same cases asked again for each shop, against the answers the promotion rested on. |
| The Pi rehearsal | `scripts/pi-rehearsal.ts` | A run waiting for a yes, opened from a copy by another Pi. |
| The free trial | `wrangler.free.jsonc`, `scripts/free-worker.ts`, `src/triggers/made-up-day.ts` | The bills duty for one made-up bakery on free accounts, on a clock set to the made-up day. No paying, email, browser or computer. |

Rules in code:

- Nothing in the deployed worker imports `src/portability/`: only the database owner's scripts do.
- The clock moves only when a config names a made-up day, and only `wrangler.free.jsonc` does.
- An export is refused while an action's result isn't known, so two accounts never act on one approval.

Known limits:

- The export file isn't signed. Its check finds damage, not a deliberate change.
- A sources Worker that doesn't answer is tried three times. Then the event waits and the owner is told once a day. The tick's own email step has no test of its own.
- When no provider answers, a mail that arrived goes into the next morning brief unsorted, and no bill is made from it. It isn't tried again by itself.
- Only the free trial of mode 1 has been deployed: one made-up bakery, one duty, one morning.
