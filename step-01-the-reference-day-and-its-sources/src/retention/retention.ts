// Data retention (step 33). The founder's periods, 16 Dec 2026 (the co-founder's draft, which she accepted):
//   books (udhaar entries): kept while the shop is a customer; after it leaves, step 30's deletion (her "40a").
//     How long the books must be kept by law is for an accountant or tax adviser to confirm.
//   AI conversations: 90 days without a message, then the conversation deletes itself.
//   queued messages (list, reminders): 30 days after they were sent.
//   audit log: 1 year.   feedback: 1 year.
// The Postgres deletions are one database function with the periods fixed in it (migrations/015).
import type { TenantDb } from "../db/types.ts";
import type { AuditLog } from "../audit/audit.ts";

export const CONVERSATION_IDLE_DAYS = 90;
const DAY_MS = 86_400_000;

export function conversationExpired(lastActiveMs: number | undefined, nowMs: number): boolean {
  return lastActiveMs !== undefined && nowMs - lastActiveMs >= CONVERSATION_IDLE_DAYS * DAY_MS;
}
export const conversationExpiresAt = (lastActiveMs: number) => lastActiveMs + CONVERSATION_IDLE_DAYS * DAY_MS;

export type RetentionResult = { owner_messages: number; audit_log: number; feedback_items: number };

export async function runRetention(deps: { db: TenantDb; audit: Pick<AuditLog, "record"> }, p: { companyId: string; now: Date }): Promise<RetentionResult> {
  const r = await deps.db.withTenant(p.companyId, async (q) => (await q("SELECT retention_purge($1) AS r", [p.now.toISOString()])).rows[0].r as RetentionResult);
  await deps.audit.record({ companyId: p.companyId, actor: "system:retention" }, "admin_action", { job: "retention", ...r });
  return r;
}
