// Step 9: the corrections record. Only src/memory/ writes `corrections` (migration 031). The company and the person come
// from the verified sign-in; both are set per transaction, and row-level security checks both, so one person's
// corrections are never read as another's, in the same company or in another.
import type { Query, TenantDb } from "../db/types.ts";
import type { Correction, Replay, Scope } from "./schema.ts";

export type Person = { orgId: string; userId: string };
export interface CorrectionStore {
  add(p: Person, c: Correction): Promise<boolean>;
  get(p: Person, id: string): Promise<Correction | undefined>;
  list(p: Person): Promise<Correction[]>;
  /** Pending to active, once. False if it isn't pending. */
  activate(p: Person, id: string, a: { scope: Scope; confirmedAt: string; expiresAt: string; replay: Replay }): Promise<boolean>;
  /** An active one that has ended goes back to pending, so its owner can be asked again. False if it still holds. */
  reopen(p: Person, id: string, now: string): Promise<boolean>;
  /** Deletes the row. */
  remove(p: Person, id: string): Promise<boolean>;
}

export function createMemoryCorrectionStore(): CorrectionStore {
  const rows = new Map<string, Correction>();
  const k = (p: Person, id = "") => JSON.stringify([p.orgId, p.userId]) + id;
  return {
    async add(p, c) {
      if (rows.has(k(p, c.id))) return false;
      rows.set(k(p, c.id), structuredClone(c));
      return true;
    },
    async get(p, id) {
      return structuredClone(rows.get(k(p, id)));
    },
    async list(p) {
      return structuredClone([...rows].filter(([key]) => key.startsWith(k(p))).map(([, c]) => c));
    },
    async activate(p, id, a) {
      const c = rows.get(k(p, id));
      if (!c || c.status !== "pending") return false;
      Object.assign(c, structuredClone(a), { status: "active" });
      return true;
    },
    async reopen(p, id, now) {
      const c = rows.get(k(p, id));
      if (!c || c.status !== "active" || Date.parse(c.expiresAt!) > Date.parse(now)) return false;
      Object.assign(c, { status: "pending", scope: null, confirmedAt: null, expiresAt: null, replay: null });
      return true;
    },
    async remove(p, id) {
      return rows.delete(k(p, id));
    },
  };
}

const iso = (x: unknown) => (x ? new Date(x as string).toISOString() : null);
const row = (r: any): Correction => ({
  id: r.id, rule: r.rule, status: r.status, scope: r.scope, about: { invoice: r.invoice, supplier: r.supplier },
  provenance: { userId: r.user_id, words: r.words, via: r.said_via, messageId: r.message_id, saidAt: iso(r.said_at)!, taskId: r.task_id },
  confirmedAt: iso(r.confirmed_at), expiresAt: iso(r.expires_at), replay: r.replay,
});

export function createNeonCorrectionStore(db: TenantDb): CorrectionStore {
  const as = <T>(p: Person, work: (q: Query) => Promise<T>) =>
    db.withTenant(p.orgId, async (q) => {
      await q(`SELECT set_config('app.user_id', $1, true)`, [p.userId]);
      return work(q);
    });
  return {
    add: (p, c) =>
      as(p, async (q) => (await q(
        `INSERT INTO corrections (org_id, user_id, id, rule, words, said_via, message_id, said_at, task_id, invoice, supplier)
         VALUES (current_setting('app.company_id', true), current_setting('app.user_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT DO NOTHING RETURNING id`,
        [c.id, JSON.stringify(c.rule), c.provenance.words, c.provenance.via, c.provenance.messageId, c.provenance.saidAt, c.provenance.taskId, c.about.invoice, c.about.supplier])).rows.length === 1),
    get: (p, id) => as(p, async (q) => { const r = (await q(`SELECT * FROM corrections WHERE id = $1`, [id])).rows[0]; return r && row(r); }),
    list: (p) => as(p, async (q) => (await q(`SELECT * FROM corrections ORDER BY said_at, id`)).rows.map(row)),
    activate: (p, id, a) =>
      as(p, async (q) => (await q(`UPDATE corrections SET status = 'active', scope = $2, confirmed_at = $3, expires_at = $4, replay = $5 WHERE id = $1 AND status = 'pending' RETURNING id`,
        [id, JSON.stringify(a.scope), a.confirmedAt, a.expiresAt, JSON.stringify(a.replay)])).rows.length === 1),
    reopen: (p, id, now) =>
      as(p, async (q) => (await q(`UPDATE corrections SET status = 'pending', scope = NULL, confirmed_at = NULL, expires_at = NULL, replay = NULL WHERE id = $1 AND status = 'active' AND expires_at <= $2 RETURNING id`, [id, now])).rows.length === 1),
    remove: (p, id) => as(p, async (q) => (await q(`DELETE FROM corrections WHERE id = $1 RETURNING id`, [id])).rows.length === 1),
  };
}
