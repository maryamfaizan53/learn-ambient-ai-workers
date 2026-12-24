// Step 10: what the worker did, one row per consequential action, written in the transaction of the action's effect and
// never changed. The actor is read from the company's principal inside that transaction, so no caller, event or model
// can name another; with no principal, or one that is switched off, the action itself is rolled back.
import type { Query, TenantDb } from "../db/types.ts";
import { principalTx } from "./principals.ts";
import { spentOnTx } from "./spending.ts";

export type Action = "open-task" | "revise-task" | "close-task" | "draft" | "alert" | "brief" | "keep-for-brief" | "stop" | "send-email" | "send-supplier-reply" | "change-payment-run" | "submit-remittance-advice" | "quarantine";
export type Activity = { actionKey: string; action: Action; duty: string; taskId: string | null; revision: number | null; sourceId: string | null; approval: string | null; spendKey: string | null; detail: string };
export type ActivityRow = Activity & { principalId: string; costUsd: number; at: string };

export class NoPrincipal extends Error {}

/** Records an action. False if it was already recorded (a retry). */
export async function actTx(q: Query, a: Omit<Activity, "approval" | "spendKey" | "sourceId"> & Partial<Activity>, at: string): Promise<boolean> {
  const p = await principalTx(q);
  if (!p) throw new NoPrincipal("the worker has no principal at this company, so it may not act");
  if (p.status !== "on") throw new NoPrincipal("the worker is switched off at this company");
  // The cost since this task's last action, so a task's rows add up to what the meter says it cost.
  let cost = 0;
  if (a.spendKey) {
    const before = Number((await q(`SELECT COALESCE(sum(cost_usd), 0) AS c FROM activity_records WHERE spend_key = $1`, [a.spendKey])).rows[0].c);
    cost = Math.max(0, (await spentOnTx(q, a.spendKey)) - before);
  }
  const r = await q(
    `INSERT INTO activity_records (org_id, action_key, principal_id, action, duty, task_id, revision, source_id, approval, spend_key, cost_usd, detail, at)
     VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT DO NOTHING RETURNING action_key`,
    [a.actionKey, p.id, a.action, a.duty, a.taskId, a.revision, a.sourceId ?? null, a.approval ?? null, a.spendKey ?? null, cost.toFixed(6), a.detail.slice(0, 500), at],
  );
  return r.rows.length === 1;
}

export async function activityOf(db: TenantDb, orgId: string, window?: { from: string; to: string }): Promise<ActivityRow[]> {
  return db.withTenant(orgId, async (q) =>
    (await q(`SELECT * FROM activity_records WHERE at >= $1 AND at < $2 ORDER BY at, seq`, [window?.from ?? "-infinity", window?.to ?? "infinity"])).rows.map((r) => ({
      actionKey: r.action_key, principalId: r.principal_id, action: r.action, duty: r.duty, taskId: r.task_id, revision: r.revision, sourceId: r.source_id, approval: r.approval,
      spendKey: r.spend_key, costUsd: Number(r.cost_usd), detail: r.detail, at: new Date(r.at).toISOString(),
    })),
  );
}
