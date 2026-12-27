// Step 15, my design call: what crosses from one model to the next. The port calls this once it has chosen a model and
// before the request leaves. If this work last ran on another model, a checkpoint is written first: each open task's
// status, its options that code checked (what, which bill, which day) and the IDs of the sources behind them. Nothing the
// old model wrote crosses: no draft, no option name, no reason. Unused approvals end. She is told once per change.
import type { TenantDb } from "../db/types.ts";
import { pakistanDate, weekday } from "../money/index.ts";
import type { ModelRef } from "../models/port.ts";
import { endPermissionsTx } from "../policy/end-for-switch.ts";
import type { Records } from "../records/index.ts";
import { deliverAfterQuietHours } from "../triggers/quiet-hours.ts";

export type CarriedOption = { kind: string; invoice: string; date: string; submitBy?: string };
export type Carried = { task: string; revision: number; status: string; options: CarriedOption[]; sources: string[] };
export type Checkpoint = { route: string; seq: number; duty: string; from: ModelRef | null; to: ModelRef; work: Carried[]; approvalsEnded: number; at: string };

type Stored = CarriedOption & { figures?: Record<string, { sources: string[] }>; sources?: string[]; unchecked?: string[] };
/** Only what code checked: an option offered with something unchecked stays behind. */
export function carry(t: { id: string; currentRevision: number; status: string; latest: { options: unknown[] } }): Carried {
  const ok = (t.latest.options as Stored[]).filter((o) => !o.unchecked?.length);
  return {
    task: t.id, revision: t.currentRevision, status: t.status,
    options: ok.map((o) => ({ kind: o.kind, invoice: o.invoice, date: o.date, ...(o.submitBy ? { submitBy: o.submitBy } : {}) })),
    sources: [...new Set(ok.flatMap((o) => o.sources ?? Object.values(o.figures ?? {}).flatMap((f) => f.sources)))].sort(),
  };
}

const row = (r: any): Checkpoint => ({ route: r.route, seq: r.seq, duty: r.duty, from: r.from_ref, to: r.to_ref, work: r.work, approvalsEnded: r.approvals_ended, at: new Date(r.at).toISOString() });
export const checkpointsOf = (db: TenantDb, orgId: string) => db.withTenant(orgId, async (q) => (await q(`SELECT * FROM model_checkpoints ORDER BY at, route, seq`)).rows.map(row));

const same = (a: ModelRef | null | undefined, b: ModelRef) => !!a && a.provider === b.provider && a.modelId === b.modelId;
const named = (r: ModelRef) => `${r.modelId} at ${r.provider}`;
const said = (o: CarriedOption) => `${o.kind === "pay_on" ? "pay" : "ask the supplier about"} ${o.invoice} on ${weekday(o.date)} ${o.date}`;

export function changeText(duty: string, from: ModelRef, to: ModelRef, work: Carried[]): string {
  const open = work.length
    ? work.map((w) => `${w.task} (revision ${w.revision}): ${w.options.map(said).join("; ") || "no option"}; checked against ${w.sources.join(", ") || "no source"}`).join(". ")
    : "nothing";
  return `Another model now does the work of "${duty}": ${named(to)}, before it was ${named(from)}. Still open: ${open}. The new model got only this checked information. I took no action: nothing was paid or sent. An approval you gave before this change no longer counts, so I will ask you again.`;
}

export type CheckpointDeps = { db: TenantDb; records: Records; now(): string };
/** Returns the checkpoint it wrote, or undefined when this work already ran on this model. */
export async function checkpoint(d: CheckpointDeps, tag: { companyId: string; duty: string; spendDuty?: string }, to: ModelRef): Promise<Checkpoint | undefined> {
  const duty = tag.spendDuty ?? tag.duty;
  const latest = () => d.db.withTenant(tag.companyId, async (q) => (await q(`SELECT * FROM model_checkpoints WHERE route = $1 ORDER BY seq DESC LIMIT 1`, [tag.duty])).rows.map(row)[0]);
  const last = await latest();
  if (same(last?.to, to)) return undefined;
  const at = d.now();
  const work = last ? (await d.records.openTasks(tag.companyId)).filter((t) => t.duty === duty).map(carry) : [];
  const seq = (last?.seq ?? 0) + 1;
  // Usually two kinds of work of one duty that move together make one notice; the second one makes its own only when it
  // ends something she approved in between.
  const between = last ? await d.db.withTenant(tag.companyId, async (q) => (await q(`SELECT 1 FROM approvals WHERE duty = $1 AND used_at IS NULL AND closed_at IS NULL AND expires_at > $2 UNION ALL SELECT 1 FROM standing_grants WHERE duty = $1 AND revoked_at IS NULL AND expires_at > $2 LIMIT 1`, [duty, at])).rows.length > 0) : false;
  // Her notice first, under a key a retry repeats: a crash after it writes the checkpoint next time and tells her nothing
  // twice.
  if (last) {
    await d.records.addInboxEntry(tag.companyId, {
      actionKey: `model-change:${duty}:${last.to.provider}/${last.to.modelId}>${to.provider}/${to.modelId}:${pakistanDate(at)}:${seq}${between ? `:${tag.duty}` : ""}`,
      taskId: null, revision: null, kind: "follow-up", text: changeText(duty, last.to, to, work), deliverAt: deliverAfterQuietHours(at, { from: "22:00", to: "07:00" }, false),
    }, { duty, spendKey: "" });
  }
  return d.db.withTenant(tag.companyId, async (q) => {
    await q(`SELECT pg_advisory_xact_lock(hashtext('model:' || current_setting('app.company_id', true) || $1))`, [tag.duty]);
    const now = (await q(`SELECT to_ref, seq FROM model_checkpoints WHERE route = $1 ORDER BY seq DESC LIMIT 1`, [tag.duty])).rows[0];
    if ((now?.seq ?? 0) !== (last?.seq ?? 0)) {
      if (same(now?.to_ref, to)) return undefined; // another request just wrote it
      throw new Error("this work's model changed while I was changing it"); // refused, not sent: the event is tried again
    }
    const ended = last ? await endPermissionsTx(q, duty, at) : 0;
    const r = await q(
      `INSERT INTO model_checkpoints (org_id, route, seq, duty, from_ref, to_ref, work, approvals_ended, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [tag.duty, seq, duty, last ? JSON.stringify(last.to) : null, JSON.stringify(to), JSON.stringify(work), ended, at],
    );
    return row(r.rows[0]);
  });
}
