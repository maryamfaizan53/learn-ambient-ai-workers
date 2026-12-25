// Step 19: what goes into a customer's export, and what is left behind with the reason. Every table that names a company
// must be in one of the two lists (a test asks the database), so a table added later can't be forgotten.
export type Carried = {
  table: string;
  /** Columns that hold a person's user ID. The next account has its own IDs, so they are mapped on the way in. */
  people?: string[];
  order: string;
  /** Rows that mean something is still happening. The export refuses until they are settled. */
  busy?: { where: string; say: string };
};

/** Parents before children: the restore writes them in this order. */
export const CARRIED: Carried[] = [
  { table: "provider_policies", people: ["set_by"], order: "seq" },
  { table: "spending_limits", people: ["set_by"], order: "seq" },
  { table: "duties", people: ["owner_id"], order: "id" },
  { table: "duty_versions", people: ["requested_by", "confirmed_by"], order: "duty_id, version" },
  { table: "duty_runs", order: "duty_id, tick" },
  { table: "schedule_wakes", order: "org_id" },
  { table: "tasks", order: "created_at, id" },
  { table: "task_revisions", order: "task_id, revision" },
  { table: "drafts", people: ["edited_by"], order: "task_id, revision, id" },
  { table: "event_keys", order: "seen_at, key", busy: { where: "status = 'processing' AND NOT EXISTS (SELECT 1 FROM waiting_work w WHERE w.org_id = event_keys.org_id AND w.event_key = event_keys.key AND w.resumed_at IS NULL)", say: "an event is being handled" } },
  { table: "corrections", people: ["user_id"], order: "said_at, id" },
  { table: "inbox_entries", order: "created_at, action_key" },
  { table: "inbox_reviews", people: ["user_id"], order: "opened_at" },
  { table: "brief_items", order: "created_at, event_key" },
  { table: "waiting_work", order: "since, event_key" },
  { table: "quarantined_items", order: "held_at, event_key" },
  { table: "stop_records", people: ["set_by", "lifted_by"], order: "at, id" },
  { table: "received_emails", order: "at, message_id" },
  { table: "worker_emails", order: "at, action_key", busy: { where: "status IN ('sending', 'unknown')", say: "an email's result isn't known yet" } },
  { table: "approvals", people: ["approved_by"], order: "seq" },
  { table: "standing_grants", people: ["granted_by"], order: "granted_at, id" },
  { table: "authorised_actions", order: "authorised_at, id", busy: { where: "status IN ('acting', 'unknown')", say: "an approved action's result isn't known yet" } },
  { table: "activity_records", order: "seq" },
  { table: "spend_entries", order: "at, id" },
  { table: "browser_runs", order: "started_at, id", busy: { where: "status IN ('running', 'waiting')", say: "a browser visit is under way" } },
  { table: "browser_steps", order: "seq" },
  { table: "browser_documents", order: "at, id" },
  { table: "computer_runs", order: "started_at, id", busy: { where: "status IN ('running', 'waiting')", say: "a close is running on the worker's computer" } },
  { table: "computer_steps", order: "seq" },
  { table: "computer_documents", order: "at, id" },
];

const BOOKS = "the shop's books: they leave with `npm run export-books`, not with the worker";
const OURS = "Ledger Desk's own arrangement with this shop, not the shop's work";
const SETUP = "belongs to the account that runs the worker: the next one sets its own";
export const LEFT_BEHIND: Record<string, string> = {
  worker_principals: `${SETUP} (its address, its keys' names, who answers for it)`,
  provider_key_refs: `${SETUP}; a key never travels, and neither does its name`,
  duty_routes: SETUP,
  model_checkpoints: "what crossed between models in the old account; the next one starts from the tasks themselves",
  outbound_requests: "the old account's log of its provider requests; it holds no text",
  customer_allowances: OURS, allowance_uses: OURS, allowance_extras: OURS, billing_accounts: OURS, payments: OURS, disputes: OURS,
  usage_events: OURS, feedback_items: OURS, name_releases: OURS, company_skills: OURS, dream_runs: OURS,
  customers: BOOKS, udhaar_movements: BOOKS, udhaar_proposals: BOOKS, matters: BOOKS, case_records: BOOKS, documents: BOOKS, passages: BOOKS, owner_messages: BOOKS,
  door_decisions: "proof of who approved a posting in the old account; kept there for a year", audit_log: "the old account's own audit",
  door_replies: "replies already given in the old chat", outbox: "events of the old account's workflows", processed_events: "events of the old account's workflows",
  experience: "the close's learning records, tied to the old account's releases", lesson_candidates: "the close's learning records, tied to the old account's releases", memory: "the close's learning records, tied to the old account's releases",
  connect_rules: "sign-in rules of the old account", vendor_connections: "holds a sealed token: the shop connects its books again",
  whatsapp_links: "a phone is linked again with a new code", whatsapp_link_codes: "one-time codes", deletion_lineage: "proof of a deletion in the old account",
};
