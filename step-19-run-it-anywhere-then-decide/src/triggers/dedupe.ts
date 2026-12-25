// Step 6: once per event. The only reader of `event_keys` (ARCHITECTURE.md). Every handler calls `claim` first,
// before any model call: a new key is claimed as `processing` with a lease timed on the worker's own clock (the `now`
// the caller passes, never the wall clock); a key that is `done`, or `processing` with a live lease, is a duplicate and
// the handler stops. A claim whose lease ran out (the worker crashed mid-event) may be taken again, and the retry
// finishes it once. `done` is written in the transaction that opens or updates the task (src/records/), or here when
// the event needs no task.
import type { Query, TenantDb } from "../db/types.ts";

export type Claim = { kind: "claimed"; attempt: number } | { kind: "duplicate"; status: "done" | "processing"; taskId: string | null };
export type KeyState = { status: "processing" | "done"; leaseUntil: number | null; attempts: number; taskId: string | null };

/** Step 9: what was decided about an event, by whom and why, on the worker's own clock. */
export type EventDecision = { sourceId: string; summary: string; arrivedAt: string; decidedAt: string; class: string | null; by: string; proposed?: string; action: "notify-now" | "brief" | "never" | "revise" | "skipped" | "waiting" | "quarantined"; reasons: string[] };
export type EventLogRow = { key: string; duty: string; status: "processing" | "done"; attempts: number; duplicates: number; taskId: string | null; decision: EventDecision | null };

export interface EventKeys {
  claim(orgId: string, key: string, duty: string, nowMs: number, leaseMs: number): Promise<Claim>;
  /** Marks an event done with no task (routine, out of scope, a paused duty). */
  done(orgId: string, key: string, taskId?: string | null): Promise<void>;
  state(orgId: string, key: string): Promise<KeyState | undefined>;
  /** The tasks this event already changed: a worker that stopped before the event was done finds here what stands. */
  changed(orgId: string, key: string): Promise<string[]>;
  /** Step 9: records the decision while the event is being processed; a retry after a crash writes it again. */
  decide(orgId: string, key: string, decision: EventDecision): Promise<void>;
  /** Step 9: every event with its decision and how many later copies were dropped. */
  log(orgId: string): Promise<EventLogRow[]>;
}

export const LEASE_MS = 5 * 60_000;

// ---------- in memory (tests) ----------
export type MemoryEventTable = Map<string, Map<string, KeyState & { duty: string; duplicates?: number; decision?: EventDecision }>>;

export function createMemoryEventKeys(table: MemoryEventTable = new Map()): EventKeys & { table: MemoryEventTable } {
  const org = (o: string) => table.get(o) ?? table.set(o, new Map()).get(o)!;
  return {
    table,
    async claim(o, key, duty, now, lease) {
      const k = org(o).get(key);
      if (!k) {
        org(o).set(key, { status: "processing", leaseUntil: now + lease, attempts: 1, taskId: null, duty });
        return { kind: "claimed", attempt: 1 };
      }
      if (k.status === "processing" && k.leaseUntil !== null && k.leaseUntil <= now) {
        k.leaseUntil = now + lease;
        k.attempts++;
        return { kind: "claimed", attempt: k.attempts };
      }
      if (k.status === "done") k.duplicates = (k.duplicates ?? 0) + 1;
      return { kind: "duplicate", status: k.status, taskId: k.taskId };
    },
    async done(o, key, taskId = null) {
      markDoneMemory(table, o, key, taskId);
    },
    async changed(o, key) {
      return [...org(o)].flatMap(([k, v]) => (k.startsWith(`${key}#`) && v.status === "done" && v.taskId ? [v.taskId] : [])).sort();
    },
    async state(o, key) {
      const k = org(o).get(key);
      return k && { status: k.status, leaseUntil: k.leaseUntil, attempts: k.attempts, taskId: k.taskId };
    },
    async decide(o, key, decision) {
      const k = org(o).get(key);
      if (k?.status === "processing") k.decision = structuredClone(decision);
    },
    async log(o) {
      return structuredClone([...org(o)].map(([key, k]) => ({ key, duty: k.duty, status: k.status, attempts: k.attempts, duplicates: k.duplicates ?? 0, taskId: k.taskId, decision: k.decision ?? null })));
    },
  };
}

/** For src/records/ (memory): mark done as part of writing the task. False if the key isn't being processed. */
export function markDoneMemory(table: MemoryEventTable, orgId: string, key: string, taskId: string | null, duty = "watch-bills"): boolean {
  const o = table.get(orgId) ?? table.set(orgId, new Map()).get(orgId)!;
  const k = o.get(key);
  if (!k) {
    o.set(key, { status: "done", leaseUntil: null, attempts: 1, taskId, duty }); // a caller that never claimed (tests of earlier steps)
    return true;
  }
  if (k.status === "done") return false;
  k.status = "done";
  k.taskId = taskId;
  return true;
}

// ---------- Neon ----------
export function createNeonEventKeys(db: TenantDb): EventKeys {
  return {
    claim: (o, key, duty, now, lease) =>
      db.withTenant(o, async (q) => {
        const until = new Date(now + lease).toISOString();
        const fresh = await q(`INSERT INTO event_keys (org_id, key, duty, status, lease_until, attempts) VALUES (current_setting('app.company_id', true), $1, $2, 'processing', $3, 1) ON CONFLICT DO NOTHING RETURNING attempts`, [key, duty, until]);
        if (fresh.rows.length) return { kind: "claimed" as const, attempt: 1 };
        const retaken = await q(`UPDATE event_keys SET lease_until = $2, attempts = attempts + 1 WHERE key = $1 AND status = 'processing' AND lease_until <= $3 RETURNING attempts`, [key, until, new Date(now).toISOString()]);
        if (retaken.rows.length) return { kind: "claimed" as const, attempt: retaken.rows[0].attempts };
        const k = (await q(`UPDATE event_keys SET duplicates = duplicates + (status = 'done')::int WHERE key = $1 RETURNING status, task_id`, [key])).rows[0];
        return { kind: "duplicate" as const, status: k.status, taskId: k.task_id };
      }),
    done: (o, key, taskId = null) => db.withTenant(o, (q) => markDoneTx(q, key, taskId).then(() => undefined)),
    changed: (o, key) => db.withTenant(o, async (q) => (await q(`SELECT task_id FROM event_keys WHERE starts_with(key, $1) AND status = 'done' AND task_id IS NOT NULL ORDER BY task_id`, [`${key}#`])).rows.map((k) => k.task_id)),
    state: (o, key) =>
      db.withTenant(o, async (q) => {
        const k = (await q(`SELECT status, lease_until, attempts, task_id FROM event_keys WHERE key = $1`, [key])).rows[0];
        return k && { status: k.status, leaseUntil: k.lease_until ? Date.parse(new Date(k.lease_until).toISOString()) : null, attempts: k.attempts, taskId: k.task_id };
      }),
    decide: (o, key, decision) => db.withTenant(o, async (q) => { await q(`UPDATE event_keys SET decision = $2 WHERE key = $1 AND status = 'processing'`, [key, JSON.stringify(decision)]); }),
    log: (o) => db.withTenant(o, async (q) => (await q(`SELECT key, duty, status, attempts, duplicates, task_id, decision FROM event_keys ORDER BY key`)).rows.map((k) => ({ key: k.key, duty: k.duty, status: k.status, attempts: k.attempts, duplicates: k.duplicates, taskId: k.task_id, decision: k.decision }))),
  };
}

/**
 * For src/records/ (Neon): inside the transaction that writes the task, mark the event done. An unclaimed key (a caller
 * of an earlier step that never claimed) is inserted as done. False if the event was already done: the caller rolls back.
 */
export async function markDoneTx(q: Query, key: string, taskId: string | null, duty = "watch-bills"): Promise<boolean> {
  const upd = await q(`UPDATE event_keys SET status = 'done', task_id = $2, done_at = clock_timestamp() WHERE key = $1 AND status = 'processing' RETURNING key`, [key, taskId]);
  if (upd.rows.length) return true;
  const ins = await q(`INSERT INTO event_keys (org_id, key, duty, task_id, status, done_at) VALUES (current_setting('app.company_id', true), $1, $3, $2, 'done', clock_timestamp()) ON CONFLICT DO NOTHING RETURNING key`, [key, taskId, duty]);
  return ins.rows.length === 1;
}
