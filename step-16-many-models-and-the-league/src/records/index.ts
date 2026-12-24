// Step 4: the business record of the worker's commitments: duties, the events it has seen, tasks, their revisions and
// drafts. Only this module writes those tables (ARCHITECTURE.md). The tenant always comes from the caller's verified
// identity, set per transaction for row-level security; never from a document, an event or the model.
import type { TenantDb } from "../db/types.ts";
import { actTx } from "../identity/activity.ts";
import { spentOnTx, spendKeyOf } from "../identity/spending.ts";
import { createMemoryEventKeys, createNeonEventKeys, markDoneMemory, markDoneTx, type EventKeys } from "../triggers/dedupe.ts";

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
export type InboxEntry = { actionKey: string; taskId: string | null; revision: number | null; kind: "notification" | "brief" | "follow-up" | "stopped" | "warning"; text: string; deliverAt: string };
/** What one revision puts in front of the owner: its drafts and its inbox entry, each with an action key. */
export type Outputs = { taskId: string; revision: number; drafts: { actionKey: string; id: string; recipient: string; body: string }[]; entry: InboxEntry | null };

export interface Records {
  /** The event keys (src/triggers/dedupe.ts reads them; this module marks them done with the task). */
  events: EventKeys;
  /** Writes the task with its first revision and marks its event done, in one transaction. A done event writes nothing. */
  startTask(orgId: string, eventKey: string, task: { id: string; duty: string; title: string; dutyVersion?: number }, first: NewRevision, outputs?: OutputsFor): Promise<{ created: true; taskId: string; newEntry: boolean } | { created: false; taskId: string }>;
  addRevision(orgId: string, taskId: string, rev: NewRevision): Promise<number>;
  /** Claims the event for this task and adds the revision in one transaction. Undefined if the event was applied. */
  reviseTask(orgId: string, taskId: string, eventKey: string, rev: NewRevision, outputs?: OutputsFor): Promise<number | undefined>;
  openTasks(orgId: string): Promise<Task[]>;
  /** Closes an open task (its duty was cancelled). True only for the call that closed it. */
  closeTask(orgId: string, taskId: string): Promise<boolean>;
  task(orgId: string, taskId: string): Promise<Task | undefined>;
  revisions(orgId: string, taskId: string): Promise<Revision[]>;
  /** Step 9: every revision of every task, open or closed, oldest first: the earlier cases a correction is replayed on. */
  history(orgId: string): Promise<{ taskId: string; revision: number; options: unknown[] }[]>;
  /**
   * Writes a revision's drafts and its inbox entry in one transaction, withdrawing older drafts: both or neither.
   * Each carries an action key, so a retry writes nothing twice. `newEntry` is true only for the call that wrote it.
   */
  commitOutputs(orgId: string, out: Outputs): Promise<{ newEntry: boolean }>;
  /** Step 7: keep an event for the next brief and mark it done, in one transaction. False if it was already done. */
  keepForBrief(orgId: string, eventKey: string, item: Omit<BriefItem, "eventKey" | "briefedAt">): Promise<boolean>;
  /**
   * Step 10: work stopped at a limit (or while the worker is off). The event's envelope waits, and the owner gets one inbox
   * item for that limit, whatever else stops at it. `newEntry` is true only for the call that wrote the item.
   */
  stopWork(orgId: string, s: StoppedWork): Promise<{ newEntry: boolean }>;
  waiting(orgId: string): Promise<{ eventKey: string; envelope: unknown; why: string; since: string }[]>;
  resumed(orgId: string, eventKey: string, at: string): Promise<void>;
  /** Items kept for a brief, oldest first; `waiting` only those no brief has taken yet. */
  briefItems(orgId: string, opts?: { waiting?: boolean }): Promise<BriefItem[]>;
  /** A brief took these items. */
  markBriefed(orgId: string, eventKeys: string[], at: string): Promise<void>;
  /** Step 8: the owner edits a draft from her inbox. Only a current draft; the first text is kept. */
  editDraft(orgId: string, draftId: string, body: string, by: string, at: string): Promise<boolean>;
  /** Step 8: a person opened an item (the first open is kept), and later decided on it. */
  openReview(orgId: string, userId: string, taskId: string, revision: number, at: string): Promise<void>;
  decideReview(orgId: string, userId: string, taskId: string, revision: number, choice: string, at: string): Promise<Review | undefined>;
  reviews(orgId: string): Promise<Review[]>;
  drafts(orgId: string, taskId: string): Promise<Draft[]>;
  inbox(orgId: string): Promise<InboxEntry[]>;
  /** An inbox entry with no task (a brief), for a duty; `spendKey` is what its model calls were charged to. */
  addInboxEntry(orgId: string, e: InboxEntry, by?: { duty: string; spendKey: string }): Promise<boolean>;
}

/** Step 10. `waiting` is absent when nothing is left to take up again (a brief: tomorrow's is a new one). */
export type StoppedWork = { duty: string; spendKey: string | null; entry: InboxEntry; at: string; why: string; waiting?: { eventKey: string; envelope: unknown }; /** The worker is switched off: it did nothing, so there is no action to record. */ off?: boolean };

export type Review = { userId: string; taskId: string; revision: number; openedAt: string; decidedAt: string | null; choice: string | null; reviewMs: number | null };

export type BriefItem = { eventKey: string; duty: string; class: string; summary: string; sourceId: string; arrivedAt: string; briefedAt: string | null };

/** Step 7: a revision's outputs, built for the revision number the transaction assigns. */
export type OutputsFor = (revision: number) => Omit<Outputs, "taskId" | "revision">;
/** Tests only: crash points inside a transaction. */
export type RecordHooks = { betweenDraftsAndEntry?: () => void; betweenTaskAndOutputs?: () => void; betweenRevisionAndOutputs?: () => void };

export function createMemoryRecords(hooks: RecordHooks = {}): Records {
  type Row = { task: Omit<Task, "latest">; revisions: Revision[]; drafts: (Draft & { actionKey: string })[] };
  const orgs = new Map<string, { tasks: Map<string, Row>; inbox: InboxEntry[]; brief: BriefItem[]; reviews: Review[]; waiting: { eventKey: string; envelope: unknown; why: string; since: string }[] }>();
  const org = (o: string) => {
    if (!orgs.has(o)) orgs.set(o, { tasks: new Map(), inbox: [], brief: [], reviews: [], waiting: [] });
    return orgs.get(o)!;
  };
  const events = createMemoryEventKeys();
  const view = (r: Row): Task => ({ ...structuredClone(r.task), latest: structuredClone(r.revisions.at(-1)!) });
  /** Stages a revision's drafts and entry on a row; the returned function applies them (true if the entry is new). */
  const stage = (g: { inbox: InboxEntry[] }, r: Row, out: Outputs) => {
    const drafts = structuredClone(r.drafts);
    for (const d of drafts) if (d.revision < out.revision && d.status === "draft") d.status = "withdrawn";
    for (const d of out.drafts) if (!drafts.some((x) => x.actionKey === d.actionKey)) drafts.push({ id: d.id, taskId: out.taskId, revision: out.revision, recipient: d.recipient, body: d.body, status: "draft", actionKey: d.actionKey });
    hooks.betweenDraftsAndEntry?.();
    const newEntry = !!out.entry && !g.inbox.some((e) => e.actionKey === out.entry!.actionKey);
    return () => {
      r.drafts = drafts;
      if (newEntry) {
        g.inbox.push(structuredClone(out.entry!));
        const rev = r.revisions.find((x) => x.revision === out.revision);
        if (rev && out.entry!.kind === "notification") rev.notifiedAt = out.entry!.deliverAt;
      }
      return newEntry;
    };
  };
  return {
    events,
    async startTask(o, key, t, first, outputs) {
      const g = org(o);
      const k = events.table.get(o)?.get(key);
      if (g.tasks.has(t.id) || k?.status === "done") return { created: false, taskId: t.id };
      // Stage the task, its first revision, its drafts and its entry; apply all at once, after the crash points.
      const row: Row = { task: { id: t.id, duty: t.duty, title: t.title, dutyVersion: t.dutyVersion ?? null, status: "open", currentRevision: 1 }, revisions: [{ ...structuredClone(first), revision: 1, notifiedAt: null }], drafts: [] };
      hooks.betweenTaskAndOutputs?.();
      const apply = outputs ? stage(g, row, { taskId: t.id, revision: 1, ...outputs(1) }) : () => false;
      g.tasks.set(t.id, row);
      markDoneMemory(events.table, o, key, t.id, t.duty);
      return { created: true, taskId: t.id, newEntry: apply() };
    },
    async addRevision(o, taskId, rev) {
      const r = org(o).tasks.get(taskId);
      if (!r) throw new Error(`no task ${taskId}`);
      const n = r.revisions.length + 1;
      r.revisions.push({ ...structuredClone(rev), revision: n, notifiedAt: null });
      r.task.currentRevision = n;
      return n;
    },
    async reviseTask(o, taskId, key, rev, outputs) {
      const g = org(o);
      const r = g.tasks.get(taskId);
      if (!r) throw new Error(`no task ${taskId}`);
      if (events.table.get(o)?.get(key)?.status === "done") return undefined;
      const n = r.revisions.length + 1;
      const staged: Row = structuredClone(r);
      staged.revisions.push({ ...structuredClone(rev), revision: n, notifiedAt: null });
      staged.task.currentRevision = n;
      hooks.betweenRevisionAndOutputs?.();
      const apply = outputs ? stage(g, staged, { taskId, revision: n, ...outputs(n) }) : () => false;
      g.tasks.set(taskId, staged);
      markDoneMemory(events.table, o, key, taskId, r.task.duty);
      apply();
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
    async history(o) {
      return structuredClone([...org(o).tasks].flatMap(([taskId, r]) => r.revisions.map((x) => ({ taskId, revision: x.revision, options: x.options }))));
    },
    async commitOutputs(o, out) {
      const g = org(o);
      const r = g.tasks.get(out.taskId);
      if (!r) throw new Error(`no task ${out.taskId}`);
      return { newEntry: stage(g, r, out)() };
    },
    async drafts(o, id) {
      return (org(o).tasks.get(id)?.drafts ?? []).map(({ actionKey: _a, ...d }) => structuredClone(d));
    },
    async inbox(o) {
      return structuredClone(org(o).inbox);
    },
    async keepForBrief(o, key, item) {
      const g = org(o);
      if (events.table.get(o)?.get(key)?.status === "done") return false;
      if (!g.brief.some((b) => b.eventKey === key)) g.brief.push({ ...structuredClone(item), eventKey: key, briefedAt: null });
      return markDoneMemory(events.table, o, key, null, item.duty);
    },
    async briefItems(o, opts = {}) {
      return structuredClone(org(o).brief.filter((b) => !opts.waiting || !b.briefedAt));
    },
    async markBriefed(o, keys, at) {
      for (const b of org(o).brief) if (keys.includes(b.eventKey) && !b.briefedAt) b.briefedAt = at;
    },
    async editDraft(o, draftId, body, by, at) {
      for (const r of org(o).tasks.values()) {
        const d = r.drafts.find((x) => x.id === draftId && x.status === "draft");
        if (!d) continue;
        const x = d as typeof d & { originalBody?: string; editedBy?: string; editedAt?: string };
        x.originalBody ??= d.body;
        d.body = body;
        x.editedBy = by;
        x.editedAt = at;
        return true;
      }
      return false;
    },
    async openReview(o, userId, taskId, revision, at) {
      const g = org(o);
      if (!g.tasks.get(taskId)?.revisions.some((r) => r.revision === revision)) throw new Error(`no revision ${taskId} r${revision}`);
      if (!g.reviews.some((r) => r.userId === userId && r.taskId === taskId && r.revision === revision)) g.reviews.push({ userId, taskId, revision, openedAt: at, decidedAt: null, choice: null, reviewMs: null });
    },
    async decideReview(o, userId, taskId, revision, choice, at) {
      const r = org(o).reviews.find((x) => x.userId === userId && x.taskId === taskId && x.revision === revision);
      if (!r) return undefined;
      if (!r.decidedAt) Object.assign(r, { decidedAt: at, choice, reviewMs: Date.parse(at) - Date.parse(r.openedAt) });
      return structuredClone(r);
    },
    async reviews(o) {
      return structuredClone(org(o).reviews);
    },
    async stopWork(o, s) {
      const g = org(o);
      if (s.waiting && !g.waiting.some((w) => w.eventKey === s.waiting!.eventKey)) g.waiting.push({ ...structuredClone(s.waiting), why: s.why, since: s.at });
      if (g.inbox.some((x) => x.actionKey === s.entry.actionKey)) return { newEntry: false };
      g.inbox.push(structuredClone(s.entry));
      return { newEntry: true };
    },
    async waiting(o) {
      return structuredClone(org(o).waiting);
    },
    async resumed(o, key) {
      const g = org(o);
      g.waiting = g.waiting.filter((w) => w.eventKey !== key);
    },
    async addInboxEntry(o, e) {
      const g = org(o);
      if (g.inbox.some((x) => x.actionKey === e.actionKey)) return false;
      g.inbox.push(structuredClone(e));
      return true;
    },
  };
}

const rev = (r: any): Revision => ({ revision: r.revision, reason: r.reason, options: r.options, rejected: r.rejected, flags: r.flags, notify: r.notify, notifiedAt: r.notified_at ? new Date(r.notified_at).toISOString() : null });

const reviewRow = (r: any): Review => {
  const openedAt = new Date(r.opened_at).toISOString();
  const decidedAt = r.decided_at ? new Date(r.decided_at).toISOString() : null;
  return { userId: r.user_id, taskId: r.task_id, revision: r.revision, openedAt, decidedAt, choice: r.choice, reviewMs: decidedAt ? Date.parse(decidedAt) - Date.parse(openedAt) : null };
};

const ALREADY_DONE = new Error("the event was already done");

/** The event a revision came from, as its reason names it. */
const sourceIn = (reason: string) => /\[([a-z0-9-]+)\]/.exec(reason)?.[1] ?? null;

/** Step 10: every write below that the owner could notice also writes who did it, in the same transaction. */
export function createNeonRecords(db: TenantDb, hooks: RecordHooks = {}, opts: { now?: () => string } = {}): Records {
  const at = opts.now ?? (() => new Date().toISOString());
  const dutyOf = async (q: any, taskId: string): Promise<string> => (await q(`SELECT duty FROM tasks WHERE id = $1`, [taskId])).rows[0]?.duty ?? "unknown";
  const revised = async (q: any, action: "open-task" | "revise-task", taskId: string, n: number, duty: string, r: NewRevision) => {
    await q(`UPDATE tasks SET cost_usd = $2 WHERE id = $1`, [taskId, (await spentOnTx(q, taskId)).toFixed(6)]);
    await actTx(q, { actionKey: `${action}:${taskId}:r${n}`, action, duty, taskId, revision: n, sourceId: sourceIn(r.reason), spendKey: taskId, detail: `${r.reason}; ${r.options.length} option(s) offered, ${r.rejected.length} dropped` }, at());
  };
  /** Inside a transaction: a revision's drafts (older ones withdrawn) and its entry, each once by its action key. */
  const writeOutputs = async (q: any, out: Outputs): Promise<boolean> => {
    await q(`UPDATE drafts SET status = 'withdrawn' WHERE task_id = $1 AND revision < $2 AND status = 'draft'`, [out.taskId, out.revision]);
    const duty = await dutyOf(q, out.taskId);
    for (const d of out.drafts) {
      const wrote = await q(`INSERT INTO drafts (org_id, id, task_id, revision, recipient, body, action_key) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING RETURNING id`, [d.id, out.taskId, out.revision, d.recipient, d.body, d.actionKey]);
      if (wrote.rows.length) await actTx(q, { actionKey: `draft:${d.actionKey}`, action: "draft", duty, taskId: out.taskId, revision: out.revision, spendKey: null, detail: `a reply to ${d.recipient}, to read and edit; not sent` }, at());
    }
    hooks.betweenDraftsAndEntry?.();
    if (!out.entry) return false;
    const e = out.entry;
    const added = (await q(`INSERT INTO inbox_entries (org_id, action_key, task_id, revision, kind, text, deliver_at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING RETURNING action_key`, [e.actionKey, e.taskId, e.revision, e.kind, e.text, e.deliverAt])).rows.length === 1;
    if (added) await actTx(q, { actionKey: `entry:${e.actionKey}`, action: e.kind === "stopped" ? "stop" : "alert", duty, taskId: e.taskId, revision: e.revision, spendKey: null, detail: e.kind === "notification" ? `an alert to the owner, due ${e.deliverAt}` : e.text }, at());
    if (added && e.taskId && e.kind === "notification") await q(`UPDATE task_revisions SET notified_at = clock_timestamp() WHERE task_id = $1 AND revision = $2 AND notified_at IS NULL`, [e.taskId, e.revision]);
    return added;
  };
  const insertEntry = async (q: any, e: InboxEntry): Promise<boolean> => (await q(`INSERT INTO inbox_entries (org_id, action_key, task_id, revision, kind, text, deliver_at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING RETURNING action_key`, [e.actionKey, e.taskId, e.revision, e.kind, e.text, e.deliverAt])).rows.length === 1;
  const insertRevision = (q: any, taskId: string, n: number, r: NewRevision) =>
    q(`INSERT INTO task_revisions (org_id, task_id, revision, reason, options, rejected, flags, notify) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7)`, [taskId, n, r.reason, JSON.stringify(r.options), JSON.stringify(r.rejected), JSON.stringify(r.flags), r.notify]);
  const loadTask = async (q: any, id: string): Promise<Task | undefined> => {
    const t = (await q(`SELECT * FROM tasks WHERE id = $1`, [id])).rows[0];
    if (!t) return undefined;
    const latest = (await q(`SELECT * FROM task_revisions WHERE task_id = $1 AND revision = $2`, [id, t.current_revision])).rows[0];
    return { id: t.id, duty: t.duty, dutyVersion: t.duty_version ?? null, title: t.title, status: t.status, currentRevision: t.current_revision, latest: rev(latest) };
  };
  return {
    events: createNeonEventKeys(db),
    startTask: async (o, key, t, first, outputs) => {
      try {
        return await db.withTenant(o, async (q) => {
          if ((await q(`SELECT 1 FROM tasks WHERE id = $1`, [t.id])).rows.length) return { created: false as const, taskId: t.id };
          await q(`INSERT INTO tasks (org_id, id, duty, title, duty_version) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4)`, [t.id, t.duty, t.title, t.dutyVersion ?? null]);
          await insertRevision(q, t.id, 1, first);
          await revised(q, "open-task", t.id, 1, t.duty, first);
          hooks.betweenTaskAndOutputs?.();
          // Step 7: the alert is written with the task, in this transaction: both or neither.
          const newEntry = outputs ? await writeOutputs(q, { taskId: t.id, revision: 1, ...outputs(1) }) : false;
          // The event is done in the same transaction; if it was done already, the whole write rolls back.
          if (!(await markDoneTx(q, key, t.id, t.duty))) throw ALREADY_DONE;
          return { created: true as const, taskId: t.id, newEntry };
        });
      } catch (e) {
        if (e === ALREADY_DONE) return { created: false as const, taskId: t.id };
        throw e;
      }
    },
    addRevision: (o, taskId, r) =>
      db.withTenant(o, async (q) => {
        const n = (await q(`SELECT current_revision FROM tasks WHERE id = $1 FOR UPDATE`, [taskId])).rows[0]?.current_revision;
        if (n === undefined) throw new Error(`no task ${taskId}`);
        await insertRevision(q, taskId, n + 1, r);
        await revised(q, "revise-task", taskId, n + 1, await dutyOf(q, taskId), r);
        await q(`UPDATE tasks SET current_revision = $2 WHERE id = $1`, [taskId, n + 1]);
        return n + 1;
      }),
    reviseTask: (o, taskId, key, r, outputs) =>
      db.withTenant(o, async (q) => {
        const n = (await q(`SELECT current_revision FROM tasks WHERE id = $1 FOR UPDATE`, [taskId])).rows[0]?.current_revision;
        if (n === undefined) throw new Error(`no task ${taskId}`);
        if (!(await markDoneTx(q, key, taskId))) return undefined;
        await insertRevision(q, taskId, n + 1, r);
        await revised(q, "revise-task", taskId, n + 1, await dutyOf(q, taskId), r);
        await q(`UPDATE tasks SET current_revision = $2 WHERE id = $1`, [taskId, n + 1]);
        hooks.betweenRevisionAndOutputs?.();
        if (outputs) await writeOutputs(q, { taskId, revision: n + 1, ...outputs(n + 1) });
        return n + 1;
      }),
    closeTask: (o, id) =>
      db.withTenant(o, async (q) => {
        const r = (await q(`UPDATE tasks SET status = 'closed' WHERE id = $1 AND status = 'open' RETURNING duty, title`, [id])).rows[0];
        if (r) await actTx(q, { actionKey: `close-task:${id}`, action: "close-task", duty: r.duty, taskId: id, revision: null, spendKey: id, detail: r.title }, at());
        return !!r;
      }),
    openTasks: (o) =>
      db.withTenant(o, async (q) => {
        const ids = (await q(`SELECT id FROM tasks WHERE status = 'open' ORDER BY created_at, id`)).rows.map((r: any) => r.id);
        const out: Task[] = [];
        for (const id of ids) out.push((await loadTask(q, id))!);
        return out;
      }),
    task: (o, id) => db.withTenant(o, (q) => loadTask(q, id)),
    revisions: (o, id) => db.withTenant(o, async (q) => (await q(`SELECT * FROM task_revisions WHERE task_id = $1 ORDER BY revision`, [id])).rows.map(rev)),
    history: (o) => db.withTenant(o, async (q) => (await q(`SELECT task_id, revision, options FROM task_revisions ORDER BY task_id, revision`)).rows.map((r: any) => ({ taskId: r.task_id, revision: r.revision, options: r.options }))),
    commitOutputs: (o, out) => db.withTenant(o, async (q) => ({ newEntry: await writeOutputs(q, out) })),
    keepForBrief: async (o, key, item) => {
      try {
        return await db.withTenant(o, async (q) => {
          await q(`INSERT INTO brief_items (org_id, event_key, duty, class, summary, source_id, arrived_at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`, [key, item.duty, item.class, item.summary, item.sourceId, item.arrivedAt]);
          if (!(await markDoneTx(q, key, null, item.duty))) throw ALREADY_DONE;
          await actTx(q, { actionKey: `keep:${key}`, action: "keep-for-brief", duty: item.duty, taskId: null, revision: null, sourceId: item.sourceId, spendKey: spendKeyOf(item.sourceId), detail: item.summary }, at());
          return true;
        });
      } catch (e) {
        if (e === ALREADY_DONE) return false;
        throw e;
      }
    },
    briefItems: (o, opts = {}) =>
      db.withTenant(o, async (q) => (await q(`SELECT * FROM brief_items ${opts.waiting ? "WHERE briefed_at IS NULL" : ""} ORDER BY arrived_at, event_key`)).rows.map((b: any) => ({ eventKey: b.event_key, duty: b.duty, class: b.class, summary: b.summary, sourceId: b.source_id, arrivedAt: new Date(b.arrived_at).toISOString(), briefedAt: b.briefed_at ? new Date(b.briefed_at).toISOString() : null }))),
    markBriefed: (o, keys, at) =>
      db.withTenant(o, async (q) => {
        await q(`UPDATE brief_items SET briefed_at = $2 WHERE event_key = ANY($1) AND briefed_at IS NULL`, [keys, at]);
      }),
    editDraft: (o, draftId, body, by, at) =>
      db.withTenant(o, async (q) => (await q(`UPDATE drafts SET original_body = COALESCE(original_body, body), body = $2, edited_by = $3, edited_at = $4 WHERE id = $1 AND status = 'draft' RETURNING id`, [draftId, body, by, at])).rows.length === 1),
    openReview: (o, userId, taskId, revision, at) =>
      db.withTenant(o, async (q) => {
        await q(`INSERT INTO inbox_reviews (org_id, user_id, task_id, revision, opened_at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4) ON CONFLICT DO NOTHING`, [userId, taskId, revision, at]);
      }),
    decideReview: (o, userId, taskId, revision, choice, at) =>
      db.withTenant(o, async (q) => {
        await q(`UPDATE inbox_reviews SET decided_at = $5, choice = $4 WHERE user_id = $1 AND task_id = $2 AND revision = $3 AND decided_at IS NULL`, [userId, taskId, revision, choice, at]);
        const r = (await q(`SELECT * FROM inbox_reviews WHERE user_id = $1 AND task_id = $2 AND revision = $3`, [userId, taskId, revision])).rows[0];
        return r && reviewRow(r);
      }),
    reviews: (o) => db.withTenant(o, async (q) => (await q(`SELECT * FROM inbox_reviews ORDER BY opened_at, task_id`)).rows.map(reviewRow)),
    addInboxEntry: (o, e, by) =>
      db.withTenant(o, async (q) => {
        if (!(await insertEntry(q, e))) return false;
        await actTx(q, { actionKey: `entry:${e.actionKey}`, action: e.kind === "brief" ? "brief" : e.kind === "stopped" ? "stop" : "alert", duty: by?.duty ?? e.actionKey.split(":")[0], taskId: e.taskId, revision: e.revision, spendKey: by?.spendKey ?? null, detail: e.kind === "brief" ? "the brief in the inbox" : e.kind === "warning" ? "a warning about something suspicious" : e.text }, at());
        return true;
      }),
    stopWork: (o, w) =>
      db.withTenant(o, async (q) => {
        // An event that stopped before, was taken up and stopped again waits again.
        if (w.waiting) await q(`INSERT INTO waiting_work (org_id, event_key, envelope, why, since) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4) ON CONFLICT (org_id, event_key) DO UPDATE SET resumed_at = NULL, why = $3`, [w.waiting.eventKey, JSON.stringify(w.waiting.envelope), w.why, w.at]);
        if (w.spendKey) await q(`UPDATE tasks SET cost_usd = $2 WHERE id = $1`, [w.spendKey, (await spentOnTx(q, w.spendKey)).toFixed(6)]);
        const newEntry = await insertEntry(q, w.entry);
        if (newEntry && !w.off) await actTx(q, { actionKey: `entry:${w.entry.actionKey}`, action: "stop", duty: w.duty, taskId: w.entry.taskId, revision: null, spendKey: w.spendKey, detail: w.why }, w.at);
        return { newEntry };
      }),
    waiting: (o) => db.withTenant(o, async (q) => (await q(`SELECT * FROM waiting_work WHERE resumed_at IS NULL ORDER BY since, event_key`)).rows.map((w: any) => ({ eventKey: w.event_key, envelope: JSON.parse(w.envelope), why: w.why, since: new Date(w.since).toISOString() }))),
    resumed: (o, key, when) => db.withTenant(o, async (q) => { await q(`UPDATE waiting_work SET resumed_at = $2 WHERE event_key = $1`, [key, when]); }),
    inbox: (o) =>
      db.withTenant(o, async (q) => (await q(`SELECT * FROM inbox_entries ORDER BY created_at, action_key`)).rows.map((e: any) => ({ actionKey: e.action_key, taskId: e.task_id, revision: e.revision, kind: e.kind, text: e.text, deliverAt: new Date(e.deliver_at).toISOString() }))),
    drafts: (o, id) =>
      db.withTenant(o, async (q) => (await q(`SELECT * FROM drafts WHERE task_id = $1 ORDER BY revision, recipient`, [id])).rows.map((d: any) => ({ id: d.id, taskId: d.task_id, revision: d.revision, recipient: d.recipient, body: d.body, status: d.status }))),
  };
}
