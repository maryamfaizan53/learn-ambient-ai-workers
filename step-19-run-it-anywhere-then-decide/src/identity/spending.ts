// Step 10: the spending meter. Before a model call or a paid action leaves, the most it can cost is reserved against
// three limits: the task's, the duty's for the day and the company's for the month. A reservation that would pass one is
// refused, so nothing is spent past a limit; after the call the row is settled at its real cost. The check and the
// reservation are one transaction under a per-company lock, so two calls at once can't both take the last cent.
import type { Query, TenantDb } from "../db/types.ts";
import { local, zoned } from "../triggers/schedule.ts";
import { activeTx, limitTarget, spendingStop, stopTx } from "../stops/stops.ts";
import { principalTx } from "./principals.ts";

export type Spend = { id: string; companyId: string; duty: string; spendKey: string | null; kind: "model" | "service"; service: string; maxUsd: number; /** Step 18: the item whose monthly check this call uses. */ check?: string };
export type LimitStop = { scope: "task" | "duty" | "company" | "none" | "check"; key: string; limitUsd: number; spentUsd: number; maxUsd: number; duty: string; spendKey: string | null };
export type SpendRow = { id: string; duty: string; spendKey: string | null; kind: string; service: string; reservedUsd: number; costUsd: number | null; at: string };
export type Room = { ok: true } | { ok: false; stop: LimitStop };

export interface Meter {
  /** Reserves the most this call can cost, or says which limit it would pass. Nothing may leave without it. */
  reserve(s: Spend): Promise<Room>;
  /** What the call did cost. A call whose cost isn't known is left at its reserve. */
  settle(companyId: string, id: string, costUsd: number): Promise<void>;
  /** Is there room for this, without reserving it? */
  room(s: Omit<Spend, "id">): Promise<Room>;
  rows(companyId: string): Promise<SpendRow[]>;
}

/** A run stopped by a limit. The event waits; it is never dropped and never retried past the limit. */
export class SpendingStop extends Error {
  readonly stop: LimitStop;
  constructor(stop: LimitStop) {
    super(describeStop(stop));
    this.stop = stop;
  }
}

const usd = (n: number) => `$${n.toFixed(n < 0.1 ? 4 : 2)}`;
export function describeStop(s: LimitStop): string {
  if (s.scope === "check") return `no check of this month's allowance was taken for this work, so nothing was sent`;
  if (s.scope === "none") return `no worker principal at this company, so nothing may be spent`;
  const what = s.scope === "task" ? `the limit for one task` : s.scope === "duty" ? `the daily limit for ${s.duty}` : `this company's monthly limit`;
  return `stopped at ${what} (${usd(s.limitUsd)}): ${usd(s.spentUsd)} spent so far, and the next call could cost up to ${usd(s.maxUsd)}`;
}
/** A stop carried through a provider-style error message, and read back from one. */
export const stopMessage = (s: LimitStop) => `limit: ${JSON.stringify(s)}`;
/** The order of the keys doesn't matter: a stop read back from the database has another one than a fresh stop. */
export function stopFrom(message: string | undefined): LimitStop | undefined {
  const m = /limit: (\{[^{}]*\})/.exec((message ?? "").replace(/\\"/g, '"'));
  try {
    const s = m ? (JSON.parse(m[1]) as LimitStop) : undefined;
    return s && ["task", "duty", "company", "none", "check"].includes(s.scope) ? s : undefined;
  } catch {
    return undefined;
  }
}

/** The task an event's spending belongs to: the ID its task has, or would have. */
export const spendKeyOf = (sourceId: string) => sourceId.replace(/^[a-z]+-mail-/, "");

const n = (x: unknown) => Number(x ?? 0);
/** Sums are rounded to the millionth of a dollar the table keeps, so 0.1 + 0.2 never decides a limit. */
const round = (x: number) => Math.round(x * 1e6) / 1e6;

export function createNeonMeter(db: TenantDb, o: { now?: () => number; timeZone?: string; /** Step 18: duties whose model calls need one of the month's checks. */ checked?: readonly string[] } = {}): Meter {
  const now = o.now ?? Date.now;
  const tz = o.timeZone ?? "Asia/Karachi";
  const check = async (q: Query, s: Omit<Spend, "id">, at: number): Promise<Room> => {
    const no = (scope: LimitStop["scope"], key: string, limitUsd: number, spentUsd: number): Room => ({ ok: false, stop: { scope, key, limitUsd, spentUsd, maxUsd: s.maxUsd, duty: s.duty, spendKey: s.spendKey } });
    const p = await principalTx(q);
    if (!p) return no("none", s.companyId, 0, 0);
    // Step 18: the second lock on the allowance. A watching duty that took no check can't reach a model by any path.
    if ("id" in s && s.kind === "model" && o.checked?.includes(s.duty) && !(s.check && (await q(`SELECT 1 FROM allowance_uses WHERE item_key = $1`, [s.check])).rows.length)) return no("check", s.check ?? "no check", 0, 0);
    // Step 12: a limit that was reached holds until its period ends or the owner sets new ones, even for a smaller call.
    const held = spendingStop(await activeTx(q, new Date(at).toISOString()), s.duty, s.spendKey);
    if (held) return { ok: false, stop: { ...held, maxUsd: s.maxUsd } };
    const { date } = local(at, tz);
    const day = new Date(zoned(date, "00:00", tz)).toISOString();
    const month = new Date(zoned(`${date.slice(0, 7)}-01`, "00:00", tz)).toISOString();
    const sums = (await q(
      `SELECT COALESCE(sum(c) FILTER (WHERE spend_key = $1), 0) AS task, COALESCE(sum(c) FILTER (WHERE duty = $2 AND at >= $3), 0) AS duty, COALESCE(sum(c) FILTER (WHERE at >= $4), 0) AS month
       FROM (SELECT spend_key, duty, at, COALESCE(cost_usd, reserved_usd) AS c FROM spend_entries WHERE at >= $4 OR spend_key = $1) x`,
      [s.spendKey, s.duty, day, month],
    )).rows[0];
    // The owner's own budget for a duty (step 5) can only lower the limit, never raise it.
    const own = (await q(`SELECT v.spec->'budget'->>'usd_per_day' AS b FROM duties d JOIN duty_versions v ON v.duty_id = d.id AND v.version = d.current_version WHERE d.id = $1`, [s.duty])).rows[0]?.b;
    const dutyLimit = own == null ? p.limits.duty_day_usd : Math.min(p.limits.duty_day_usd, Number(own));
    if (s.spendKey !== null && round(n(sums.task) + s.maxUsd) > p.limits.task_usd) return no("task", s.spendKey, p.limits.task_usd, n(sums.task));
    if (round(n(sums.duty) + s.maxUsd) > dutyLimit) return no("duty", `${s.duty}:${date}`, dutyLimit, n(sums.duty));
    if (round(n(sums.month) + s.maxUsd) > p.limits.company_month_usd) return no("company", date.slice(0, 7), p.limits.company_month_usd, n(sums.month));
    return { ok: true };
  };
  return {
    reserve: (s) =>
      db.withTenant(s.companyId, async (q) => {
        await q(`SELECT pg_advisory_xact_lock(hashtext('spend:' || current_setting('app.company_id', true)))`);
        const at = now();
        // Kept to the table's millionth, rounded up, so the reserve is never below the most the call can cost.
        const r = await check(q, { ...s, maxUsd: Math.ceil(s.maxUsd * 1e6) / 1e6 }, at);
        if (!r.ok) {
          // The refusal and its stop record are one transaction: a restart finds it.
          if (r.stop.scope !== "none" && r.stop.scope !== "check") await stopTx(q, { scope: "spending", target: limitTarget(r.stop), duty: r.stop.scope === "company" ? null : s.duty, why: describeStop(r.stop), detail: r.stop, setBy: `worker:${s.companyId}`, at: new Date(at).toISOString(), until: periodEnd(r.stop.scope, at, tz) });
          return r;
        }
        await q(`INSERT INTO spend_entries (org_id, id, duty, spend_key, kind, service, reserved_usd, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7)`, [s.id, s.duty, s.spendKey, s.kind, s.service, (Math.ceil(s.maxUsd * 1e6) / 1e6).toFixed(6), new Date(at).toISOString()]);
        return r;
      }),
    settle: (companyId, id, cost) => db.withTenant(companyId, async (q) => { await q(`UPDATE spend_entries SET cost_usd = $2 WHERE id = $1 AND cost_usd IS NULL`, [id, cost.toFixed(6)]); }),
    room: (s) => db.withTenant(s.companyId, (q) => check(q, s, now())),
    rows: (companyId) =>
      db.withTenant(companyId, async (q) => (await q(`SELECT * FROM spend_entries ORDER BY at, id`)).rows.map((r) => ({ id: r.id, duty: r.duty, spendKey: r.spend_key, kind: r.kind, service: r.service, reservedUsd: n(r.reserved_usd), costUsd: r.cost_usd == null ? null : n(r.cost_usd), at: new Date(r.at).toISOString() }))),
  };
}

/** When a limit's period ends: the day's at midnight, the month's on the 1st, a task's never by itself. */
function periodEnd(scope: LimitStop["scope"], at: number, tz: string): string | null {
  const { date } = local(at, tz);
  const [y, m, d] = date.split("-").map(Number);
  const next = scope === "duty" ? new Date(Date.UTC(y, m - 1, d + 1)) : scope === "company" ? new Date(Date.UTC(y, m, 1)) : undefined;
  return next ? new Date(zoned(next.toISOString().slice(0, 10), "00:00", tz)).toISOString() : null;
}

/** Spent on one task so far, as the meter counts it. Inside a transaction. */
export async function spentOnTx(q: Query, spendKey: string): Promise<number> {
  return n((await q(`SELECT COALESCE(sum(COALESCE(cost_usd, reserved_usd)), 0) AS c FROM spend_entries WHERE spend_key = $1`, [spendKey])).rows[0].c);
}
