// Step 37: the paid check, payments and disputes. Company always from the verified tenant; money exact.
// Founder's choices (16 Dec 2026): one plan, Rs 500 a month ("7.a"); JazzCash or Easypaisa ("6"); 7 days'
// grace, then read-only ("8.b"). A shop with no billing account is a pilot shop: allowed, never charged.
import type { TenantDb } from "../db/types.ts";
import type { TenantContext } from "../dsor/types.ts";
import { MONITORING } from "../allowance/plan.ts";
import { fromPaisa, toPaisa } from "../money.ts";

export const PLAN = { id: "monthly-500", pricePkr: "500.00", graceDays: 7 } as const;
/** Step 18: the monitoring add-on, on the same plan and the same payments. The number is in src/allowance/plan.ts. */
export const monthlyPrice = (monitoring: boolean) => fromPaisa(toPaisa(PLAN.pricePkr) + (monitoring ? toPaisa(MONITORING.pricePkr) : 0n));
export type Account = { plan: string; paidUntil: string; monitoring?: boolean } | null; // paidUntil: YYYY-MM-DD, inclusive

export type PaidCheck = { ok: true; state: "pilot" | "paid" | "grace"; graceEnds?: string } | { ok: false; state: "unpaid"; since: string };

/** Pure: may this shop start new work today (Karachi date)? Reading is always allowed and never calls this. */
export function paidCheck(account: Account, today: string): PaidCheck {
  if (!account) return { ok: true, state: "pilot" };
  if (today <= account.paidUntil) return { ok: true, state: "paid" };
  const graceEnds = addDays(account.paidUntil, PLAN.graceDays);
  if (today <= graceEnds) return { ok: true, state: "grace", graceEnds };
  return { ok: false, state: "unpaid", since: addDays(graceEnds, 1) };
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}
/** Adds whole months to a paid-until date, clamping to the month's last day (31 Jan + 1 month = 28 or 29 Feb). */
export function addMonths(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}

export class NotPaid extends Error {}

export function createNeonBilling(db: TenantDb) {
  return {
    async account(ctx: TenantContext): Promise<Account> {
      return db.withTenant(ctx.companyId, async (q) => {
        const r = (await q(`SELECT plan, paid_until, monitoring FROM billing_accounts`)).rows[0];
        return r ? { plan: r.plan, paidUntil: typeof r.paid_until === "string" ? r.paid_until.slice(0, 10) : new Date(r.paid_until).toISOString().slice(0, 10), monitoring: r.monitoring } : null;
      });
    },
    /** Step 18: puts monitoring in the shop's plan, or takes it out. A pilot shop has no plan to change. */
    async setMonitoring(ctx: TenantContext, on: boolean): Promise<boolean> {
      return db.withTenant(ctx.companyId, async (q) => (await q(`UPDATE billing_accounts SET monitoring = $1 RETURNING company_id`, [on])).rows.length > 0);
    },
    /** Throws NotPaid when the shop may not start new work. */
    async requirePaid(ctx: TenantContext, today: string) {
      const c = paidCheck(await this.account(ctx), today);
      if (!c.ok) throw new NotPaid(`not paid since ${c.since}: reading still works; pay to add entries`);
      return c;
    },
    /** A confirmed payment from the processor (or entered by hand). Once per provider reference. */
    async recordPayment(ctx: TenantContext, p: { provider: "jazzcash" | "easypaisa" | "manual"; providerRef: string; amountPkr: string; months: number; today: string }) {
      const price = monthlyPrice((await this.account(ctx))?.monitoring ?? false);
      if (toPaisa(p.amountPkr) !== toPaisa(price) * BigInt(p.months)) throw new Error(`amount ${p.amountPkr} doesn't match ${p.months} month(s) of the plan`);
      return db.withTenant(ctx.companyId, async (q) => {
        const ins = await q(`INSERT INTO payments (company_id, provider, provider_ref, amount, months) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4)
          ON CONFLICT (company_id, provider, provider_ref) DO NOTHING RETURNING seq`, [p.provider, p.providerRef, p.amountPkr, p.months]);
        if (!ins.rows.length) return { status: "duplicate" as const };
        const cur = (await q(`SELECT paid_until FROM billing_accounts`)).rows[0];
        const curDay = cur ? (typeof cur.paid_until === "string" ? cur.paid_until.slice(0, 10) : new Date(cur.paid_until).toISOString().slice(0, 10)) : null;
        // Paying late starts the new period today; paying early extends the current one.
        const from = curDay && curDay >= p.today ? curDay : addDays(p.today, -1);
        const until = addMonths(from, p.months);
        await q(`INSERT INTO billing_accounts (company_id, paid_until) VALUES (current_setting('app.company_id', true), $1)
          ON CONFLICT (company_id) DO UPDATE SET paid_until = EXCLUDED.paid_until`, [until]);
        return { status: "recorded" as const, paidUntil: until };
      });
    },
    async openDispute(ctx: TenantContext, jobId: string, reason: string) {
      return db.withTenant(ctx.companyId, async (q) => {
        const r = await q(`INSERT INTO disputes (company_id, job_id, reason) VALUES (current_setting('app.company_id', true), $1, $2) ON CONFLICT (company_id, job_id) DO NOTHING RETURNING seq`, [jobId, reason]);
        return r.rows.length ? "opened" as const : "already_open" as const;
      });
    },
    /** Upheld: a credit (default: one day of the plan) and the result marked rejected, so it is never counted. */
    async decideDispute(ctx: TenantContext, jobId: string, upheld: boolean, creditPkr = fromPaisa(toPaisa(PLAN.pricePkr) / 30n)) {
      return db.withTenant(ctx.companyId, async (q) => {
        const r = await q(`UPDATE disputes SET state = $2, credit = $3, decided_at = clock_timestamp() WHERE job_id = $1 AND state = 'open' RETURNING seq`, [jobId, upheld ? "upheld" : "rejected", upheld ? creditPkr : "0"]);
        if (!r.rows.length) return "not_open" as const;
        if (upheld) await q(`UPDATE usage_events SET outcome = 'discarded' WHERE job_id = $1`, [jobId]);
        return upheld ? "upheld" as const : "rejected" as const;
      });
    },
    async credits(ctx: TenantContext): Promise<string> {
      return db.withTenant(ctx.companyId, async (q) => {
        const rows = (await q(`SELECT credit FROM disputes WHERE state = 'upheld'`)).rows;
        return fromPaisa(rows.reduce((s: bigint, r: any) => s + toPaisa(String(r.credit)), 0n));
      });
    },
  };
}
export type Billing = ReturnType<typeof createNeonBilling>;
