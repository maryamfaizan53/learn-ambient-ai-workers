// Step 15's test world: a bakery's worker on the reference day, every request through the real port with its policy, key
// references, routes and checkpoint read from the database (PGlite, real migrations, forced RLS). Only the provider is
// scripted. `gateway()` is what AI Gateway would have logged, made from the headers each request really carried.
import type { Provider } from "../src/models/catalog.ts";
import { entryOf, type GatewayEntry } from "../src/models/gateway-log.ts";
import type { ModelRef } from "../src/models/port.ts";
import { principalOf, samplePrincipals } from "../src/identity/principals.ts";
import { routesOf, setRoute } from "../src/switch/routes.ts";
import { resumeWaiting } from "../src/triggers/waiting.ts";
import { pgliteTenantDb } from "./contract/pglite-db.ts";
import { fakeSources } from "./duties/harness.ts";
import { CS, DOMAIN, identityPort, portDay, SB, standInAnswers, vaultEnv, type Answer, type Db } from "./identity/harness.ts";
import { bootWorker, DAY, runDay, setUpDuties } from "./replay/run.ts";
import { fakeQueue, KEY, publish } from "./triggers/queue-harness.ts";

export { CS, SB };
export const T = (hm: string, day = DAY.date) => `${day}T${hm}:00+05:00`;
export const GROQ: ModelRef = { provider: "groq-gateway", modelId: "openai/gpt-oss-120b" };
export const WAI: ModelRef = { provider: "workers-ai", modelId: "@cf/openai/gpt-oss-120b" };
export const REFS: Record<Provider, ModelRef> = { "groq-gateway": GROQ, "workers-ai": WAI };
export const NADIA = { orgId: SB, userId: "u-nadia", role: "owner" };
const ROUTES = ["watch-bills", "classify-events", "morning-brief"];

export const sql = (db: Db) => (t: string, v?: unknown[]) => db.raw.query(t, v as any[]) as Promise<{ rows: any[] }>;

export async function switchWorld(o: { from?: ModelRef[]; answer?: Answer; qualified?: (r: ModelRef, duty: string) => boolean; env?: Record<string, unknown>; checked?: readonly string[]; db?: Db; clock?: { t: number } } = {}) {
  const db = o.db ?? (await pgliteTenantDb());
  const clock = o.clock ?? { t: Date.parse(T("00:00")) };
  const now = () => new Date(clock.t).toISOString();
  const env = o.env ?? { ...vaultEnv() };
  const q = sql(db);
  const route = async (refs: ModelRef[], company = SB) => { for (const r of ROUTES) await setRoute(q, company, r, refs, now()); };
  if (!o.db) { await route(o.from ?? [GROQ]); await route(o.from ?? [GROQ], CS); }
  const p = identityPort(db, clock, o.answer ?? standInAnswers(), { routes: (t) => routesOf(db, t), qualified: o.qualified, env, checked: o.checked });
  const gateway = (): GatewayEntry[] => p.headers.map((h, i) => {
    const x = JSON.parse(h);
    return entryOf({ id: `gw-${i}`, created_at: now(), provider: p.to[i] === "groq-gateway" ? "groq" : "workers-ai", model: REFS[p.to[i]].modelId, metadata: x["cf-aig-metadata"] });
  });
  return { db, clock, now, env, q, route, gateway, ...p };
}

/** The same, with the event queue and the waiting work, for cases that stop in the middle of the day. */
export async function dayWorld(o: Parameters<typeof switchWorld>[0] = {}) {
  const s = await switchWorld(o);
  const told: { taskId: string; revision: number }[] = [];
  const w = bootWorker(s.db, portDay(s.port), s.clock, told);
  await setUpDuties(w.duties);
  const queue = fakeQueue();
  const intake = { signingKey: KEY, isTenant: (t: string) => t === SB, principalOf: (t: string) => principalOf(s.db, t), billsFor: () => w.bills };
  const drain = async (until: string) => { const r = await queue.drain({ ...intake, clock: s.clock }, Date.parse(until)); s.clock.t = Math.max(s.clock.t, Date.parse(until)); return r; };
  const modelReady = async (t: string) => (await Promise.all([s.port.route("classify-events", t), s.port.route("watch-bills", t)])).every((r) => r.ok);
  const resume = () => resumeWaiting(SB, { ...intake, now: s.now, records: w.records, meter: s.meter, modelReady });
  return { ...s, ...w, told, queue, drain, resume, publish: (from: string, to: string) => publish(queue, SB, from, to) };
}

export const wholeDay = (s: Awaited<ReturnType<typeof switchWorld>>, atRestart?: () => Promise<void>) => runDay(s.db, portDay(s.port), { clock: s.clock, atRestart });
/** Every table's rows as text. */
export async function dump(db: Db): Promise<{ text: string; tables: number }> {
  const tables = (await db.raw.query<{ t: string }>("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'")).rows;
  let text = "";
  for (const { t } of tables) text += JSON.stringify((await db.raw.query(`SELECT * FROM "${t}"`)).rows, (_k, v) => (typeof v === "bigint" ? String(v) : v));
  return { text, tables: tables.length };
}
export { DOMAIN, fakeSources, samplePrincipals };
