// The worker inside a real Durable Object, for the restart test. It holds the same things in memory as the deployed
// worker (stores, sources, the duty's dependencies) and nothing else: what must survive is in Postgres.
import { DurableObject } from "cloudflare:workers";
import { handleBatch, type QueueMessage } from "../../src/triggers/intake.ts";
import { resume } from "../../src/duties/bills.ts";
import { dayLog } from "../../src/evals/day.ts";
import type { TenantDb } from "../../src/db/types.ts";
import { bootWorker, DAY, setUpDuties } from "../replay/run.ts";
import { standIn } from "../replay/stand-in.ts";
import { KEY } from "../triggers/queue-harness.ts";
import { decode, encode } from "./wire.ts";

type Env = { PG: { fetch(url: string, init: { method: string; body: string }): Promise<Response> }; DAY: unknown };
export type Settled = { ack: true } | { ack: false; delaySeconds: number };

export async function pgCall(env: Env, m: unknown): Promise<any> {
  const r = decode(await (await env.PG.fetch("http://pg/", { method: "POST", body: encode(m) })).text());
  if (r.error) throw new Error(r.error);
  return r.value;
}

function tenantDb(env: Env, db: string): TenantDb {
  return {
    async withTenant(company, work) {
      const tx = await pgCall(env, { op: "begin", db, company });
      try {
        const out = await work((text, params) => pgCall(env, { op: "query", tx, text, params: params ?? [] }));
        await pgCall(env, { op: "commit", tx });
        return out;
      } catch (e) {
        await pgCall(env, { op: "rollback", tx }).catch(() => {});
        throw e;
      }
    },
  };
}

export class DayWorker extends DurableObject<Env> {
  /** New for every instance, so a test can see that a stopped object really came back as another one. */
  readonly instance = crypto.randomUUID();
  readonly clock = { t: 0 };
  modelCalls = 0;
  /** While true, the model never answers: the object is stopped with a run half done. */
  hang = false;
  waiting = false;
  private w: ReturnType<typeof bootWorker> | undefined;

  private worker(db: string) {
    if (this.w) return this.w;
    const m = standIn();
    const count = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => async (...a: A): Promise<R> => {
      this.modelCalls++;
      if (this.hang) { this.waiting = true; await new Promise<never>(() => {}); }
      return f(...a);
    };
    this.w = bootWorker(tenantDb(this.env, db), { classify: m.classify, propose: count(m.propose), ask: count(m.ask) }, this.clock, []);
    return this.w;
  }

  async setUp(db: string) { await setUpDuties(this.worker(db).duties); }

  async deliver(db: string, body: unknown, attempts: number, now: number, hang = false): Promise<Settled> {
    const w = this.worker(db);
    this.clock.t = now;
    this.hang = hang;
    let settled: Settled | undefined;
    const msg: QueueMessage = { id: "m", body, attempts, ack: () => { settled = { ack: true }; }, retry: (o) => { settled = { ack: false, delaySeconds: o?.delaySeconds ?? 0 }; } };
    await handleBatch([msg], { signingKey: KEY, isTenant: (x) => x === DAY.tenant, billsFor: () => w.bills, now: () => new Date(now).toISOString(), log: () => {} });
    return settled!;
  }

  async tick(db: string, now: number) { this.clock.t = now; await this.worker(db).tick(now); }
  async reload(db: string) { return (await resume(this.worker(db).bills)).map((t) => t.id); }
  async log(db: string): Promise<string> { return encode(await dayLog(this.worker(db).records, DAY.tenant)); }
  async state() { return { instance: this.instance, modelCalls: this.modelCalls, waiting: this.waiting }; }
}

export default { fetch: () => new Response("test only") };
