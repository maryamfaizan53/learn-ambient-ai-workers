// Step 11: the only gate before a consequential action, and the only caller of the sandbox's actions. It denies unless
// everything holds at the moment of acting: a known action, a role that may approve it now, the worker switched on, an
// active duty, the task still open on this revision, the option still passing its checks, and an exact approval (or a
// standing grant) whose hash matches the parameters and the sources as they are now.
//
// Using an approval is one transaction: the approval is marked used and the action it authorised is recorded together.
// Only then is the sandbox called. An answer that doesn't come back is "unknown", never success: the receipt is read
// before anything is tried again, and the sandbox acts once per action key whatever happens.
import type { Query, TenantDb } from "../db/types.ts";
import type { DutyStore } from "../duties/store.ts";
import { actTx } from "../identity/activity.ts";
import { principalOf } from "../identity/principals.ts";
import type { InboxRole } from "../inbox/views.ts";
import type { Records } from "../records/index.ts";
import { canonical, changedSince, isAction, Params, prepare, revisionHash, type ActionName, type PrepareDeps, type Prepared, type SourceVersions } from "./actions.ts";
import { mayApprove, ROLE_MATRIX, type Matrix } from "./matrix.ts";
import type { ActionsClient, Receipt } from "./sandbox.ts";
import { activeStops, lostSince, whyStopped } from "../stops/stops.ts";
import { STANDING_RULE, type StandingRule } from "./standing.ts";

export type PolicyDeps = PrepareDeps & {
  db: TenantDb;
  records: Records;
  duties: DutyStore;
  actions: ActionsClient;
  /** The person's role now, from the database: read again at the moment of acting. */
  roleOf(companyId: string, userId: string): Promise<InboxRole | undefined>;
  matrix?: Matrix;
  standing?: StandingRule;
  /** Tests only: crash at a point, to prove the retry. */
  crashAt?: "inside-the-transaction" | "after-the-transaction";
};

/** Nobody else is acting on a row this old: the call has long timed out. */
export const LEASE_MS = 2 * 60_000;

export type Request = { tenant: string; person: { userId: string } | null; duty: string; task: string; action: string; parameters: unknown; revision: number; option: string };
export type Outcome =
  | { ok: true; receipt: Receipt; already: boolean }
  | { ok: false; status: "denied" | "refused" | "unknown" | "mismatch" | "in-progress"; reason: string };

export type ApprovalRow = { id: string; duty: string; taskId: string; revision: number; option: string; action: string; params: Record<string, unknown>; sources: SourceVersions; hash: string; approvedBy: string; approvedAt: string; expiresAt: string; usedAt: string | null; closedAt: string | null };
export type ActionRow = { id: string; actionKey: string; approvalId: string | null; grantId: string | null; duty: string; taskId: string; revision: number; option: string; action: ActionName; params: Record<string, unknown>; hash: string; status: "acting" | "done" | "unknown" | "refused" | "cancelled" | "mismatch"; receipt: Receipt | null; note: string | null; triedAt: string };

const iso = (x: unknown) => (x === null || x === undefined ? null : new Date(x as string).toISOString());
export const approvalRow = (r: any): ApprovalRow => ({ id: r.id, duty: r.duty, taskId: r.task_id, revision: r.revision, option: r.option_id, action: r.action, params: r.params, sources: r.sources, hash: r.hash, approvedBy: r.approved_by, approvedAt: iso(r.approved_at)!, expiresAt: iso(r.expires_at)!, usedAt: iso(r.used_at), closedAt: iso(r.closed_at) });
export const actionRow = (r: any): ActionRow => ({ id: r.id, actionKey: r.action_key, approvalId: r.approval_id, grantId: r.grant_id, duty: r.duty, taskId: r.task_id, revision: r.revision, option: r.option_id, action: r.action, params: r.params, hash: r.hash, status: r.status, receipt: r.receipt, note: r.note, triedAt: iso(r.tried_at)! });

/** One action of each kind per revision of a task, whoever asks and however often. */
export const actionKeyOf = (r: Pick<Request, "duty" | "task" | "revision" | "action">) => `${r.duty}:${r.task}:r${r.revision}:${r.action}`;

class Lost extends Error {}

export async function authorize(d: PolicyDeps, r: Request): Promise<Outcome> {
  const deny = (reason: string): Outcome => ({ ok: false, status: "denied", reason });
  const matrix = d.matrix ?? ROLE_MATRIX;
  if (!isAction(r.action)) return deny(`"${r.action}" isn't an action I have`);
  const params = Params[r.action].safeParse(r.parameters);
  if (!params.success) return deny(`the parameters of "${r.action}" aren't complete`);
  // Someone is asking: they need the permission themselves, now. Nobody is asking (a retry): the approver needs it, below.
  const person = r.person ? await d.roleOf(r.tenant, r.person.userId) : undefined;
  const may = mayApprove(matrix, r.duty, r.action, r.person ? person : "owner");
  if (!may.ok) return deny(may.reason);

  // Step 12: what is stopped is read first, from the database, on every action.
  const stops = await activeStops(d.db, r.tenant, d.now());
  const key = actionKeyOf(r);
  const live = await d.db.withTenant(r.tenant, async (q) => (await q(`SELECT * FROM authorised_actions WHERE action_key = $1 AND status NOT IN ('refused', 'cancelled')`, [key])).rows[0]);
  if (live) return resolve(d, r.tenant, actionRow(live));

  const now = await standing(d, r, params.data as Record<string, unknown>);
  if (!now.ok) return deny(now.reason);
  const hash = now.prepared.hash;

  const approvals = await d.db.withTenant(r.tenant, async (q) => (await q(`SELECT * FROM approvals WHERE task_id = $1 AND duty = $2 ORDER BY seq DESC`, [r.task, r.duty])).rows.map(approvalRow));
  const usable = approvals.find((a) => a.hash === hash && a.action === r.action && !a.usedAt && !a.closedAt && Date.parse(a.expiresAt) > Date.parse(d.now()));
  if (usable && lostSince(stops, usable.approvedBy, usable.approvedAt)) return deny("the person who approved this lost that right afterwards, so I need a new approval");
  let by: { approval: ApprovalRow } | { grant: string } | undefined;
  if (usable) {
    const still = mayApprove(matrix, r.duty, r.action, await d.roleOf(r.tenant, usable.approvedBy));
    if (!still.ok) return deny(`the approval no longer counts: ${still.reason}`);
    by = { approval: usable };
  } else {
    const g = await grantFor(d, r, now.prepared.amountPkr);
    if (g) by = { grant: g };
  }
  if (!by) return deny(whyNot(approvals, r, hash, now.prepared, d.now()));

  const id = `act-${crypto.randomUUID()}`;
  const at = d.now();
  try {
    await d.db.withTenant(r.tenant, async (q) => {
      const t = (await q(`SELECT status, current_revision FROM tasks WHERE id = $1 FOR UPDATE`, [r.task])).rows[0];
      if (!t || t.status !== "open" || t.current_revision !== r.revision) throw new Lost("the task changed while I was checking");
      if ("approval" in by) {
        const used = await q(`UPDATE approvals SET used_at = $2 WHERE id = $1 AND used_at IS NULL AND closed_at IS NULL AND expires_at > $2 RETURNING id`, [by.approval.id, at]);
        if (!used.rows.length) throw new Lost("that approval was just used");
      } else await stillGranted(d, q, by.grant, at);
      if (d.crashAt === "inside-the-transaction") throw new Error("crashed inside the transaction");
      const made = await q(
        `INSERT INTO authorised_actions (org_id, id, action_key, approval_id, grant_id, duty, task_id, revision, option_id, action, params, hash, authorised_at, tried_at)
         VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $12) ON CONFLICT DO NOTHING RETURNING id`,
        [id, key, "approval" in by ? by.approval.id : null, "grant" in by ? by.grant : null, r.duty, r.task, r.revision, r.option, r.action, JSON.stringify(params.data), hash, at],
      );
      if (!made.rows.length) throw new Lost("this action is already under way");
      await actTx(q, { actionKey: `authorised:${id}`, action: r.action as ActionName, duty: r.duty, taskId: r.task, revision: r.revision, spendKey: r.task, approval: "approval" in by ? by.approval.id : by.grant, detail: now.prepared.say }, at);
    });
  } catch (e) {
    if (!(e instanceof Lost)) throw e;
    const row = await d.db.withTenant(r.tenant, async (q) => (await q(`SELECT * FROM authorised_actions WHERE action_key = $1 AND status NOT IN ('refused', 'cancelled')`, [key])).rows[0]);
    return row ? resolve(d, r.tenant, actionRow(row)) : deny(e.message);
  }
  if (d.crashAt === "after-the-transaction") throw new Error("crashed after the transaction");
  return attempt(d, r.tenant, (await rowOf(d, r.tenant, id))!, false);
}

/** Everything about the request that must hold now, whoever approved it. Reads the sources again. */
async function standing(d: PolicyDeps, r: Pick<Request, "tenant" | "duty" | "task" | "revision" | "option" | "action">, params: Record<string, unknown>): Promise<{ ok: true; prepared: Prepared } | { ok: false; reason: string }> {
  const no = (reason: string) => ({ ok: false as const, reason });
  const stopped = whyStopped(await activeStops(d.db, r.tenant, d.now()), r.duty, r.task);
  if (stopped) return no(stopped);
  const p = await principalOf(d.db, r.tenant);
  if (!p || p.status !== "on") return no("the worker is switched off at this company");
  const duty = await d.duties.get(r.tenant, r.duty);
  if (!duty || duty.status !== "active") return no(`the duty "${r.duty}" isn't active`);
  const t = await d.records.task(r.tenant, r.task);
  if (!t || t.duty !== r.duty || t.status !== "open") return no("that task isn't open");
  if (t.currentRevision !== r.revision) return no(`the options changed (now revision ${t.currentRevision}), so I need your approval again`);
  const now = await prepare(d, p, t, await d.records.drafts(r.tenant, r.task), r.option);
  if (!now.ok) return no(now.reason);
  const same = now.actions.find((a) => a.action === r.action);
  if (!same) return no(`this option doesn't need "${r.action}"`);
  // The parameters asked for, over the sources as they are now. Any other byte is another hash.
  if (canonical(same.params) !== canonical(params)) return no("that isn't what the task says now, so I need your approval again");
  const hash = await revisionHash({ tenant: r.tenant, duty: r.duty, task: r.task, revision: r.revision, option: r.option, action: r.action, params, sources: same.sources });
  return { ok: true, prepared: { ...same, hash } };
}

/** Why no approval fits, in words she can act on. */
function whyNot(all: ApprovalRow[], r: Request, hash: string, now: Prepared, at: string): string {
  const mine = all.filter((a) => a.action === r.action && a.option === r.option);
  const exact = mine.find((a) => a.hash === hash);
  if (exact?.usedAt) return "that approval was already used, and one approval is for one action";
  if (exact?.closedAt && Date.parse(exact.closedAt) < Date.parse(exact.expiresAt)) return "you took that approval back";
  if (exact) return `your approval ended at ${exact.expiresAt} (it is now ${at}), so I need it again`;
  const same = mine.find((a) => a.revision === r.revision && canonical(a.params) === canonical(now.params));
  if (same) return `something changed since you approved: ${changedSince(same.sources, now.sources).join(", ")}. I did nothing; please look again`;
  if (mine.length) return "you approved something else (another text, amount or revision), so I need your approval again";
  return "you haven't approved this";
}

/** An active grant that covers this action, within the founder's rule and its own limits. */
async function grantFor(d: PolicyDeps, r: Request, amountPkr: number): Promise<string | undefined> {
  const rule = d.standing ?? STANDING_RULE;
  const limit = rule.status === "decided" && isAction(r.action) ? rule.allowed[r.action] : undefined;
  if (!limit || amountPkr > limit.max_amount_pkr) return undefined;
  const g = await d.db.withTenant(r.tenant, async (q) => (await q(
    `SELECT id, granted_by, granted_at FROM standing_grants WHERE duty = $1 AND action = $2 AND revoked_at IS NULL AND expires_at > $3 AND max_amount_pkr >= $4 ORDER BY granted_at DESC LIMIT 1`, [r.duty, r.action, d.now(), amountPkr])).rows[0]);
  if (!g || lostSince(await activeStops(d.db, r.tenant, d.now()), g.granted_by, new Date(g.granted_at).toISOString())) return undefined;
  return mayApprove(d.matrix ?? ROLE_MATRIX, r.duty, r.action, await d.roleOf(r.tenant, g.granted_by)).ok ? (g.id as string) : undefined;
}

/** Inside the transaction, with the grant locked: not revoked, not ended, and still under its number for the day. */
async function stillGranted(d: PolicyDeps, q: Query, id: string, at: string) {
  const g = (await q(`SELECT * FROM standing_grants WHERE id = $1 AND revoked_at IS NULL AND expires_at > $2 FOR UPDATE`, [id, at])).rows[0];
  if (!g) throw new Lost("the standing permission just ended");
  const used = Number((await q(`SELECT count(*) AS n FROM authorised_actions WHERE grant_id = $1 AND authorised_at > $2::timestamptz - interval '24 hours' AND status NOT IN ('refused', 'cancelled')`, [id, at])).rows[0].n);
  const limit = (d.standing ?? STANDING_RULE).allowed[g.action as ActionName];
  if (!limit || used >= Math.min(g.max_per_day, limit.max_per_day)) throw new Lost("the standing permission has reached its number for the day, so I need your approval");
}

const rowOf = (d: PolicyDeps, tenant: string, id: string) =>
  d.db.withTenant(tenant, async (q) => { const x = (await q(`SELECT * FROM authorised_actions WHERE id = $1`, [id])).rows[0]; return x ? actionRow(x) : undefined; });
const settle = (d: PolicyDeps, tenant: string, id: string, status: ActionRow["status"], receipt: Receipt | null, note: string | null) =>
  d.db.withTenant(tenant, async (q) => { await q(`UPDATE authorised_actions SET status = $2, receipt = $3, note = $4 WHERE id = $1`, [id, status, receipt ? JSON.stringify(receipt) : null, note]); });

/** The receipt must say exactly what was authorised. Anything else is told, never counted as done and never repeated. */
async function verify(d: PolicyDeps, tenant: string, a: ActionRow, receipt: Receipt, already: boolean): Promise<Outcome> {
  const same = receipt.tenant === tenant && receipt.action_key === a.actionKey && receipt.action === a.action && canonical(receipt.params) === canonical(a.params);
  if (!same) {
    const reason = "the receipt doesn't match what was approved; please check it yourself, I won't repeat it";
    await settle(d, tenant, a.id, "mismatch", receipt, reason);
    return { ok: false, status: "mismatch", reason };
  }
  await settle(d, tenant, a.id, "done", receipt, null);
  return { ok: true, receipt, already };
}

/** Calls the sandbox for an action that is recorded, once. */
async function attempt(d: PolicyDeps, tenant: string, a: ActionRow, already: boolean): Promise<Outcome> {
  let r: Awaited<ReturnType<ActionsClient["perform"]>>;
  try {
    r = await d.actions.perform(a.action, { action_key: a.actionKey, as_of: d.now(), params: a.params });
  } catch (e) {
    await settle(d, tenant, a.id, "unknown", null, e instanceof Error ? e.name : "error");
    return { ok: false, status: "unknown", reason: "I got no clear answer, so I don't know yet if it happened. I'll read the receipt before I try anything again" };
  }
  if ("refused" in r) {
    await settle(d, tenant, a.id, "refused", null, r.refused);
    return { ok: false, status: "refused", reason: `it was refused and nothing happened: ${r.refused}` };
  }
  return verify(d, tenant, a, r.receipt, already);
}

/** An action that already has a record: its receipt if it is done; otherwise read the sandbox before anything else. */
export async function resolve(d: PolicyDeps, tenant: string, a: ActionRow): Promise<Outcome> {
  if (a.status === "done") return { ok: true, receipt: a.receipt!, already: true };
  if (a.status === "mismatch") return { ok: false, status: "mismatch", reason: a.note ?? "the receipt doesn't match" };
  if (a.status === "acting" && Date.parse(d.now()) - Date.parse(a.triedAt) < LEASE_MS) return { ok: false, status: "in-progress", reason: "it is being done right now" };
  let receipt: Receipt | undefined;
  try {
    receipt = await d.actions.receipt(a.actionKey);
  } catch {
    return { ok: false, status: "unknown", reason: "I still can't read whether it happened, so I haven't tried again" };
  }
  if (receipt) return verify(d, tenant, a, receipt, true);
  // It never happened. Everything must still hold before it is tried again; if not, she is asked again.
  const cancel = async (reason: string): Promise<Outcome> => {
    await settle(d, tenant, a.id, "cancelled", null, reason);
    return { ok: false, status: "denied", reason: `it hadn't happened, and ${reason}` };
  };
  const now = await standing(d, { tenant, duty: a.duty, task: a.taskId, revision: a.revision, option: a.option, action: a.action }, a.params);
  if (!now.ok) return cancel(now.reason);
  if (now.prepared.hash !== a.hash) return cancel("something changed since you approved, so I need your approval again");
  const by = await d.db.withTenant(tenant, async (q) => (a.approvalId
    ? (await q(`SELECT approved_by AS who, approved_at AS since, expires_at > $2 AS good FROM approvals WHERE id = $1`, [a.approvalId, d.now()]))
    : (await q(`SELECT granted_by AS who, granted_at AS since, (expires_at > $2 AND revoked_at IS NULL) AS good FROM standing_grants WHERE id = $1`, [a.grantId, d.now()]))).rows[0]);
  if (by && lostSince(await activeStops(d.db, tenant, d.now()), by.who, new Date(by.since).toISOString())) return cancel("the person who approved it lost that right afterwards, so I need a new approval");
  if (!by?.good) return cancel("the approval has ended, so I need it again");
  if (!mayApprove(d.matrix ?? ROLE_MATRIX, a.duty, a.action, await d.roleOf(tenant, by.who)).ok) return cancel("the person who approved it may no longer do so");
  // One retry at a time: whoever moves tried_at makes the call.
  const mine = await d.db.withTenant(tenant, async (q) => (await q(`UPDATE authorised_actions SET status = 'acting', tried_at = $2 WHERE id = $1 AND status = $3 AND date_trunc('milliseconds', tried_at) = $4 RETURNING id`, [a.id, d.now(), a.status, a.triedAt])).rows.length > 0);
  if (!mine) return { ok: false, status: "in-progress", reason: "it is being done right now" };
  return attempt(d, tenant, a, false);
}
