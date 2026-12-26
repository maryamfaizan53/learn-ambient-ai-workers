// Step 6: how the deployed worker wires triggers. `queue` is the events consumer (the only entry for source events);
// `tick` runs on the 15-minute Cron; `email` (step 10) turns mail to the worker's own address into events. Each builds
// its dependencies from the Worker's own env: the tenant comes from the signed envelope (re-checked), the worker's list
// of companies or the address mail was sent to, never from a request or a text.
//
// Step 15: a company's provider policy, keys and routes come from its record. Without a route to a model that passed step
// 3's rule, nothing is sent: the work waits, and the owner is asked. Nothing here pays anything, and email goes only to the
// company's own verified addresses (step 10).
import { createAllowance } from "../allowance/allowance.ts";
import { allowanceGate, briefGate, CHECKED, deferredLine } from "../allowance/gate.ts";
import { neonTenantDb } from "../db/neon.ts";
import { DUTY as BILLS_DUTY, portProposer, type BillsDeps } from "../duties/bills.ts";
import { interruptClassifier, portClassifier } from "../interrupt/classify.ts";
import type { TenantDb } from "../db/types.ts";
import type { DutyStore } from "../duties/store.ts";
import { sendDueAlerts } from "../identity/alerts.ts";
import { receiveEmail, type InboundMessage } from "../identity/email-in.ts";
import type { EmailBinding } from "../identity/email-out.ts";
import { INTRODUCTION } from "../identity/introduction.ts";
import { vault } from "../identity/keys.ts";
import { principalOf, type Principal } from "../identity/principals.ts";
import { createNeonMeter, type Meter } from "../identity/spending.ts";
import { INTERRUPT_RULES } from "../interrupt/rules.ts";
import { runBrief } from "./brief.ts";
import { DISAGREEMENT_RULE } from "../duties/disagreement-rule.ts";
import { createNeonDutyStore } from "../duties/store.ts";
import { companyPort } from "../switch/wire.ts";
import { createNeonRecords, type Records } from "../records/index.ts";
import { companyOf, guardSources, revokedFor } from "../quarantine/guard.ts";
import { putAsideFor } from "../quarantine/hold.ts";
import { activeStops } from "../stops/stops.ts";
import { connectSources, lazySources, type SourcesClient } from "../sources/client.ts";
import type { Envelope } from "./envelope.ts";
import { handleBatch, type IntakeDeps, type QueueMessage } from "./intake.ts";
import { clockOf } from "./made-up-day.ts";
import { safetyLines } from "./safety-lines.ts";
import { TenantClock } from "./schedule.ts";
import { createNeonScheduleStore } from "./schedule-store.ts";
import { onTick } from "./tick.ts";
import { resumeWaiting } from "./waiting.ts";
import { inboxRoleOf } from "../inbox/wire.ts";
import { carryOn } from "../policy/carry-on.ts";
import { browserClient, type RunnerNamespace } from "../browser/client.ts";
import { browserFileOf } from "../browser/company-file.ts";
import { DUTY as STATEMENT_DUTY } from "../browser/engine.ts";
import { offerAdvices } from "../browser/offer.ts";
import { companyView, statementPosted } from "../browser/wire.ts";
import { computerClient, type ComputerNamespace } from "../computer/client.ts";
import { closeDue, DUTY as CLOSE_DUTY } from "../computer/engine.ts";
import { computerStore } from "../computer/store.ts";
import { pakistanDate } from "../money/index.ts";
import { policyFor } from "../policy/wire.ts";
import type { PolicyDeps } from "../policy/authorize.ts";

export type TriggerEnv = {
  DATABASE_URL: string;
  EVENTS_SIGNING_KEY?: string; // a secret, the same value as the sources Worker's
  EVENTS?: { send(body: Envelope): Promise<void> }; // the events queue, for mail to the worker's address
  WORKER_EMAIL?: EmailBinding; // Email Sending
  WORKER_ADDRESSES?: string; // a var: {"<address>":"<tenant>"}; the tenant's principal must confirm the address
  COMPANY_NAMES?: string; // a var: {"<tenant>":"Sunrise Bakery"}
  BETTER_AUTH_URL?: string;
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_GATEWAY_ID?: string;
  BROWSER_RUNNER?: RunnerNamespace; // step 13: one Durable Object per company, holding its browser
  COMPUTER?: ComputerNamespace; // step 14: one Durable Object per company, holding its computer
  SOURCES_URL?: string; // the sources Worker's /mcp URL
  MADE_UP_DAY?: string; // a var, only in wrangler.free.jsonc: the day the trial lives on (src/triggers/made-up-day.ts)
  MADE_UP_CLOCK?: string;
  TENANT_CLOCKS?: string; // a var: [{"tenant":"sunrise-bakery","timeZone":"Asia/Karachi"}]
  [k: string]: unknown; // KEY_<COMPANY>__<SERVICE>: the vault's secrets, read by src/identity/keys.ts alone
};

function tenants(env: TriggerEnv): TenantClock[] {
  try {
    return TenantClock.array().parse(JSON.parse(env.TENANT_CLOCKS ?? "[]"));
  } catch {
    return [];
  }
}
const map = (json: string | undefined): Record<string, string> => {
  try {
    return JSON.parse(json ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
};

/** Each company's sources, opened with its own key at the moment it is first needed. */
function sourcesFor(env: TriggerEnv, principals: Map<string, Principal>) {
  const keys = vault(env);
  const open = new Map<string, SourcesClient>();
  return {
    get(tenant: string) {
      const p = principals.get(tenant);
      if (!env.SOURCES_URL || !p) throw new Error("no sources for this tenant");
      if (!open.has(tenant)) {
        const at = { url: env.SOURCES_URL, token: keys.key(p, "sources") };
        open.set(tenant, lazySources(() => connectSources(at)));
      }
      return open.get(tenant)!;
    },
    async closeAll() {
      for (const p of open.values()) await p.close();
    },
  };
}

/** Step 9: the owner's active corrections for a duty, given by the Worker: intake can read them and never write one. */
export type ReadCorrections = (db: TenantDb, duties: DutyStore, tenant: string, duty: string) => NonNullable<BillsDeps["corrections"]>;

/** Everything one run of the worker needs, for every company it serves. */
async function worker(env: TriggerEnv, db: TenantDb, corrections: ReadCorrections): Promise<{ intake: IntakeDeps; records: Records; duties: DutyStore; meter: Meter; guarded(tenant: string): Promise<SourcesClient>; policy(tenant: string, company: string, now: () => string): Promise<PolicyDeps | undefined>; closeAll(): Promise<void> }> {
  const clocks = tenants(env), time = clockOf(env), now = () => new Date(time()).toISOString();
  const principals = new Map<string, Principal>();
  for (const { tenant } of clocks) {
    const p = await principalOf(db, tenant);
    if (p) principals.set(tenant, p);
  }
  const keys = vault(env);
  const records = createNeonRecords(db);
  const duties = createNeonDutyStore(db);
  // Step 18: the month's checks. The gate takes one before a model is asked, and the meter refuses a call that took none.
  const allowance = createAllowance(db);
  const meter = createNeonMeter(db, { checked: CHECKED, now: time });
  const sources = sourcesFor(env, principals);
  const port = companyPort(env, { db, meter, records, principal: (t) => principals.get(t), now });
  const modelReady = async (t: string) => (await Promise.all([port.route("classify-events", t), port.route(BILLS_DUTY, t)])).every((r) => r.ok);
  const served = new Set(clocks.map((t) => t.tenant));
  // Step 12: nothing in the worker holds a company's raw sources. The guard leaves out what is hostile and what was disconnected.
  const guarded = async (tenant: string) => guardSources(sources.get(tenant), companyOf(principals.get(tenant)!), revokedFor(db, tenant, BILLS_DUTY, now));
  const billsFor = async (tenant: string): Promise<BillsDeps> => {
    const safe = await guarded(tenant);
    return {
    orgId: tenant, records, duties, sources: safe, putAside: putAsideFor(db, records, tenant, safe), allowance: allowanceGate(allowance, records, tenant), propose: portProposer(port, tenant), rule: DISAGREEMENT_RULE,
    corrections: corrections(db, duties, tenant, BILLS_DUTY), interrupt: { rule: INTERRUPT_RULES.duties[BILLS_DUTY], classify: interruptClassifier(portClassifier(port, tenant)) },
    };
  };
  // Step 11: for the tick alone, to finish what the owner approved. Intake never gets it.
  const policy = async (tenant: string, company: string, now: () => string) => {
    const p = principals.get(tenant);
    if (!env.SOURCES_URL || !p || !keys.has(p, "actions")) return undefined;
    return policyFor({ db, records, duties, sources: await guarded(tenant), url: env.SOURCES_URL, key: keys.key(p, "actions"), company, roleOf: inboxRoleOf(db), now, ...(env.BROWSER_RUNNER ? { portal: browserClient(env.BROWSER_RUNNER, tenant) } : {}) });
  };
  return { records, duties, meter, policy, guarded, closeAll: () => sources.closeAll(), intake: { signingKey: env.EVENTS_SIGNING_KEY ?? "", isTenant: (t) => served.has(t), principalOf: (t) => principalOf(db, t), billsFor, stops: (t, at) => activeStops(db, t, at), modelReady, now } };
}

/** Step 9: what the owner is asked to confirm again, given by the Worker for the morning brief. */
export type ReadEnded = (db: TenantDb, duties: DutyStore, tenant: string, duty: string) => (now: string) => Promise<string | undefined>;

export async function queue(batch: { messages: readonly QueueMessage[] }, env: TriggerEnv, corrections: ReadCorrections): Promise<void> {
  if (!env.EVENTS_SIGNING_KEY) {
    for (const m of batch.messages) m.retry({ delaySeconds: 300 }); // not configured: keep the events, touch nothing
    return;
  }
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    const w = await worker(env, db, corrections);
    try {
      // Step 13: "your statement is ready" starts a visit, once a day per portal, and only where the duty is active.
      const arrived: IntakeDeps["arrived"] = async (tenant, item, now) => {
        if (!env.BROWSER_RUNNER || (await w.duties.get(tenant, STATEMENT_DUTY))?.status !== "active") return;
        for (const portal of statementPosted(tenant, item)) await browserClient(env.BROWSER_RUNNER, tenant).fetchStatement(portal, `mail:${pakistanDate(now)}`);
      };
      await handleBatch(batch.messages, { ...w.intake, arrived }); // it logs one line for each company
    } finally {
      await w.closeAll();
    }
  } finally {
    await db.end();
  }
}

/** Mail to the worker's own address: one signed event on the queue. It is read, never answered, here. */
export async function email(message: InboundMessage, env: TriggerEnv): Promise<void> {
  const { EVENTS, EVENTS_SIGNING_KEY } = env;
  if (!EVENTS || !EVENTS_SIGNING_KEY) throw new Error("the worker's mail isn't configured"); // a temporary failure: the sender's server tries again
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    const r = await receiveEmail(message, { db, introduction: INTRODUCTION, routes: map(env.WORKER_ADDRESSES), principalOf: (t) => principalOf(db, t), publish: (e) => EVENTS.send(e), signingKey: EVENTS_SIGNING_KEY, now: () => new Date().toISOString() });
    console.log(JSON.stringify(r.ok ? { at: "email", tenant: r.tenant, verified: r.verified, copied: r.copied, ...(r.copyFailed ? { copyFailed: r.copyFailed } : {}) } : { at: "email", dropped: r.reason }));
  } finally {
    await db.end();
  }
}

export async function tick(scheduled: number, env: TriggerEnv, corrections: ReadCorrections, ended: ReadEnded): Promise<void> {
  const at = clockOf(env, () => scheduled)(), now = () => new Date(clockOf(env)()).toISOString();
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    // Step 7: the morning brief runs, with what was kept for it. Its own answer needs a qualified model route (step 3's
    // rule); until one is qualified, the brief lists only what was kept and says so. Other scheduled duties are logged.
    const w = await worker(env, db, corrections);
    const ask = async () => ({ text: "Morning brief. (No model is qualified for the brief yet, so this lists only what was kept for it.)" });
    try {
      const clocks = tenants(env);
      const on = [];
      for (const c of clocks) if ((await principalOf(db, c.tenant))?.status === "on") on.push(c); // no principal, or off: no scheduled run
      const r = await onTick({
        tenants: on,
        duties: w.duties,
        runs: createNeonScheduleStore(db),
        now: at,
        run: async (x) => {
          if (x.duty === "morning-brief") await runBrief({ records: w.records, ask, ended: ended(db, w.duties, x.tenant, x.duty), safety: safetyLines(db, x.tenant), allowance: { take: briefGate(createAllowance(db), w.records, x.tenant), deferred: () => deferredLine(w.records, x.tenant) } }, { tenant: x.tenant, duty: x.duty, spec: x.spec, tick: x.tick, missed: x.missed, budget: x.budget, now: at });
          else if (x.duty === STATEMENT_DUTY && env.BROWSER_RUNNER) for (const p of browserFileOf(x.tenant).portals.filter((y) => y.reads.includes("statement"))) await browserClient(env.BROWSER_RUNNER, x.tenant).fetchStatement(p.id, `scheduled:${pakistanDate(new Date(x.tick).toISOString())}`);
          // Step 14: at 09:00 on a working day the folder is tidied; the close itself starts below, on its day.
          else if (x.duty === CLOSE_DUTY) { if (env.COMPUTER) await computerClient(env.COMPUTER, x.tenant).wake(); }
          else console.log(JSON.stringify({ at: "scheduled-run", tenant: x.tenant, duty: x.duty, tick: new Date(x.tick).toISOString(), missed: x.missed }));
        },
      });
      const names = map(env.COMPANY_NAMES);
      for (const { tenant } of on) {
        // One company's trouble never stops another's, and one company's line never counts another's work.
        const waited = { resumed: 0, still: 0 };
        const carried = { done: 0, asked: 0, unknown: 0 };
        let emailed = 0;
        try {
          if (env.EVENTS_SIGNING_KEY) {
            const x = await resumeWaiting(tenant, { ...w.intake, records: w.records, meter: w.meter, checksLeft: async (t, k, at) => { const s = await createAllowance(db).status(t, at); return s.used[k] < s.limit[k]; } });
            waited.resumed += x.resumed;
            waited.still += x.still;
          }
          // Step 13: end the waits for a person that ran out, go on with a visit whose worker died, and offer the advices due.
          if (env.BROWSER_RUNNER && (await w.duties.get(tenant, STATEMENT_DUTY))?.status === "active") {
            await browserClient(env.BROWSER_RUNNER, tenant).wake();
            const at = now();
            await offerAdvices({ orgId: tenant, file: browserFileOf(tenant), records: w.records, duties: w.duties, books: (await companyView(await w.guarded(tenant), companyOf((await principalOf(db, tenant))!), at)).books, now: at });
          }
          // Step 14: from close day at 09:00, prepare the workbook, or go on with one that waits or was cut off. A finished
          // month, or any other day, starts nothing.
          const month = closeDue(new Date(at).toISOString());
          if (month && env.COMPUTER && (await w.duties.get(tenant, CLOSE_DUTY))?.status === "active" && (await computerStore(db, tenant, () => new Date(at).toISOString()).latest(CLOSE_DUTY, month))?.status !== "done")
            await computerClient(env.COMPUTER, tenant).prepareClose(month);
          const p = await w.policy(tenant, names[tenant] ?? tenant, now);
          if (p) {
            const x = await carryOn(p, tenant);
            carried.done += x.done;
            carried.asked += x.asked;
            carried.unknown += x.unknown;
          }
        } catch (e) {
          console.log(JSON.stringify({ at: "tick", tenant, error: e instanceof Error ? e.name : "error" }));
        }
        // Step 19: on its own, so the alert that says a source is down still goes out when the work above stopped on it.
        try {
          if (env.WORKER_EMAIL && env.BETTER_AUTH_URL) emailed += (await sendDueAlerts({ db, records: w.records, binding: env.WORKER_EMAIL, meter: w.meter, introduction: INTRODUCTION, now: () => new Date(at).toISOString() }, tenant, { company: names[tenant] ?? tenant, link: (id) => `${env.BETTER_AUTH_URL}/inbox${id ? `/${encodeURIComponent(id)}` : ""}` })).filter((s) => s.result.status === "sent").length;
        } catch (e) {
          console.log(JSON.stringify({ at: "tick", tenant, error: e instanceof Error ? e.name : "error" }));
        }
        console.log(JSON.stringify({ at: "tick", tenant, ran: r.ran.filter((x) => x.tenant === tenant).length, ...waited, emailed, carried }));
      }
    } finally {
      await w.closeAll();
    }
  } finally {
    await db.end();
  }
}
