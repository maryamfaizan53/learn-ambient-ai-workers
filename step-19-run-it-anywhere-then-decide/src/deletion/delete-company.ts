// Delete one company's data from every Postgres store (step 30), as the database owner, in one transaction,
// with a lineage row per store and a check afterwards that nothing is left. Stores outside Postgres (the
// conversation Durable Objects, Workflow history, logs, Groq, Meta) can't be reached from here: they are
// listed as "not_deletable_here" with how to delete them, so the founder finishes them by hand.
//
// RETENTION (the founder's "40a", 14 Dec 2026: kept records are deleted 1 year after the shop leaves):
// everything is deleted except
//   - door_decisions: kept (who did what, when; no amounts, no names) as proof that each posting was approved;
//   - case_records: the content is erased and an erasure record appended; the skeleton (type, times) is kept.
export type Query = (text: string, params?: unknown[]) => Promise<{ rows: any[] }>;
export type LineageRow = { store: string; action: "deleted" | "erased" | "kept" | "not_deletable_here"; rowsBefore: number | null; rowsAfter: number | null; note?: string };

export type Plan = { store: string; count: string; run?: string; action: LineageRow["action"]; after?: string; note?: string };

// Order matters: children before parents (foreign keys).
export const PLAN: Plan[] = [
  // Steps 4 to 9 (ambient): the worker's own commitments. These tables name the company `org_id`.
  // Step 10: the worker's identity here, what it did, spent and sent. Before the tables they point at.
  // Step 14: the computer's runs and the workbooks. The working folder in the bucket is emptied by the worker, or by its own thirty days.
  { store: "model_checkpoints", count: "SELECT count(*) FROM model_checkpoints WHERE org_id = $1", run: "DELETE FROM model_checkpoints WHERE org_id = $1", action: "deleted", note: "step 15: what crossed from one model to the next" },
  { store: "duty_routes", count: "SELECT count(*) FROM duty_routes WHERE org_id = $1", run: "DELETE FROM duty_routes WHERE org_id = $1", action: "deleted", note: "step 15: which model did which work" },
  { store: "provider_key_refs", count: "SELECT count(*) FROM provider_key_refs WHERE org_id = $1", run: "DELETE FROM provider_key_refs WHERE org_id = $1", action: "deleted", note: "step 15: key names, never values; the stored keys are deleted by hand" },
  { store: "provider_policies", count: "SELECT count(*) FROM provider_policies WHERE org_id = $1", run: "DELETE FROM provider_policies WHERE org_id = $1", action: "deleted", note: "step 15: the providers the owner allowed" },
  { store: "computer_documents", count: "SELECT count(*) FROM computer_documents WHERE org_id = $1", run: "DELETE FROM computer_documents WHERE org_id = $1", action: "deleted", note: "step 14: the workbooks given to the accountant" },
  { store: "computer_steps", count: "SELECT count(*) FROM computer_steps WHERE org_id = $1", run: "DELETE FROM computer_steps WHERE org_id = $1", action: "deleted", note: "step 14: what each run did" },
  { store: "computer_runs", count: "SELECT count(*) FROM computer_runs WHERE org_id = $1", run: "DELETE FROM computer_runs WHERE org_id = $1", action: "deleted", note: "step 14: one close on the worker's computer" },
  { store: "allowance_uses", count: "SELECT count(*) FROM allowance_uses WHERE org_id = $1", run: "DELETE FROM allowance_uses WHERE org_id = $1", action: "deleted", note: "step 18: the month's checks" },
  { store: "allowance_extras", count: "SELECT count(*) FROM allowance_extras WHERE org_id = $1", run: "DELETE FROM allowance_extras WHERE org_id = $1", action: "deleted", note: "step 18: more checks the owner approved" },
  { store: "customer_allowances", count: "SELECT count(*) FROM customer_allowances WHERE org_id = $1", run: "DELETE FROM customer_allowances WHERE org_id = $1", action: "deleted", note: "step 18: what this customer may use in a month" },
  // Step 13: the browser's visits, with the pages and files they kept.
  { store: "browser_documents", count: "SELECT count(*) FROM browser_documents WHERE org_id = $1", run: "DELETE FROM browser_documents WHERE org_id = $1", action: "deleted", note: "step 13: what a supplier's page or file said" },
  { store: "browser_steps", count: "SELECT count(*) FROM browser_steps WHERE org_id = $1", run: "DELETE FROM browser_steps WHERE org_id = $1", action: "deleted", note: "step 13: hosts and paths, never a link with a secret" },
  { store: "browser_runs", count: "SELECT count(*) FROM browser_runs WHERE org_id = $1", run: "DELETE FROM browser_runs WHERE org_id = $1", action: "deleted", note: "step 13: one visit to one portal" },
  // Step 12: what is stopped and what was put aside.
  { store: "quarantined_items", count: "SELECT count(*) FROM quarantined_items WHERE org_id = $1", run: "DELETE FROM quarantined_items WHERE org_id = $1", action: "deleted", note: "step 12: which items were suspicious, never what they said" },
  { store: "stop_records", count: "SELECT count(*) FROM stop_records WHERE org_id = $1", run: "DELETE FROM stop_records WHERE org_id = $1", action: "deleted", note: "step 12: disconnected sources, reached limits, people who may no longer approve" },
  { store: "waiting_work", count: "SELECT count(*) FROM waiting_work WHERE org_id = $1", run: "DELETE FROM waiting_work WHERE org_id = $1", action: "deleted" },
  { store: "worker_emails", count: "SELECT count(*) FROM worker_emails WHERE org_id = $1", run: "DELETE FROM worker_emails WHERE org_id = $1", action: "deleted" },
  // Step 11: actions point at their approval or grant, so they go first.
  { store: "authorised_actions", count: "SELECT count(*) FROM authorised_actions WHERE org_id = $1", run: "DELETE FROM authorised_actions WHERE org_id = $1", action: "deleted" },
  { store: "approvals", count: "SELECT count(*) FROM approvals WHERE org_id = $1", run: "DELETE FROM approvals WHERE org_id = $1", action: "deleted" },
  { store: "standing_grants", count: "SELECT count(*) FROM standing_grants WHERE org_id = $1", run: "DELETE FROM standing_grants WHERE org_id = $1", action: "deleted" },
  { store: "activity_records", count: "SELECT count(*) FROM activity_records WHERE org_id = $1", run: "DELETE FROM activity_records WHERE org_id = $1", action: "deleted" },
  { store: "spend_entries", count: "SELECT count(*) FROM spend_entries WHERE org_id = $1", run: "DELETE FROM spend_entries WHERE org_id = $1", action: "deleted" },
  { store: "received_emails", count: "SELECT count(*) FROM received_emails WHERE org_id = $1", run: "DELETE FROM received_emails WHERE org_id = $1", action: "deleted" },
  { store: "spending_limits", count: "SELECT count(*) FROM spending_limits WHERE org_id = $1", run: "DELETE FROM spending_limits WHERE org_id = $1", action: "deleted" },
  { store: "worker_principals", count: "SELECT count(*) FROM worker_principals WHERE org_id = $1", run: "DELETE FROM worker_principals WHERE org_id = $1", action: "deleted" },
  { store: "corrections", count: "SELECT count(*) FROM corrections WHERE org_id = $1", run: "DELETE FROM corrections WHERE org_id = $1", action: "deleted", note: "step 9: what the owner asked the worker to remember" },
  { store: "inbox_reviews", count: "SELECT count(*) FROM inbox_reviews WHERE org_id = $1", run: "DELETE FROM inbox_reviews WHERE org_id = $1", action: "deleted" },
  { store: "drafts", count: "SELECT count(*) FROM drafts WHERE org_id = $1", run: "DELETE FROM drafts WHERE org_id = $1", action: "deleted" },
  { store: "inbox_entries", count: "SELECT count(*) FROM inbox_entries WHERE org_id = $1", run: "DELETE FROM inbox_entries WHERE org_id = $1", action: "deleted" },
  { store: "brief_items", count: "SELECT count(*) FROM brief_items WHERE org_id = $1", run: "DELETE FROM brief_items WHERE org_id = $1", action: "deleted" },
  { store: "task_revisions", count: "SELECT count(*) FROM task_revisions WHERE org_id = $1", run: "DELETE FROM task_revisions WHERE org_id = $1", action: "deleted" },
  { store: "event_keys", count: "SELECT count(*) FROM event_keys WHERE org_id = $1", run: "DELETE FROM event_keys WHERE org_id = $1", action: "deleted" },
  { store: "tasks", count: "SELECT count(*) FROM tasks WHERE org_id = $1", run: "DELETE FROM tasks WHERE org_id = $1", action: "deleted" },
  { store: "duty_runs", count: "SELECT count(*) FROM duty_runs WHERE org_id = $1", run: "DELETE FROM duty_runs WHERE org_id = $1", action: "deleted" },
  { store: "schedule_wakes", count: "SELECT count(*) FROM schedule_wakes WHERE org_id = $1", run: "DELETE FROM schedule_wakes WHERE org_id = $1", action: "deleted" },
  { store: "duty_versions", count: "SELECT count(*) FROM duty_versions WHERE org_id = $1", run: "DELETE FROM duty_versions WHERE org_id = $1", action: "deleted" },
  { store: "duties", count: "SELECT count(*) FROM duties WHERE org_id = $1", run: "DELETE FROM duties WHERE org_id = $1", action: "deleted" },
  { store: "outbound_requests", count: "SELECT count(*) FROM outbound_requests WHERE company_id = $1", run: "DELETE FROM outbound_requests WHERE company_id = $1", action: "deleted", note: "where requests went and what they cost; never their text" },
  { store: "passages", count: "SELECT count(*) FROM passages WHERE company_id = $1", run: "DELETE FROM passages WHERE company_id = $1", action: "deleted" },
  { store: "documents", count: "SELECT count(*) FROM documents WHERE company_id = $1", run: "DELETE FROM documents WHERE company_id = $1", action: "deleted", note: "the shop's own uploaded documents" },
  { store: "udhaar_movements", count: "SELECT count(*) FROM udhaar_movements WHERE company_id = $1", run: "DELETE FROM udhaar_movements WHERE company_id = $1", action: "deleted" },
  { store: "customers", count: "SELECT count(*) FROM customers WHERE company_id = $1", run: "DELETE FROM customers WHERE company_id = $1", action: "deleted" },
  { store: "udhaar_proposals", count: "SELECT count(*) FROM udhaar_proposals WHERE company_id = $1", run: "DELETE FROM udhaar_proposals WHERE company_id = $1", action: "deleted" },
  { store: "door_replies", count: "SELECT count(*) FROM door_replies WHERE company_id = $1", run: "DELETE FROM door_replies WHERE company_id = $1", action: "deleted" },
  { store: "door_decisions", count: "SELECT count(*) FROM door_decisions WHERE company_id = $1", action: "kept", note: "kept 1 year (founder's 40a): proof of approvals; holds no names or amounts" },
  { store: "case_records", count: "SELECT count(*) FROM case_records WHERE company_id = $1",
    run: `UPDATE case_records SET body = '{"erased": true}'::jsonb WHERE company_id = $1 AND body <> '{"erased": true}'::jsonb`,
    after: `SELECT count(*) FROM case_records WHERE company_id = $1 AND body <> '{"erased": true}'::jsonb`,
    action: "erased", note: "content erased, an erasure record appended; history not rewritten otherwise" },
  { store: "matters", count: "SELECT count(*) FROM matters WHERE company_id = $1", action: "kept", note: "a case file's id and kind only, such as udhaar-close:2026-12; its records are erased above" },
  { store: "audit_log", count: "SELECT count(*) FROM audit_log WHERE company_id = $1", action: "kept", note: "kept like door_decisions (founder's 40a, 1 year): who signed in, changed roles, approved or deleted; no names or amounts" },
  { store: "outbox", count: "SELECT count(*) FROM outbox WHERE company_id = $1", run: "DELETE FROM outbox WHERE company_id = $1", action: "deleted" },
  { store: "processed_events", count: "SELECT count(*) FROM processed_events WHERE company_id = $1", run: "DELETE FROM processed_events WHERE company_id = $1", action: "deleted" },
  { store: "owner_messages", count: "SELECT count(*) FROM owner_messages WHERE company_id = $1", run: "DELETE FROM owner_messages WHERE company_id = $1", action: "deleted" },
  { store: "usage_events", count: "SELECT count(*) FROM usage_events WHERE company_id = $1", run: "DELETE FROM usage_events WHERE company_id = $1", action: "deleted" },
  { store: "feedback_items", count: "SELECT count(*) FROM feedback_items WHERE company_id = $1", run: "DELETE FROM feedback_items WHERE company_id = $1", action: "deleted" },
  // Step 37: billing. Payments are proof of money received: kept (no names; amounts and the processor's reference only)
  // until a tax adviser names the legal period (open question in step 33). The account and disputes are deleted.
  { store: "payments", count: "SELECT count(*) FROM payments WHERE company_id = $1", action: "kept", note: "proof of money received; kept until a tax adviser names the legal period" },
  { store: "disputes", count: "SELECT count(*) FROM disputes WHERE company_id = $1", run: "DELETE FROM disputes WHERE company_id = $1", action: "deleted" },
  { store: "billing_accounts", count: "SELECT count(*) FROM billing_accounts WHERE company_id = $1", run: "DELETE FROM billing_accounts WHERE company_id = $1", action: "deleted" },
  // Step 39: the shop's own skill versions and its connection rule.
  { store: "company_skills", count: "SELECT count(*) FROM company_skills WHERE company_id = $1", run: "DELETE FROM company_skills WHERE company_id = $1", action: "deleted" },
  { store: "connect_rules", count: "SELECT count(*) FROM connect_rules WHERE company_id = $1", run: "DELETE FROM connect_rules WHERE company_id = $1", action: "deleted" },
  { store: "whatsapp_rate", count: "SELECT count(*) FROM whatsapp_rate WHERE wa_id IN (SELECT wa_id FROM whatsapp_links WHERE company_id = $1)", run: "DELETE FROM whatsapp_rate WHERE wa_id IN (SELECT wa_id FROM whatsapp_links WHERE company_id = $1)", action: "deleted", note: "rate counters of the company's linked numbers" },
  { store: "whatsapp_link_codes", count: "SELECT count(*) FROM whatsapp_link_codes WHERE company_id = $1", run: "DELETE FROM whatsapp_link_codes WHERE company_id = $1", action: "deleted" },
  { store: "whatsapp_links", count: "SELECT count(*) FROM whatsapp_links WHERE company_id = $1", run: "DELETE FROM whatsapp_links WHERE company_id = $1", action: "deleted", note: "phone numbers unlinked" },
  // Step 43: what the worker learned about this shop (memory first: it points at its candidate).
  // Step 45: the shop's QuickBooks connection (sealed tokens). Its books in QuickBooks are the shop's own and stay there.
  { store: "vendor_connections", count: "SELECT count(*) FROM vendor_connections WHERE company_id = $1", run: "DELETE FROM vendor_connections WHERE company_id = $1", action: "deleted", note: "the shop should also disconnect Ledger Desk in QuickBooks; its QuickBooks records are its own" },
  { store: "name_releases", count: "SELECT count(*) FROM name_releases WHERE company_id = $1", run: "DELETE FROM name_releases WHERE company_id = $1", action: "deleted" },
  { store: "dream_runs", count: "SELECT count(*) FROM dream_runs WHERE company_id = $1", run: "DELETE FROM dream_runs WHERE company_id = $1", action: "deleted" },
  { store: "memory", count: "SELECT count(*) FROM memory WHERE company_id = $1", run: "DELETE FROM memory WHERE company_id = $1", action: "deleted" },
  { store: "lesson_candidates", count: "SELECT count(*) FROM lesson_candidates WHERE company_id = $1", run: "DELETE FROM lesson_candidates WHERE company_id = $1", action: "deleted" },
  { store: "experience", count: "SELECT count(*) FROM experience WHERE company_id = $1", run: "DELETE FROM experience WHERE company_id = $1", action: "deleted" },
  // Step 40: AI-app connections to this shop (OAuth tokens and consents, tied to the shop by "referenceId").
  { store: "auth: AI-app tokens for this company", count: `SELECT (SELECT count(*) FROM "oauthAccessToken" WHERE "referenceId" = $1) + (SELECT count(*) FROM "oauthRefreshToken" WHERE "referenceId" = $1)`,
    run: `WITH a AS (DELETE FROM "oauthAccessToken" WHERE "referenceId" = $1) DELETE FROM "oauthRefreshToken" WHERE "referenceId" = $1`, action: "deleted", note: "the AI apps' connections stop working at once" },
  { store: "auth: AI-app consents for this company", count: `SELECT count(*) FROM "oauthConsent" WHERE "referenceId" = $1`, run: `DELETE FROM "oauthConsent" WHERE "referenceId" = $1`, action: "deleted" },
  // Better Auth: people who belong to no other company are deleted with their sessions and accounts (cascade).
  { store: "auth: users only in this company", count: `SELECT count(*) FROM "user" u WHERE EXISTS (SELECT 1 FROM member m WHERE m."userId" = u.id AND m."organizationId" = $1) AND NOT EXISTS (SELECT 1 FROM member m WHERE m."userId" = u.id AND m."organizationId" <> $1)`,
    run: `DELETE FROM "user" u WHERE EXISTS (SELECT 1 FROM member m WHERE m."userId" = u.id AND m."organizationId" = $1) AND NOT EXISTS (SELECT 1 FROM member m WHERE m."userId" = u.id AND m."organizationId" <> $1)`, action: "deleted", note: "with their sessions and sign-in accounts" },
  { store: "auth: SSO provider for this company", count: `SELECT count(*) FROM "ssoProvider" WHERE "organizationId" = $1`, run: `DELETE FROM "ssoProvider" WHERE "organizationId" = $1`, action: "deleted" },
  { store: "auth: organization, members, invitations", count: `SELECT count(*) FROM organization WHERE id = $1`, run: `DELETE FROM organization WHERE id = $1`, action: "deleted" },
];

const OUTSIDE: LineageRow[] = [
  { store: "Durable Objects: each member's conversation", action: "not_deletable_here", rowsBefore: null, rowsAfter: null, note: "held by Cloudflare: the script calls /admin/forget-conversations for each member when WORKER_URL and ADMIN_TOKEN are set; otherwise run it by hand" },
  { store: "Workflows: close and reminder history", action: "not_deletable_here", rowsBefore: null, rowsAfter: null, note: "Cloudflare keeps instance history for its retention period; ids hold the company id only" },
  { store: "Worker logs", action: "not_deletable_here", rowsBefore: null, rowsAfter: null, note: "hold company ids and correlation ids, never message text; expire on Cloudflare's schedule" },
  { store: "Groq (model provider)", action: "not_deletable_here", rowsBefore: null, rowsAfter: null, note: "governed by Groq's own data terms; nothing to call" },
  { store: "WhatsApp (Meta)", action: "not_deletable_here", rowsBefore: null, rowsAfter: null, note: "the owner's chat and Meta's copies stay under Meta's terms; the owner can delete the chat on the phone" },
];

const n = (r: { rows: any[] }) => Number(Object.values(r.rows[0] ?? { c: 0 })[0]);

/** Runs inside one transaction the caller opened as the database owner (Neon's owner role, or the test superuser). */
export async function deleteCompany(q: Query, companyId: string, requestId: string): Promise<LineageRow[]> {
  if (!/^[A-Za-z0-9_-]{3,80}$/.test(companyId)) throw new Error("not a company id");
  const out: LineageRow[] = [];
  const hadRecords = n(await q("SELECT count(*) FROM case_records WHERE company_id = $1", [companyId])) > 0;
  for (const p of PLAN) {
    const before = n(await q(p.count, [companyId]));
    if (p.run && before > 0) await q(p.run, [companyId]);
    const after = p.action === "kept" ? before : n(await q(p.after ?? p.count, [companyId]));
    out.push({ store: p.store, action: p.action, rowsBefore: before, rowsAfter: after, note: p.note });
  }
  if (hadRecords) {
    await q(`INSERT INTO matters (company_id, id, kind) VALUES ($1, 'erasure', 'erasure') ON CONFLICT DO NOTHING`, [companyId]);
    await q(`INSERT INTO case_records (company_id, id, matter_id, type, origin, body, valid_at, recorded_by)
             VALUES ($1, $2, 'erasure', 'decision', 'observed', $3::jsonb, clock_timestamp(), 'deletion-script') ON CONFLICT DO NOTHING`,
      [companyId, `erasure:${requestId}`, JSON.stringify({ erased: true, request: requestId })]);
  }
  out.push(...OUTSIDE);
  for (const r of out) {
    await q(`INSERT INTO deletion_lineage (request_id, company_id, store, action, rows_before, rows_after, note) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (request_id, store) DO NOTHING`,
      [requestId, companyId, r.store, r.action, r.rowsBefore, r.rowsAfter, r.note ?? null]);
  }
  const leftovers = out.filter((r) => (r.action === "deleted" || r.action === "erased") && r.rowsAfter !== 0);
  if (leftovers.length) throw new Error(`verification failed: ${leftovers.map((r) => r.store).join(", ")} still hold rows`); // rolls the whole deletion back
  return out;
}

/** Step 47: the stores a sandbox reset empties (the books and what was learned from them; never auth, audit or billing). */
const SANDBOX_STORES = new Set(["udhaar_movements", "customers", "udhaar_proposals", "door_replies", "door_decisions", "outbox", "processed_events",
  "owner_messages", "experience", "memory", "lesson_candidates", "name_releases", "dream_runs"]);

/** Empties a made-up SANDBOX company's books. Refused unless the company's slug starts with "sandbox-". */
export async function resetSandboxBooks(q: Query, companyId: string): Promise<number> {
  const org = (await q(`SELECT slug FROM organization WHERE id = $1`, [companyId])).rows[0];
  if (!org || !String(org.slug).startsWith("sandbox-")) throw new Error("not a sandbox company: refused");
  let removed = 0;
  for (const p of PLAN.filter((x) => SANDBOX_STORES.has(x.store) && x.run)) {
    removed += n(await q(p.count, [companyId]));
    await q(p.run!, [companyId]);
  }
  return removed;
}

/** The members of a company, read BEFORE the deletion, so their conversations can be deleted afterwards. */
export async function membersOf(q: Query, companyId: string): Promise<string[]> {
  return (await q(`SELECT "userId" FROM member WHERE "organizationId" = $1`, [companyId])).rows.map((r) => r.userId);
}
