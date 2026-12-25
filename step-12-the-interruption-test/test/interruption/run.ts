// Step 12: the interruption harness. It runs a stretch of the reference day and terminates the worker right after its nth
// database transaction: from that moment every call it makes fails, nothing is acknowledged, and what comes next is a new
// worker built from the database alone. The queue delivers again what was never acknowledged. `killAt` 0 never kills.
import { PGlite } from "@electric-sql/pglite";
import type { TenantDb } from "../../src/db/types.ts";
import type { SourcesClient } from "../../src/sources/client.ts";
import { principalOf } from "../../src/identity/principals.ts";
import { activeStops } from "../../src/stops/stops.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { bootWorker, DAY, setUpDuties, type DayModel } from "../replay/run.ts";
import { fakeQueue, KEY, publish } from "../triggers/queue-harness.ts";

export type Raw = Awaited<ReturnType<typeof pgliteTenantDb>>;
export class Killed extends Error {}
export const over = (raw: PGlite): Raw => ({
  raw,
  withTenant: (companyId, work) =>
    raw.transaction(async (tx) => {
      await tx.query("SET LOCAL ROLE ledger_app");
      await tx.query("SELECT set_config('app.company_id', $1, true)", [companyId]);
      return work((text, params) => tx.query(text, params) as never);
    }),
});
/** The day so far, copied: each kill starts from the same morning. */
export const copyOf = async (db: Raw) => over((await db.raw.clone()) as PGlite);

export async function stretch(db: Raw, model: DayModel, o: { from: string; to: string; killAt?: number; copies?: number; only?: string[]; sources?: () => SourcesClient; extra?: (q: ReturnType<typeof fakeQueue>) => Promise<void> }) {
  const at = (hm: string) => Date.parse(`${DAY.date}T${hm}:00+05:00`);
  const clock = { t: at(o.from) };
  let count = 0, dead = false, kills = 0;
  /** The steps that wrote a task, a revision, a draft or an inbox entry: right after one, the work is half done. */
  const writes: number[] = [];
  /** One process's connection. It dies with its process. */
  const connection = (): TenantDb => {
    let gone = false;
    return {
      async withTenant(c, work) {
        if (gone) throw new Killed();
        let wrote = false;
        const r = await db.withTenant(c, (q) => work((text, params) => ((wrote ||= /\b(INSERT INTO|UPDATE) (tasks|task_revisions|drafts|inbox_entries)\b/.test(text)), q(text, params))));
        if (wrote) writes.push(count + 1);
        if (++count === o.killAt) {
          gone = dead = true;
          kills++;
          throw new Killed();
        }
        return r;
      },
    } as TenantDb;
  };
  let conn = connection();
  let w = bootWorker(conn, model, clock, [], o.sources);
  const alive = () => {
    if (dead) {
      dead = false;
      conn = connection();
      w = bootWorker(conn, model, clock, [], o.sources);
    }
    return w;
  };
  const q = fakeQueue();
  for (let i = 0; i < (o.copies ?? 1); i++) await publish(q, DAY.tenant, new Date(at(o.from)).toISOString(), new Date(at(o.to) + 60_000).toISOString());
  if (o.only) q.pending = q.pending.filter((m) => o.only!.includes(String(((m.body as { item: { source_id?: string } }).item).source_id)));
  await o.extra?.(q);
  const intake = { signingKey: KEY, isTenant: (x: string) => x === DAY.tenant, billsFor: () => alive().bills, principalOf: (x: string) => principalOf((alive(), conn), x), stops: (x: string, t: string) => activeStops((alive(), conn), x, t), clock };
  for (let t = at(o.from); t <= at(o.to) + 30 * 60_000; t += 15 * 60_000) {
    await q.drain(intake, t);
    clock.t = Math.max(clock.t, t);
    try {
      await alive().tick(t);
    } catch (e) {
      if (!(e instanceof Killed) && !dead) throw e; // the Cron comes again in 15 minutes
    }
  }
  if (q.dlq.length || q.pending.length) throw new Error("an event was lost");
  return { transactions: count, writes, kills, clock, worker: () => alive() };
}

/** The records as a person would check them, with nothing in it that a second try may change (times and money spent). */
export async function records(db: Raw): Promise<Record<string, unknown[]>> {
  const all = (sql: string) => db.withTenant(DAY.tenant, async (q) => (await q(sql)).rows);
  return {
    tasks: await all(`SELECT id, status, current_revision FROM tasks ORDER BY id`),
    revisions: await all(`SELECT task_id, revision, (SELECT jsonb_agg(o->>'id') FROM jsonb_array_elements(options) o) AS options, flags, reason FROM task_revisions ORDER BY 1, 2`),
    drafts: await all(`SELECT id, recipient, body, status FROM drafts ORDER BY id`),
    inbox: await all(`SELECT action_key, kind, split_part(text, ' (late: ', 1) AS text FROM inbox_entries ORDER BY action_key`),
    events: await all(`SELECT key, status, decision->>'action' AS action, decision->>'class' AS class FROM event_keys ORDER BY key`),
    activity: await all(`SELECT action_key, action FROM activity_records ORDER BY action_key`),
    kept: await all(`SELECT event_key, summary FROM brief_items ORDER BY event_key`),
    quarantined: await all(`SELECT event_key, warning FROM quarantined_items ORDER BY event_key`),
    stops: await all(`SELECT scope, target, duty, lifted_at IS NULL AS open FROM stop_records ORDER BY 1, 2, 3`),
  };
}

/** The bakery on the morning of the day, up to `until`, with nothing interrupted. */
export async function morning(model: DayModel, until?: string): Promise<Raw> {
  const db = await pgliteTenantDb();
  const clock = { t: Date.parse(`${DAY.date}T00:00:00+05:00`) };
  await setUpDuties(bootWorker(db, model, clock, []).duties);
  if (until) await stretch(db, model, { from: "00:00", to: until });
  return db;
}
