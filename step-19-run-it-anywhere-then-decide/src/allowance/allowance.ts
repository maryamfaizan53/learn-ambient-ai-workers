// Step 18: the month's allowance, enforced by code. Before a model may be asked about an item, the item takes one check. The
// count and the row are one transaction under a per-company lock, so two events at once can't both take the last check, and
// an item that is tried again is not counted again. At 80 percent the owner is told once. At 100 percent an item that isn't
// urgent waits, and she is told once; an urgent one goes on, and its row says why.
import { paidCheck, type Account } from "../billing/billing.ts";
import type { Query, TenantDb } from "../db/types.ts";
import { pakistanDate } from "../money/index.ts";
import type { InboxEntry } from "../records/index.ts";
import { answersForTheWorker, type Who } from "../switch/policy.ts";
import { deliverAfterQuietHours } from "../triggers/quiet-hours.ts";
import { KIND_WORDS, LIMIT_MESSAGE, MONITORING, warnMessage, type Kind } from "./plan.ts";

export type Item = { key: string; kind: Kind; about: string; /** Why code says this can't wait, if it does. */ urgent?: string };
export type Taken = { ok: true; used: number; limit: number; over: boolean } | { ok: false; reason: "limit" | "no-add-on"; used: number; limit: number };
export type Status = { period: string; hasAddOn: boolean; used: Record<Kind, number>; limit: Record<Kind, number>; over: number; extras: { id: string; feePkr: string; approvedBy: string; at: string }[] };

export class AllowanceStop extends Error {
  readonly kind: Kind;
  readonly reason: "limit" | "no-add-on";
  readonly period: string;
  readonly used: number;
  readonly limit: number;
  constructor(kind: Kind, period: string, t: Taken & { ok: false }) {
    super(t.reason === "limit" ? `this month's ${KIND_WORDS[kind]} are used up (${t.used} of ${t.limit}), and code found nothing urgent in it` : "monitoring isn't in this shop's plan");
    this.kind = kind;
    this.reason = t.reason;
    this.period = period;
    this.used = t.used;
    this.limit = t.limit;
  }
}

export const periodOf = (now: string) => pakistanDate(now).slice(0, 7);
const lock = (q: Query) => q(`SELECT pg_advisory_xact_lock(hashtext('allowance:' || current_setting('app.company_id', true)))`);
const EVENING = { from: "22:00", to: "07:00" };

/** What this company may use in a month: its own newest row, or the plan's numbers, plus what the owner approved. */
async function limitsTx(q: Query, period: string): Promise<Record<Kind, number>> {
  const own = (await q(`SELECT monitoring, email FROM customer_allowances ORDER BY seq DESC LIMIT 1`)).rows[0] ?? MONITORING.monthly;
  const more = (await q(`SELECT COALESCE(sum(monitoring), 0) AS m, COALESCE(sum(email), 0) AS e FROM allowance_extras WHERE period = $1`, [period])).rows[0];
  return { monitoring: Number(own.monitoring) + Number(more.m), email: Number(own.email) + Number(more.e) };
}
async function usedTx(q: Query, period: string): Promise<Record<Kind, number>> {
  const r = (await q(`SELECT count(*) FILTER (WHERE kind = 'monitoring') AS m, count(*) FILTER (WHERE kind = 'email') AS e FROM allowance_uses WHERE period = $1`, [period])).rows[0];
  return { monitoring: Number(r.m), email: Number(r.e) };
}
/** A pilot shop has no billing row and has monitoring; any other shop has it when its plan does and it has paid. */
async function addOnTx(q: Query, today: string): Promise<boolean> {
  const r = (await q(`SELECT plan, paid_until::text AS until, monitoring FROM billing_accounts`)).rows[0];
  const account: Account = r ? { plan: r.plan, paidUntil: String(r.until).slice(0, 10), monitoring: r.monitoring } : null;
  return paidCheck(account, today).ok && (!account || !!account.monitoring);
}

export function createAllowance(db: TenantDb) {
  return {
    async take(orgId: string, item: Item, now: string): Promise<Taken> {
      const period = periodOf(now);
      return db.withTenant(orgId, async (q) => {
        await lock(q);
        const limit = (await limitsTx(q, period))[item.kind];
        const used = (await usedTx(q, period))[item.kind];
        const before = (await q(`SELECT over FROM allowance_uses WHERE item_key = $1`, [item.key])).rows[0];
        if (before) return { ok: true, used, limit, over: before.over }; // counted the first time it was tried
        if (!(await addOnTx(q, pakistanDate(now)))) return { ok: false, reason: "no-add-on", used, limit };
        const over = used >= limit;
        if (over && !item.urgent) return { ok: false, reason: "limit", used, limit };
        await q(`INSERT INTO allowance_uses (org_id, item_key, period, kind, over, why, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6)`, [item.key, period, item.kind, over, item.urgent ?? null, now]);
        return { ok: true, used: used + 1, limit, over };
      });
    },
    status: (orgId: string, now: string): Promise<Status> =>
      db.withTenant(orgId, async (q) => {
        const period = periodOf(now);
        const extras = (await q(`SELECT id, fee_pkr::text AS fee, approved_by, at FROM allowance_extras WHERE period = $1 ORDER BY at`, [period])).rows;
        return {
          period, hasAddOn: await addOnTx(q, pakistanDate(now)), used: await usedTx(q, period), limit: await limitsTx(q, period),
          over: Number((await q(`SELECT count(*) AS n FROM allowance_uses WHERE period = $1 AND over`, [period])).rows[0].n),
          extras: extras.map((x) => ({ id: x.id, feePkr: x.fee, approvedBy: x.approved_by, at: new Date(x.at).toISOString() })),
        };
      }),
    /** One more block for this month, with the price she was shown. `id` is the form's own, so a second click adds nothing. */
    async approveExtra(who: Who, id: string, now: string, extra: { monitoring: number; email: number; feePkr: string | null } = MONITORING.extra): Promise<{ ok: boolean; say: string }> {
      if (!(await answersForTheWorker(db, who))) return { ok: false, say: "Only the owner who answers for the worker approves more checks. Nothing changed." };
      if (extra.feePkr === null) return { ok: false, say: "Extra checks have no price yet, so I can't offer them. Critical safety alerts go on. Nothing changed." };
      if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, say: "Open the page again. Nothing changed." };
      await db.withTenant(who.orgId, async (q) => {
        await lock(q);
        await q(`INSERT INTO allowance_extras (org_id, id, period, monitoring, email, fee_pkr, approved_by, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING`, [id, periodOf(now), extra.monitoring, extra.email, extra.feePkr, who.userId, now]);
      });
      return { ok: true, say: `Approved: ${extra.monitoring} more monitoring checks and ${extra.email} more email checks this month, for Rs ${extra.feePkr}. What waits goes on within 15 minutes.` };
    },
  };
}
export type Allowance = ReturnType<typeof createAllowance>;

/** From 80 percent on. The key is the month and the kind, so it is written once, and again only if a crash lost it. */
export const warnEntry = (kind: Kind, period: string, t: { used: number; limit: number }, now: string): InboxEntry | undefined =>
  t.limit > 0 && t.used >= Math.ceil(t.limit * MONITORING.warnAt)
    ? { actionKey: `allowance:80:${kind}:${period}`, taskId: null, revision: null, kind: "warning", text: warnMessage(kind, t.used, t.limit), deliverAt: deliverAfterQuietHours(now, EVENING, false) }
    : undefined;

/** At the limit, once a month for each kind. My words come first, then the facts. */
export const limitEntry = (s: AllowanceStop, about: string, now: string): InboxEntry => ({
  actionKey: `allowance:100:${s.kind}:${s.period}`, taskId: null, revision: null, kind: "stopped",
  text: `${LIMIT_MESSAGE} (${s.used} of ${s.limit} ${KIND_WORDS[s.kind]} used. The first thing that waits: ${about}. Your brief lists what waits. It goes on when a new month starts, or when you approve more at /allowance.)`,
  deliverAt: deliverAfterQuietHours(now, EVENING, false),
});
export const noAddOnEntry = (period: string, now: string): InboxEntry => ({
  actionKey: `allowance:none:${period}`, taskId: null, revision: null, kind: "stopped",
  text: "I am not watching your mail or your bank: monitoring isn't in your plan, or the plan isn't paid. You can add it at /allowance.",
  deliverAt: deliverAfterQuietHours(now, EVENING, false),
});
