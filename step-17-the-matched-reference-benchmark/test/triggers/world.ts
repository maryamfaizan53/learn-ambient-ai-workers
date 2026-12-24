// One simulated world for the dedupe and triggers suites: Neon (PGlite, real migrations, forced RLS), Nadia's duties
// confirmed, recorded model answers counted per tenant, the sources bundle, and the events queue.
import { confirm, requestChange } from "../../src/duties/duties.ts";
import { NADIA, NADIA_DUTIES } from "../../src/duties/nadia.ts";
import { createNeonDutyStore, createMemoryDutyStore, type DutyStore } from "../../src/duties/store.ts";
import type { BillsDeps, Proposal } from "../../src/duties/bills.ts";
import { createMemoryRecords, createNeonRecords, type RecordHooks, type Records } from "../../src/records/index.ts";
import { correctionsFor, type MemoryDeps } from "../../src/memory/corrections.ts";
import { pastFrom } from "../../src/memory/past.ts";
import type { MemoryRules } from "../../src/memory/rules.ts";
import { createMemoryCorrectionStore, createNeonCorrectionStore } from "../../src/memory/store.ts";
import { companyOf, guardSources, revokedFor } from "../../src/quarantine/guard.ts";
import { putAsideFor } from "../../src/quarantine/hold.ts";
import { samplePrincipals } from "../../src/identity/principals.ts";
import { activeStops } from "../../src/stops/stops.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { AT_0800, AT_0830, deps, fakeSources, recordedModel } from "../duties/harness.ts";
import { fakeQueue, KEY, publish } from "./queue-harness.ts";

export const SB = "sunrise-bakery";
export const CS = "crescent-sweets";
export const DAY_START = "2027-03-03T00:00:00+05:00";
export const DAY_END = "2027-03-04T00:00:00+05:00";

export type World = Awaited<ReturnType<typeof world>>;

export async function world(o: { neon?: boolean; answers?: Partial<Record<string, (Proposal | "refuse")[]>>; propose?: Partial<Record<string, BillsDeps["propose"]>>; hooks?: RecordHooks; leaseMs?: number; activate?: boolean; interrupt?: BillsDeps["interrupt"]; memoryRules?: MemoryRules } = {}) {
  const db = o.neon === false ? undefined : await pgliteTenantDb();
  const records: Records = db ? createNeonRecords(db, o.hooks, { now: () => new Date(clock.t).toISOString() }) : createMemoryRecords(o.hooks);
  const duties: DutyStore = db ? createNeonDutyStore(db) : createMemoryDutyStore();
  for (const d of NADIA_DUTIES) {
    const r = await requestChange(duties, NADIA, d.change, d.words);
    if (!r.ok) throw new Error(r.reason);
    if (o.activate !== false && d.activateNow) await confirm(duties, NADIA, r.dutyId, r.version, "haan");
  }
  const models: Record<string, ReturnType<typeof recordedModel>> = { [SB]: recordedModel(o.answers?.[SB] ?? [AT_0800, AT_0830]), [CS]: recordedModel(o.answers?.[CS] ?? [AT_0800]) };
  const notes: Record<string, { taskId: string; revision: number; text: string; deliverAt?: string }[]> = { [SB]: [], [CS]: [] };
  const sources: Record<string, ReturnType<typeof fakeSources>> = { [SB]: fakeSources(SB), [CS]: fakeSources(CS) };
  const queue = fakeQueue();
  const clock = { t: Date.parse(DAY_START) };
  const served = new Set([SB, CS]);
  // Step 9: what the owner confirmed, applied by her duty; empty unless a test keeps something.
  const corrections = db ? createNeonCorrectionStore(db) : createMemoryCorrectionStore();
  const at = () => new Date(clock.t).toISOString();
  const memory: MemoryDeps = { store: corrections, now: at, past: pastFrom(records, (t) => sources[t], at), ...(o.memoryRules ? { rules: o.memoryRules } : {}) };
  // Step 12: with a database, every world has the deployed worker's guard and its stops.
  const guarded = Object.fromEntries([SB, CS].map((t) => [t, db ? guardSources({ call: (...a) => sources[t].call(...a), close: async () => {} }, companyOf(samplePrincipals().find((p) => p.orgId === t)!), revokedFor(db, t, "watch-bills", at)) : undefined]));
  const billsFor = (tenant: string): BillsDeps =>
    deps({ orgId: tenant, records, sources: guarded[tenant] ?? sources[tenant], ...(db && guarded[tenant] ? { putAside: putAsideFor(db, records, tenant, guarded[tenant]!, () => {}) } : {}), propose: o.propose?.[tenant] ?? models[tenant].propose, ...(tenant === SB ? { duties } : {}), corrections: correctionsFor(corrections, duties, tenant, "watch-bills"), ...(o.leaseMs ? { leaseMs: o.leaseMs } : {}), ...(o.interrupt ? { interrupt: o.interrupt } : {}), clock: () => new Date(clock.t).toISOString() }, notes[tenant] as never);
  const intake = { signingKey: KEY, isTenant: (t: string) => served.has(t), billsFor, ...(db ? { stops: (t: string, now: string) => activeStops(db, t, now) } : {}), clock };
  return {
    db,
    records,
    duties,
    models,
    notes,
    sources,
    queue,
    clock,
    memory,
    intake,
    publish: (tenant: string, from = DAY_START, to = DAY_END) => publish(queue, tenant, from, to),
    drain: (until?: string) => queue.drain(intake, until ? Date.parse(until) : Infinity),
    /** Everything a person could see: tasks, revisions, drafts, inbox entries. */
    async snapshot(tenant: string) {
      const tasks = await records.openTasks(tenant);
      const out = [];
      for (const t of tasks) out.push({ id: t.id, revisions: (await records.revisions(tenant, t.id)).map((r) => ({ n: r.revision, options: r.options, notified: !!r.notifiedAt })), drafts: (await records.drafts(tenant, t.id)).map((d) => [d.revision, d.recipient, d.status]) });
      return { tasks: out, inbox: (await records.inbox(tenant)).map((e) => [e.actionKey, e.kind, e.deliverAt]) };
    },
  };
}
