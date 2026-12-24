// Step 14: the computer's record in Neon, and its only writer.
import type { Query, TenantDb } from "../db/types.ts";
import { sha256 } from "../policy/hash.ts";
import type { InputFile } from "./inputs.ts";

export type ComputerRun = { id: string; key: string; duty: string; month: string; inputs: string; status: "running" | "waiting" | "done" | "stopped"; reason: string | null; costUsd: number; machineMs: number; startedAt: string; endedAt: string | null };
export type ComputerStep = "started" | "restored" | "inputs" | "job" | "saved" | "checked" | "refused" | "stopped" | "cannot-start" | "computer-lost" | "delivered";
export type SourceNote = Pick<InputFile, "name" | "source" | "version" | "sha256" | "rows"> & { signs?: string[] };
export type ComputerDocument = { id: string; runId: string; name: string; sha256: string; bytes: Uint8Array; sources: SourceNote[]; at: string };

const iso = (x: unknown) => (x ? new Date(x as string).toISOString() : null);
const run = (r: any): ComputerRun => ({ id: r.id, key: r.key, duty: r.duty, month: r.month, inputs: r.inputs, status: r.status, reason: r.reason, costUsd: Number(r.cost_usd), machineMs: Number(r.machine_ms), startedAt: iso(r.started_at)!, endedAt: iso(r.ended_at) });
const toBase64 = (b: Uint8Array) => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const LEASE_MS = 3 * 60_000;

export function computerStore(db: TenantDb, orgId: string, now: () => string) {
  const tx = <T>(f: (q: Query) => Promise<T>) => db.withTenant(orgId, f);
  const lease = () => new Date(Date.parse(now()) + LEASE_MS).toISOString();
  const one = async (sql: string, args: unknown[]) => { const r = (await tx((q) => q(sql, args))).rows[0]; return r ? run(r) : undefined; };
  return {
    async start(r: Pick<ComputerRun, "key" | "duty" | "month" | "inputs">): Promise<{ run: ComputerRun; created: boolean }> {
      const id = `cr-${(await sha256(`${orgId}\n${r.key}`)).slice(0, 24)}`;
      const made = await tx((q) => q(`INSERT INTO computer_runs (org_id, id, key, duty, month, inputs, started_at, lease_until) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING RETURNING id`, [id, r.key, r.duty, r.month, r.inputs, now(), lease()]));
      return { run: (await one(`SELECT * FROM computer_runs WHERE id = $1`, [id]))!, created: made.rows.length === 1 };
    },
    get: (id: string) => one(`SELECT * FROM computer_runs WHERE id = $1`, [id]),
    /** The month's newest try. */
    latest: (duty: string, month: string) => one(`SELECT * FROM computer_runs WHERE duty = $1 AND month = $2 ORDER BY started_at DESC, key DESC LIMIT 1`, [duty, month]),
    tries: async (duty: string, month: string) => Number((await tx((q) => q(`SELECT count(*) AS n FROM computer_runs WHERE duty = $1 AND month = $2`, [duty, month]))).rows[0].n),
    /** Takes a run that waits, or whose worker died. False if someone else has it. */
    take: async (id: string, inputs: string) => (await tx((q) => q(`UPDATE computer_runs SET status = 'running', reason = NULL, lease_until = $2 WHERE id = $1 AND inputs = $4 AND (status = 'waiting' OR (status = 'running' AND lease_until <= $3)) RETURNING id`, [id, lease(), now(), inputs]))).rows.length === 1,
    async step(id: string, step: ComputerStep, detail: Record<string, unknown> = {}, working = true): Promise<void> {
      await tx(async (q) => {
        await q(`INSERT INTO computer_steps (org_id, run_id, step, detail, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4)`, [id, step, JSON.stringify(detail), now()]);
        if (working) await q(`UPDATE computer_runs SET lease_until = $2 WHERE id = $1`, [id, lease()]);
      });
    },
    steps: async (id: string) => (await tx((q) => q(`SELECT step, detail, at FROM computer_steps WHERE run_id = $1 ORDER BY seq`, [id]))).rows.map((r) => ({ step: r.step as ComputerStep, detail: r.detail as Record<string, unknown>, at: iso(r.at)! })),
    /** What a machine cost is added when it stops, however the run goes on. */
    addCost: (id: string, x: { ms: number; usd: number }) => tx(async (q) => { await q(`UPDATE computer_runs SET cost_usd = cost_usd + $2, machine_ms = machine_ms + $3 WHERE id = $1`, [id, x.usd.toFixed(6), Math.round(x.ms)]); }),
    wait: (id: string, reason: string) => tx(async (q) => { await q(`UPDATE computer_runs SET status = 'waiting', reason = $2 WHERE id = $1 AND status = 'running'`, [id, reason]); }),
    end: async (id: string, status: "done" | "stopped", reason?: string) => (await tx((q) => q(`UPDATE computer_runs SET status = $2, reason = $3, ended_at = $4 WHERE id = $1 AND status = 'running' RETURNING id`, [id, status, reason ?? null, now()]))).rows.length === 1,
    /** The months' cost, for telling the bakery what its computer cost. */
    spentSince: async (from: string) => { const r = (await tx((q) => q(`SELECT coalesce(sum(cost_usd), 0) AS usd, count(*) AS n FROM computer_runs WHERE started_at >= $1`, [from]))).rows[0]; return { usd: Number(r.usd), runs: Number(r.n) }; },
    async keep(runId: string, name: string, bytes: Uint8Array, hash: string, sources: SourceNote[]): Promise<string> {
      const id = `close-${runId.slice(3, 15)}-${hash.slice(0, 12)}`;
      await tx((q) => q(`INSERT INTO computer_documents (org_id, id, run_id, name, sha256, content, sources, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING`, [id, runId, name, hash, toBase64(bytes), JSON.stringify(sources), now()]));
      return id;
    },
    /** The last workbook given for an earlier month. */
    async previous(month: string): Promise<{ id: string; bytes: Uint8Array } | undefined> {
      const r = (await tx((q) => q(`SELECT c.id FROM computer_documents c JOIN computer_runs r ON r.org_id = c.org_id AND r.id = c.run_id WHERE r.month < $1 ORDER BY r.month DESC, c.at DESC LIMIT 1`, [month]))).rows[0];
      return r && (await this.document(r.id));
    },
    async document(id: string): Promise<ComputerDocument | undefined> {
      const r = (await tx((q) => q(`SELECT * FROM computer_documents WHERE id = $1`, [id]))).rows[0];
      return r && { id: r.id, runId: r.run_id, name: r.name, sha256: r.sha256, bytes: Uint8Array.from(atob(r.content), (c) => c.charCodeAt(0)), sources: r.sources, at: iso(r.at)! };
    },
  };
}
export type ComputerStore = ReturnType<typeof computerStore>;
