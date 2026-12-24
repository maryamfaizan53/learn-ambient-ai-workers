// The restart test's Postgres. It lives in Node, outside the Workers runtime, as Neon lives outside Cloudflare, so
// stopping every Durable Object can't touch it. The Worker reaches it through a service binding, one transaction at a
// time. "dropped" is what a real server does when a client dies: it rolls back whatever that client had open.
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { decode, encode } from "./wire.ts";

type Tx = { query: (text: string, params?: unknown[]) => Promise<{ rows: unknown[] }>; end: (how: "commit" | "rollback") => void; over: Promise<unknown> };
const dbs = new Map<string, Awaited<ReturnType<typeof pgliteTenantDb>>>();
const open = new Map<string, Tx & { db: string }>();
let seq = 0;
const ROLLBACK = new Error("rolled back");

async function handle(m: any): Promise<unknown> {
  if (m.op === "new") return void dbs.set(m.db, await pgliteTenantDb());
  if (m.op === "dropped") {
    for (const [id, t] of [...open]) if (t.db === m.db) { open.delete(id); t.end("rollback"); await t.over; }
    return;
  }
  if (m.op === "begin") {
    const id = `tx${++seq}`;
    await new Promise<void>((ready, failed) => {
      const over = dbs.get(m.db)!.withTenant(m.company, (q) => new Promise<void>((commit, rollback) => {
        open.set(id, { db: m.db, query: q as Tx["query"], end: (how) => (how === "commit" ? commit() : rollback(ROLLBACK)), over: Promise.resolve() });
        ready();
      })).catch((e) => { if (e !== ROLLBACK) { failed(e); throw e; } });
      queueMicrotask(function link() { const t = open.get(id); if (t) t.over = over.catch(() => {}); else setTimeout(link, 0); });
    });
    return id;
  }
  const t = open.get(m.tx);
  if (!t) throw new Error("this transaction is over");
  if (m.op === "query") return { rows: (await t.query(m.text, m.params)).rows };
  open.delete(m.tx);
  t.end(m.op);
  await t.over;
}

export async function pgHost(req: { text(): Promise<string> }): Promise<{ status: number; body: string }> {
  try {
    return { status: 200, body: encode({ value: await handle(decode(await req.text())) }) };
  } catch (e) {
    return { status: 500, body: encode({ error: e instanceof Error ? e.message : String(e) }) };
  }
}
