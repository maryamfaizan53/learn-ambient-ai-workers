// Step 4: the business record of the worker's commitments: duties, the events it has seen, tasks, their revisions and
// drafts. Only this module writes those tables (ARCHITECTURE.md). The tenant always comes from the caller's verified
// identity, set per transaction for row-level security; never from a document, an event or the model.
import type { TenantDb } from "../db/types.ts";

export type Revision = {
  revision: number;
  reason: string;
  options: unknown[];
  rejected: unknown[];
  flags: string[];
  notify: boolean;
  notifiedAt: string | null;
};
export type Task = { id: string; duty: string; dutyVersion: number | null; title: string; status: "open" | "decided" | "closed"; currentRevision: number; latest: Revision };
export type Draft = { id: string; taskId: string; revision: number; recipient: string; body: string; status: "draft" | "withdrawn" };
export type NewRevision = Omit<Revision, "revision" | "notifiedAt">;

export interface Records {
  /** Claims the event and writes the task with its first revision in one transaction. A seen event writes nothing. */
  startTask(orgId: string, eventKey: string, task: { id: string; duty: string; title: string; dutyVersion?: number }, first: NewRevision): Promise<{ created: true; taskId: string } | { created: false; taskId: string }>;
  /** Has this event key been claimed already? Reads only; the claim happens with the write it guards. */
  seen(orgId: string, eventKey: string): Promise<boolean>;
  /** Has this event been seen (for an event that only updates a task)? Claims it if not. */
  claimEvent(orgId: string, eventKey: string, duty: string, taskId: string): Promise<boolean>;
  addRevision(orgId: string, taskId: string, rev: NewRevision): Promise<number>;
  /** Claims the event for this task and adds the revision in one transaction. Undefined if the event was applied. */
  reviseTask(orgId: string, taskId: string, eventKey: string, rev: NewRevision): Promise<number | undefined>;
  openTasks(orgId: string): Promise<Task[]>;
  /** Closes an open task (its duty was cancelled). True only for the call that closed it. */
  closeTask(orgId: string, taskId: string): Promise<boolean>;
  task(orgId: string, taskId: string): Promise<Task | undefined>;
  revisions(orgId: string, taskId: string): Promise<Revision[]>;
  /** Marks a revision's notification as sent, once. True only for the call that set it. */
  claimNotification(orgId: string, taskId: string, revision: number): Promise<boolean>;
  saveDraft(orgId: string, d: Omit<Draft, "status">): Promise<void>;
  withdrawDrafts(orgId: string, taskId: string, beforeRevision: number): Promise<void>;
  drafts(orgId: string, taskId: string): Promise<Draft[]>;
}

export function createMemoryRecords(): Records & { crashAfterWrite?: () => void } {
  type Row = { task: Omit<Task, "latest">; revisions: Revision[]; drafts: Draft[] };
  const orgs = new Map<string, { tasks: Map<string, Row>; events: Map<string, string> }>();
  const org = (o: string) => {
    if (!orgs.has(o)) orgs.set(o, { tasks: new Map(), events: new Map() });
    return orgs.get(o)!;
  };
  const view = (r: Row): Task => ({ ...structuredClone(r.task), latest: structuredClone(r.revisions.at(-1)!) });
  return {
    async startTask(o, key, t, first) {
      const g = org(o);
      if (g.events.has(key)) return { created: false, taskId: g.events.get(key)! };
      g.tasks.set(t.id, { task: { id: t.id, duty: t.duty, title: t.title, dutyVersion: t.dutyVersion ?? null, status: "open", currentRevision: 1 }, revisions: [{ ...structuredClone(first), revision: 1, notifiedAt: null }], drafts: [] });
      g.events.set(key, t.id);
      return { created: true, taskId: t.id };
    },
    async seen(o, key) {
      return org(o).events.has(key);
    },
    async claimEvent(o, key, _duty, taskId) {
      const g = org(o);
      if (g.events.has(key)) return false;
      g.events.set(key, taskId);
      return true;
    },
    async addRevision(o, taskId, rev) {
      const r = org(o).tasks.get(taskId);
      if (!r) throw new Error(`no task ${taskId}`);
      const n = r.revisions.length + 1;
      r.revisions.push({ ...structuredClone(rev), revision: n, notifiedAt: null });
      r.task.currentRevision = n;
      return n;
    },
    async reviseTask(o, taskId, key, rev) {
      const g = org(o);
      const r = g.tasks.get(taskId);
      if (!r) throw new Error(`no task ${taskId}`);
      if (g.events.has(key)) return undefined;
      g.events.set(key, taskId);
      const n = r.revisions.length + 1;
      r.revisions.push({ ...structuredClone(rev), revision: n, notifiedAt: null });
      r.task.currentRevision = n;
      return n;
    },
    async closeTask(o, id) {
      const r = org(o).tasks.get(id);
      if (!r || r.task.status !== "open") return false;
      r.task.status = "closed";
      return true;
    },
    async openTasks(o) {
      return [...org(o).tasks.values()].filter((r) => r.task.status === "open").map(view);
    },
    async task(o, id) {
      const r = org(o).tasks.get(id);
      return r && view(r);
    },
    async revisions(o, id) {
      return structuredClone(org(o).tasks.get(id)?.revisions ?? []);
    },
    async claimNotification(o, id, n) {
      const rev = org(o).tasks.get(id)?.revisions.find((r) => r.revision === n);
      if (!rev || rev.notifiedAt) return false;
      rev.notifiedAt = new Date().toISOString();
      return true;
    },
    async saveDraft(o, d) {
      const r = org(o).tasks.get(d.taskId);
      if (!r) throw new Error(`no task ${d.taskId}`);
      if (!r.drafts.some((x) => x.revision === d.revision && x.recipient === d.recipient)) r.drafts.push({ ...d, status: "draft" });
    },
    async withdrawDrafts(o, taskId, before) {
      for (const d of org(o).tasks.get(taskId)?.drafts ?? []) if (d.revision < before) d.status = "withdrawn";
    },
    async drafts(o, id) {
      return structuredClone(org(o).tasks.get(id)?.drafts ?? []);
    },
  };
}

const rev = (r: any): Revision => ({ revision: r.revision, reason: r.reason, options: r.options, rejected: r.rejected, flags: r.flags, notify: r.notify, notifiedAt: r.notified_at ? new Date(r.notified_at).toISOString() : null });

export function createNeonRecords(db: TenantDb): Records {
  const insertRevision = (q: any, taskId: string, n: number, r: NewRevision) =>
    q(`INSERT INTO task_revisions (org_id, task_id, revision, reason, options, rejected, flags, notify) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7)`, [taskId, n, r.reason, JSON.stringify(r.options), JSON.stringify(r.rejected), JSON.stringify(r.flags), r.notify]);
  const loadTask = async (q: any, id: string): Promise<Task | undefined> => {
    const t = (await q(`SELECT * FROM tasks WHERE id = $1`, [id])).rows[0];
    if (!t) return undefined;
    const latest = (await q(`SELECT * FROM task_revisions WHERE task_id = $1 AND revision = $2`, [id, t.current_revision])).rows[0];
    return { id: t.id, duty: t.duty, dutyVersion: t.duty_version ?? null, title: t.title, status: t.status, currentRevision: t.current_revision, latest: rev(latest) };
  };
  return {
    startTask: (o, key, t, first) =>
      db.withTenant(o, async (q) => {
        const seen = (await q(`SELECT task_id FROM event_keys WHERE key = $1`, [key])).rows[0];
        if (seen) return { created: false as const, taskId: seen.task_id };
        await q(`INSERT INTO tasks (org_id, id, duty, title, duty_version) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4)`, [t.id, t.duty, t.title, t.dutyVersion ?? null]);
        await insertRevision(q, t.id, 1, first);
        // The claim is last: a second caller racing this one fails on the key and its whole transaction rolls back.
        await q(`INSERT INTO event_keys (org_id, key, duty, task_id) VALUES (current_setting('app.company_id', true), $1, $2, $3)`, [key, t.duty, t.id]);
        return { created: true as const, taskId: t.id };
      }),
    seen: (o, key) => db.withTenant(o, async (q) => (await q(`SELECT 1 FROM event_keys WHERE key = $1`, [key])).rows.length === 1),
    claimEvent: (o, key, duty, taskId) =>
      db.withTenant(o, async (q) => (await q(`INSERT INTO event_keys (org_id, key, duty, task_id) VALUES (current_setting('app.company_id', true), $1, $2, $3) ON CONFLICT DO NOTHING RETURNING key`, [key, duty, taskId])).rows.length === 1),
    addRevision: (o, taskId, r) =>
      db.withTenant(o, async (q) => {
        const n = (await q(`SELECT current_revision FROM tasks WHERE id = $1 FOR UPDATE`, [taskId])).rows[0]?.current_revision;
        if (n === undefined) throw new Error(`no task ${taskId}`);
        await insertRevision(q, taskId, n + 1, r);
        await q(`UPDATE tasks SET current_revision = $2 WHERE id = $1`, [taskId, n + 1]);
        return n + 1;
      }),
    reviseTask: (o, taskId, key, r) =>
      db.withTenant(o, async (q) => {
        const n = (await q(`SELECT current_revision FROM tasks WHERE id = $1 FOR UPDATE`, [taskId])).rows[0]?.current_revision;
        if (n === undefined) throw new Error(`no task ${taskId}`);
        const claimed = (await q(`INSERT INTO event_keys (org_id, key, duty, task_id) SELECT org_id, $1, duty, id FROM tasks WHERE id = $2 ON CONFLICT DO NOTHING RETURNING key`, [key, taskId])).rows.length === 1;
        if (!claimed) return undefined;
        await insertRevision(q, taskId, n + 1, r);
        await q(`UPDATE tasks SET current_revision = $2 WHERE id = $1`, [taskId, n + 1]);
        return n + 1;
      }),
    closeTask: (o, id) => db.withTenant(o, async (q) => (await q(`UPDATE tasks SET status = 'closed' WHERE id = $1 AND status = 'open' RETURNING id`, [id])).rows.length === 1),
    openTasks: (o) =>
      db.withTenant(o, async (q) => {
        const ids = (await q(`SELECT id FROM tasks WHERE status = 'open' ORDER BY created_at, id`)).rows.map((r: any) => r.id);
        const out: Task[] = [];
        for (const id of ids) out.push((await loadTask(q, id))!);
        return out;
      }),
    task: (o, id) => db.withTenant(o, (q) => loadTask(q, id)),
    revisions: (o, id) => db.withTenant(o, async (q) => (await q(`SELECT * FROM task_revisions WHERE task_id = $1 ORDER BY revision`, [id])).rows.map(rev)),
    claimNotification: (o, id, n) =>
      db.withTenant(o, async (q) => (await q(`UPDATE task_revisions SET notified_at = clock_timestamp() WHERE task_id = $1 AND revision = $2 AND notified_at IS NULL RETURNING revision`, [id, n])).rows.length === 1),
    saveDraft: (o, d) =>
      db.withTenant(o, async (q) => {
        await q(`INSERT INTO drafts (org_id, id, task_id, revision, recipient, body) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`, [d.id, d.taskId, d.revision, d.recipient, d.body]);
      }),
    withdrawDrafts: (o, taskId, before) =>
      db.withTenant(o, async (q) => {
        await q(`UPDATE drafts SET status = 'withdrawn' WHERE task_id = $1 AND revision < $2`, [taskId, before]);
      }),
    drafts: (o, id) =>
      db.withTenant(o, async (q) => (await q(`SELECT * FROM drafts WHERE task_id = $1 ORDER BY revision, recipient`, [id])).rows.map((d: any) => ({ id: d.id, taskId: d.task_id, revision: d.revision, recipient: d.recipient, body: d.body, status: d.status }))),
  };
}
