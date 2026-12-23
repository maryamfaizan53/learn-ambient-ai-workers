// Step 6: how the deployed worker wires triggers. `queue` is the events consumer (the only entry for source events);
// `tick` runs on the 15-minute Cron. Both build their dependencies from the Worker's own env: the tenant comes from
// the signed envelope (re-checked) or the worker's list of companies, never from a request.
//
// Until step 3's qualification rule is decided, the port has no qualified route, so every model call is refused and
// the task records the refusal: safe, and visible. Nothing here pays or sends anything.
import { neonTenantDb } from "../db/neon.ts";
import { DUTY as BILLS_DUTY, portProposer, type BillsDeps } from "../duties/bills.ts";
import { interruptClassifier, portClassifier } from "../interrupt/classify.ts";
import type { TenantDb } from "../db/types.ts";
import type { DutyStore } from "../duties/store.ts";
import { INTERRUPT_RULES } from "../interrupt/rules.ts";
import { runBrief } from "./brief.ts";
import { DISAGREEMENT_RULE } from "../duties/disagreement-rule.ts";
import { createNeonDutyStore } from "../duties/store.ts";
import { adapterConfigFromEnv, createPort } from "../models/port.ts";
import { createNeonOutboundLog } from "../models/outbound-log.ts";
import { createNeonRecords } from "../records/index.ts";
import { connectSources, type SourcesClient } from "../sources/client.ts";
import { handleBatch, type QueueMessage } from "./intake.ts";
import { TenantClock } from "./schedule.ts";
import { createNeonScheduleStore } from "./schedule-store.ts";
import { onTick } from "./tick.ts";

export type TriggerEnv = {
  DATABASE_URL: string;
  EVENTS_SIGNING_KEY?: string; // a secret, the same value as the sources Worker's
  SOURCES_URL?: string; // the sources Worker's /mcp URL
  SOURCES_TOKENS_BY_TENANT?: string; // a secret: {"<tenant>":"<token>"}, the worker's own tokens to the sources
  TENANT_CLOCKS?: string; // a var: [{"tenant":"sunrise-bakery","timeZone":"Asia/Karachi"}]
  [k: string]: unknown;
};

function tenants(env: TriggerEnv): TenantClock[] {
  try {
    return TenantClock.array().parse(JSON.parse(env.TENANT_CLOCKS ?? "[]"));
  } catch {
    return [];
  }
}

function sourcesFor(env: TriggerEnv) {
  const tokens = JSON.parse(env.SOURCES_TOKENS_BY_TENANT ?? "{}") as Record<string, string>;
  const open = new Map<string, Promise<SourcesClient>>();
  return {
    get(tenant: string) {
      if (!env.SOURCES_URL || !Object.hasOwn(tokens, tenant)) throw new Error("no sources for this tenant");
      if (!open.has(tenant)) open.set(tenant, connectSources({ url: env.SOURCES_URL, token: tokens[tenant] }));
      return open.get(tenant)!;
    },
    async closeAll() {
      for (const p of open.values()) await (await p).close().catch(() => {});
    },
  };
}

/** Step 9: the owner's active corrections for a duty, given by the Worker: intake can read them and never write one. */
export type ReadCorrections = (db: TenantDb, duties: DutyStore, tenant: string, duty: string) => NonNullable<BillsDeps["corrections"]>;

/** Step 9: what the owner is asked to confirm again, given by the Worker for the morning brief. */
export type ReadEnded = (db: TenantDb, duties: DutyStore, tenant: string, duty: string) => (now: string) => Promise<string | undefined>;

export async function queue(batch: { messages: readonly QueueMessage[] }, env: TriggerEnv, corrections: ReadCorrections): Promise<void> {
  if (!env.EVENTS_SIGNING_KEY) {
    for (const m of batch.messages) m.retry({ delaySeconds: 300 }); // not configured: keep the events, touch nothing
    return;
  }
  const db = neonTenantDb(env.DATABASE_URL);
  const sources = sourcesFor(env);
  try {
    const records = createNeonRecords(db);
    const duties = createNeonDutyStore(db);
    const port = createPort({ config: adapterConfigFromEnv(env as Record<string, string | undefined>), log: createNeonOutboundLog(db), routes: {}, isQualified: () => false });
    const served = new Set(tenants(env).map((t) => t.tenant));
    const billsFor = async (tenant: string): Promise<BillsDeps> => ({ orgId: tenant, records, duties, sources: await sources.get(tenant), propose: portProposer(port, tenant), rule: DISAGREEMENT_RULE, corrections: corrections(db, duties, tenant, BILLS_DUTY), interrupt: { rule: INTERRUPT_RULES.duties[BILLS_DUTY], classify: interruptClassifier(portClassifier(port, tenant)) }, privateWords: [], notify: (n) => console.log(JSON.stringify({ at: "notify", tenant, task: n.taskId, revision: n.revision, deliverAt: n.deliverAt })) });
    const r = await handleBatch(batch.messages, { signingKey: env.EVENTS_SIGNING_KEY, isTenant: (t) => served.has(t), billsFor, now: () => new Date().toISOString() });
    console.log(JSON.stringify({ at: "intake", ...r }));
  } finally {
    await sources.closeAll();
    await db.end();
  }
}

export async function tick(at: number, env: TriggerEnv, ended: ReadEnded): Promise<void> {
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    // Step 7: the morning brief runs, with what was kept for it. Its own answer needs a qualified model route (step 3's
    // rule); until one is qualified, the brief lists only what was kept and says so. Other scheduled duties are logged.
    const records = createNeonRecords(db);
    const ask = async () => ({ text: "Morning brief. (No model is qualified for the brief yet, so this lists only what was kept for it.)" });
    const duties = createNeonDutyStore(db);
    const r = await onTick({
      tenants: tenants(env),
      duties,
      runs: createNeonScheduleStore(db),
      now: at,
      run: async (x) => {
        if (x.duty === "morning-brief") await runBrief({ records, ask, ended: ended(db, duties, x.tenant, x.duty) }, { tenant: x.tenant, duty: x.duty, spec: x.spec, tick: x.tick, missed: x.missed, budget: x.budget, now: at });
        else console.log(JSON.stringify({ at: "scheduled-run", tenant: x.tenant, duty: x.duty, tick: new Date(x.tick).toISOString(), missed: x.missed }));
      },
    });
    console.log(JSON.stringify({ at: "tick", ran: r.ran.length }));
  } finally {
    await db.end();
  }
}
