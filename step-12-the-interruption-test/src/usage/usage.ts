// Usage rows (step 25). One row per job and kind, idempotent, company from the verified tenant only.
import type { TenantDb } from "../db/types.ts";
import type { TenantContext } from "../dsor/types.ts";

export type UsageRow = {
  jobId: string; correlationId: string; kind: "entry" | "answer" | "question" | "close" | "other";
  model: string | null; tokensIn: number; tokensOut: number; costUsd: number;
  durationMs?: number; // step 35: from the message arriving to the reply
};
export interface UsageLog {
  record(ctx: TenantContext, row: UsageRow): Promise<"recorded" | "duplicate">;
  setOutcome(ctx: TenantContext, jobId: string, outcome: "accepted" | "corrected" | "discarded"): Promise<void>;
  list(ctx: TenantContext): Promise<Array<UsageRow & { outcome: string | null; createdAt: string }>>;
}

export function createNeonUsageLog(db: TenantDb): UsageLog {
  return {
    record: (ctx, r) => db.withTenant(ctx.companyId, async (q) => {
      const x = await q(
        `INSERT INTO usage_events (company_id, job_id, correlation_id, kind, model, tokens_in, tokens_out, cost_usd, duration_ms)
         VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (company_id, job_id, kind) DO NOTHING RETURNING seq`,
        [r.jobId, r.correlationId, r.kind, r.model, r.tokensIn, r.tokensOut, r.costUsd.toFixed(6), r.durationMs ?? null],
      );
      return x.rows.length ? "recorded" : "duplicate";
    }),
    setOutcome: (ctx, jobId, outcome) => db.withTenant(ctx.companyId, async (q) => {
      await q(`UPDATE usage_events SET outcome = $2 WHERE job_id = $1 AND kind = 'entry'`, [jobId, outcome]);
    }),
    list: (ctx) => db.withTenant(ctx.companyId, async (q) =>
      (await q(`SELECT job_id, correlation_id, kind, model, tokens_in, tokens_out, cost_usd, duration_ms, outcome, created_at FROM usage_events ORDER BY seq`)).rows.map((r: any) => ({
        jobId: r.job_id, correlationId: r.correlation_id, kind: r.kind, model: r.model, tokensIn: r.tokens_in, tokensOut: r.tokens_out,
        costUsd: Number(r.cost_usd), durationMs: r.duration_ms ?? undefined, outcome: r.outcome, createdAt: new Date(r.created_at).toISOString(),
      }))),
  };
}

/** Turns the worker's cumulative usage into this job's share (after minus before). */
export function usageDelta(before: { input: number; output: number; cost: number }, after: { input: number; output: number; cost: number }) {
  return { tokensIn: Math.max(0, after.input - before.input), tokensOut: Math.max(0, after.output - before.output), costUsd: Math.max(0, after.cost - before.cost) };
}
