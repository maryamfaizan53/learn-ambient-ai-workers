// The outbound request log (step 3), written by the model port alone. A row is inserted before a request leaves and
// completed when it returns, so a request that crashes the run still leaves a 'sent' row. It records where data
// went (tenant, duty, provider, model, tokens, cost, time), never the prompt or the answer.
import type { TenantDb } from "../db/types.ts";

export type OutboundStatus = "sent" | "ok" | "error" | "timeout" | "refused";
export type OutboundStart = { id: string; companyId: string; duty: string; provider: string; modelId: string };
export type OutboundFinish = { status: Exclude<OutboundStatus, "sent">; tokensIn: number; tokensOut: number; costUsd: number; error?: string };
export type OutboundRow = OutboundStart & { status: OutboundStatus; tokensIn: number; tokensOut: number; costUsd: number; error: string | null; sentAt: string; finishedAt: string | null };

export interface OutboundLog {
  start(row: OutboundStart): Promise<void>;
  finish(companyId: string, id: string, result: OutboundFinish): Promise<void>;
  /** Step 15: a request the port refused before a byte left. It is in the log so a refusal can be shown, never as sent. */
  refuse(row: OutboundStart, why: string): Promise<void>;
  list(companyId: string): Promise<OutboundRow[]>;
}

export function createMemoryOutboundLog(): OutboundLog & { rows: OutboundRow[] } {
  const rows: OutboundRow[] = [];
  return {
    rows,
    async start(r) {
      if (rows.some((x) => x.id === r.id)) throw new Error(`outbound request ${r.id} already logged`);
      rows.push({ ...r, status: "sent", tokensIn: 0, tokensOut: 0, costUsd: 0, error: null, sentAt: new Date().toISOString(), finishedAt: null });
    },
    async finish(companyId, id, f) {
      const row = rows.find((x) => x.id === id && x.companyId === companyId);
      if (!row) throw new Error(`no outbound row ${id}`);
      Object.assign(row, { status: f.status, tokensIn: f.tokensIn, tokensOut: f.tokensOut, costUsd: f.costUsd, error: f.error ?? null, finishedAt: new Date().toISOString() });
    },
    async refuse(r, why) {
      const at = new Date().toISOString();
      rows.push({ ...r, status: "refused", tokensIn: 0, tokensOut: 0, costUsd: 0, error: why, sentAt: at, finishedAt: at });
    },
    async list(companyId) {
      return rows.filter((r) => r.companyId === companyId);
    },
  };
}

export function createNeonOutboundLog(db: TenantDb): OutboundLog {
  return {
    start: (r) =>
      db.withTenant(r.companyId, async (q) => {
        await q(`INSERT INTO outbound_requests (id, company_id, duty, provider, model_id) VALUES ($1, current_setting('app.company_id', true), $2, $3, $4)`, [r.id, r.duty, r.provider, r.modelId]);
      }),
    finish: (companyId, id, f) =>
      db.withTenant(companyId, async (q) => {
        await q(
          `UPDATE outbound_requests SET status = $2, tokens_in = $3, tokens_out = $4, cost_usd = $5, error = $6, finished_at = clock_timestamp() WHERE id = $1`,
          [id, f.status, f.tokensIn, f.tokensOut, f.costUsd.toFixed(6), f.error?.slice(0, 500) ?? null],
        );
      }),
    refuse: (r, why) =>
      db.withTenant(r.companyId, async (q) => {
        await q(`INSERT INTO outbound_requests (id, company_id, duty, provider, model_id, status, error, finished_at) VALUES ($1, current_setting('app.company_id', true), $2, $3, $4, 'refused', $5, clock_timestamp())`, [r.id, r.duty, r.provider, r.modelId, why.slice(0, 500)]);
      }),
    list: (companyId) =>
      db.withTenant(companyId, async (q) =>
        (await q(`SELECT * FROM outbound_requests ORDER BY sent_at, id`)).rows.map((r) => ({
          id: r.id, companyId: r.company_id, duty: r.duty, provider: r.provider, modelId: r.model_id, status: r.status,
          tokensIn: Number(r.tokens_in), tokensOut: Number(r.tokens_out), costUsd: Number(r.cost_usd), error: r.error,
          sentAt: new Date(r.sent_at).toISOString(), finishedAt: r.finished_at ? new Date(r.finished_at).toISOString() : null,
        })),
      ),
  };
}
