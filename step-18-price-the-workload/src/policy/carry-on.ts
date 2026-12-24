// Step 11: finishing what the owner already approved, after a crash or a lost answer. It can't approve anything: it reads
// approvals and asks authorize.ts, so the scheduled tick may use it.
import type { TenantDb } from "../db/types.ts";
import { principalOf } from "../identity/principals.ts";
import type { InboxRole } from "../inbox/views.ts";
import { activeStops, lostSince } from "../stops/stops.ts";
import { mayApprove, ROLE_MATRIX } from "./matrix.ts";
import { actionRow, approvalRow, authorize, resolve, type ActionRow, type ApprovalRow, type Outcome, type PolicyDeps } from "./authorize.ts";

export const approvalsOf = (d: Pick<PolicyDeps, "db">, tenant: string): Promise<ApprovalRow[]> => d.db.withTenant(tenant, async (q) => (await q(`SELECT * FROM approvals ORDER BY seq`)).rows.map(approvalRow));
export const actionsOf = (d: Pick<PolicyDeps, "db">, tenant: string, taskId?: string, revision?: number): Promise<ActionRow[]> =>
  d.db.withTenant(tenant, async (q) => (await q(`SELECT * FROM authorised_actions WHERE ($1::text IS NULL OR (task_id = $1 AND revision = $2 AND status NOT IN ('refused', 'cancelled'))) ORDER BY authorised_at, action DESC`, [taskId ?? null, revision ?? null])).rows.map(actionRow));

/**
 * After a crash or a lost answer: settle what is unknown from its receipt, then do what she approved and the worker had
 * not started. An approval that no longer holds is told to her, once, and never used.
 */
export async function carryOn(d: PolicyDeps, tenant: string): Promise<{ done: number; asked: number; unknown: number }> {
  const out = { done: 0, asked: 0, unknown: 0 };
  const tell = async (key: string, taskId: string, revision: number, kind: "follow-up" | "stopped", text: string) =>
    d.records.addInboxEntry(tenant, { actionKey: key, taskId, revision, kind, text, deliverAt: d.now() });
  const count = async (key: string, taskId: string, revision: number, action: string, o: Outcome) => {
    if (o.ok) {
      out.done++;
      await tell(`${key}:done`, taskId, revision, "follow-up", `Done, as you approved: ${action}. Receipt ${o.receipt.receipt_id}.`);
    } else if (o.status === "unknown" || o.status === "in-progress") out.unknown++;
    else {
      out.asked++;
      await tell(`${key}:asked-again`, taskId, revision, "stopped", `I haven't done "${action}": ${o.reason}. Open the item to decide again.`);
    }
    return o.ok;
  };
  const stopped = new Set<string>();
  for (const a of (await actionsOf(d, tenant)).filter((x) => x.status === "acting" || x.status === "unknown")) {
    if (!(await count(a.id, a.taskId, a.revision, a.action, await resolve(d, tenant, a)))) stopped.add(a.taskId);
  }
  // An action that was refused, cancelled or answered wrongly stops the ones approved with it, now and on every later tick.
  const failed = (await d.db.withTenant(tenant, async (q) => (await q(`SELECT * FROM authorised_actions WHERE status IN ('refused', 'cancelled', 'mismatch')`)).rows.map(actionRow)));
  const waiting = (await approvalsOf(d, tenant)).filter((a) => !a.usedAt && !a.closedAt && !failed.some((f) => f.taskId === a.taskId && Date.parse(f.triedAt) >= Date.parse(a.approvedAt)) && Date.parse(a.approvedAt) > Date.parse(d.now()) - 24 * 3600_000);
  for (const a of waiting) {
    if (stopped.has(a.taskId)) continue;
    const told = (await d.records.inbox(tenant)).some((e) => e.actionKey === `${a.id}:asked-again`);
    if (told) continue;
    const o = await authorize(d, { tenant, person: null, duty: a.duty, task: a.taskId, action: a.action, parameters: a.params, revision: a.revision, option: a.option });
    if (!(await count(a.id, a.taskId, a.revision, a.action, o))) stopped.add(a.taskId);
  }
  return out;
}

/**
 * Step 13: is the approval behind an action that is under way still good, right now? A browser visit takes minutes and may
 * wait for a person, so this is asked again just before the click. Returns the reason if not. It can't approve anything.
 */
export async function stillApproved(db: TenantDb, tenant: string, actionKey: string, now: string, roleOf: (companyId: string, userId: string) => Promise<InboxRole | undefined>): Promise<string | undefined> {
  const a = (await db.withTenant(tenant, async (q) => (await q(
    `SELECT a.*, p.approved_by, p.approved_at, p.expires_at AS approval_ends, t.status AS task_status, t.current_revision FROM authorised_actions a
     JOIN approvals p ON p.id = a.approval_id AND p.hash = a.hash AND p.action = a.action JOIN tasks t ON t.id = a.task_id
     WHERE a.action_key = $1 AND a.status IN ('acting', 'unknown')`, [actionKey])).rows[0]));
  if (!a) return "there is no approved action for this";
  if ((await principalOf(db, tenant))?.status !== "on") return "I am switched off at this company";
  if (a.task_status !== "open" || a.current_revision !== a.revision) return "the options changed since you approved";
  if (Date.parse(a.approval_ends) <= Date.parse(now)) return "your approval ended while I waited, so I need it again";
  if (lostSince(await activeStops(db, tenant, now), a.approved_by, new Date(a.approved_at).toISOString())) return "the person who approved this lost that right afterwards";
  const may = mayApprove(ROLE_MATRIX, a.duty, a.action, await roleOf(tenant, a.approved_by));
  return may.ok ? undefined : may.reason;
}
