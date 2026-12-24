// Step 13: the browser's record in Neon. The only writer of browser_runs, browser_steps and browser_documents. Hosts
// and paths only: no caller can hand it a query string, and it is never given a password, a cookie or a Live View link.
import type { Query, TenantDb } from "../db/types.ts";
import { sha256 } from "../policy/hash.ts";
import type { Statement, Difference } from "./statement.ts";

export type RunStatus = "running" | "waiting" | "done" | "stopped";
export type AdviceInput = { action_key: string; params: Record<string, unknown> };
export type BrowserRun = {
  id: string; key: string; kind: "statement" | "advice"; duty: string; portal: string; input: Partial<AdviceInput>; status: RunStatus;
  reason: string | null; result: Record<string, unknown> | null; told: boolean; startedAt: string; leaseUntil: string; waitUntil: string | null; endedAt: string | null;
};
export type StepName =
  | "opened" | "session-lost" | "signed-in" | "asked-a-person" | "took-over" | "handed-back" | "read-again" | "no-hand-back"
  | "statement" | "invoice-file" | "reconciled" | "advices-read" | "submitting" | "submitted" | "closed";
export type BrowserStep = { step: StepName; actor: string; host: string; path: string; detail: Record<string, unknown>; at: string };
export type StatementDetail = { statement: Statement; suspicious: string[] };
export type ReconciledDetail = { differences: Difference[] };

const iso = (x: unknown) => (x ? new Date(x as string).toISOString() : null);
const run = (r: any): BrowserRun => ({
  id: r.id, key: r.key, kind: r.kind, duty: r.duty, portal: r.portal, input: r.input, status: r.status, reason: r.reason, result: r.result, told: r.told,
  startedAt: iso(r.started_at)!, leaseUntil: iso(r.lease_until)!, waitUntil: iso(r.wait_until), endedAt: iso(r.ended_at),
});
/** Nobody else is driving a run this old: its worker is gone. */
export const LEASE_MS = 2 * 60_000;

export function browserStore(db: TenantDb, orgId: string, now: () => string) {
  const tx = <T>(f: (q: Query) => Promise<T>) => db.withTenant(orgId, f);
  const lease = () => new Date(Date.parse(now()) + LEASE_MS).toISOString();
  const one = async (sql: string, args: unknown[]) => { const r = (await tx((q) => q(sql, args))).rows[0]; return r ? run(r) : undefined; };
  return {
    /** The run for this key; a second caller gets the first one's. */
    async start(r: Pick<BrowserRun, "key" | "kind" | "duty" | "portal" | "input">): Promise<{ run: BrowserRun; created: boolean }> {
      const id = `br-${(await sha256(`${orgId}\n${r.key}`)).slice(0, 24)}`;
      const made = await tx((q) => q(
        `INSERT INTO browser_runs (org_id, id, key, kind, duty, portal, input, started_at, lease_until) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING RETURNING id`,
        [id, r.key, r.kind, r.duty, r.portal, JSON.stringify(r.input), now(), lease()]));
      return { run: (await one(`SELECT * FROM browser_runs WHERE id = $1`, [id]))!, created: made.rows.length === 1 };
    },
    get: (id: string) => one(`SELECT * FROM browser_runs WHERE id = $1`, [id]),
    /** The newest visit made for one approved action. */
    forAction: (actionKey: string) => one(`SELECT * FROM browser_runs WHERE kind = 'advice' AND input->>'action_key' = $1 ORDER BY started_at DESC, key DESC LIMIT 1`, [actionKey]),
    visitsFor: async (actionKey: string) => Number((await tx((q) => q(`SELECT count(*) AS n FROM browser_runs WHERE kind = 'advice' AND input->>'action_key' = $1`, [actionKey]))).rows[0].n),
    all: async (): Promise<BrowserRun[]> => (await tx((q) => q(`SELECT * FROM browser_runs ORDER BY started_at, key`))).rows.map(run),
    /** Takes a run whose worker died; false if someone else has it. */
    take: async (id: string) => (await tx((q) => q(`UPDATE browser_runs SET lease_until = $2 WHERE id = $1 AND status = 'running' AND lease_until <= $3 RETURNING id`, [id, lease(), now()]))).rows.length === 1,
    /** Nobody is driving it now: the next caller may, at once. */
    release: (id: string) => tx(async (q) => { await q(`UPDATE browser_runs SET lease_until = $2 WHERE id = $1 AND status = 'running'`, [id, now()]); }),
    /** Was a submit under way when this visit ended? Then only the portal can say whether it arrived. */
    unsettled: async (id: string) => (await tx((q) => q(`SELECT count(*) FILTER (WHERE step = 'submitting') AS a, count(*) FILTER (WHERE step = 'submitted') AS b FROM browser_steps WHERE run_id = $1`, [id]))).rows.map((r) => Number(r.a) > 0 && Number(r.b) === 0)[0],
    /** Records a finished step and keeps the run ours. */
    async step(id: string, s: Omit<BrowserStep, "at">): Promise<void> {
      await tx(async (q) => {
        await q(`INSERT INTO browser_steps (org_id, run_id, step, actor, host, path, detail, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7)`, [id, s.step, s.actor, s.host, s.path, JSON.stringify(s.detail), now()]);
        await q(`UPDATE browser_runs SET lease_until = $2 WHERE id = $1`, [id, lease()]);
      });
    },
    steps: async (id: string): Promise<BrowserStep[]> => (await tx((q) => q(`SELECT * FROM browser_steps WHERE run_id = $1 ORDER BY seq`, [id]))).rows.map((r) => ({ step: r.step, actor: r.actor, host: r.host, path: r.path, detail: r.detail, at: iso(r.at)! })),
    wait: (id: string, reason: string, until: string) => tx(async (q) => { await q(`UPDATE browser_runs SET status = 'waiting', reason = $2, wait_until = $3 WHERE id = $1 AND status = 'running'`, [id, reason, until]); }),
    /** A person gave the browser back in time. Only one call can win. */
    handedBack: async (id: string) => (await tx((q) => q(`UPDATE browser_runs SET status = 'running', wait_until = NULL, lease_until = $2 WHERE id = $1 AND status = 'waiting' AND wait_until > $3 RETURNING id`, [id, lease(), now()]))).rows.length === 1,
    end: async (id: string, status: "done" | "stopped", o: { reason?: string; result?: Record<string, unknown> } = {}) =>
      (await tx((q) => q(`UPDATE browser_runs SET status = $2, reason = $3, result = $4, wait_until = NULL, ended_at = $5 WHERE id = $1 AND status IN ('running', 'waiting') RETURNING id`, [id, status, o.reason ?? null, o.result ? JSON.stringify(o.result) : null, now()]))).rows.length === 1,
    /** A stopped visit's reason has been given to the policy, so a new approval makes a new visit. */
    told: (id: string) => tx(async (q) => { await q(`UPDATE browser_runs SET told = true WHERE id = $1`, [id]); }),
    async keep(id: string, d: { kind: "statement-page" | "invoice-file"; host: string; path: string; content: string; signs: string[] }): Promise<string> {
      const hash = await sha256(d.content);
      const doc = `portal-${id.slice(3, 15)}-${hash.slice(0, 12)}`;
      await tx((q) => q(
        `INSERT INTO browser_documents (org_id, id, run_id, kind, host, path, sha256, content, signs, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT DO NOTHING`,
        [doc, id, d.kind, d.host, d.path, hash, d.content, JSON.stringify(d.signs), now()]));
      return doc;
    },
    documents: async (id: string) => (await tx((q) => q(`SELECT id, kind, host, path, content, signs FROM browser_documents WHERE run_id = $1 ORDER BY at, id`, [id]))).rows as { id: string; kind: string; host: string; path: string; content: string; signs: string[] }[],
  };
}
export type BrowserStore = ReturnType<typeof browserStore>;
