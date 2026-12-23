// Step 6: the sources Worker replays a tenant's timeline onto the events queue at simulated times. It is the only
// producer: each arrival becomes a signed envelope carrying the tenant (from the caller's token, never the request
// body), the source event ID, the arrival time and a request ID.
import bundle from "./bundle.generated.json" with { type: "json" };
import { sign, type Envelope } from "../../src/triggers/envelope.ts";

type Item = { tenant: string; kind: Envelope["kind"]; at: string; source_id: string; message_id?: string; scenario?: string } & Record<string, unknown>;
export type Producer = { sendBatch(messages: { body: Envelope; delaySeconds?: number }[]): Promise<void> };

/** The tenant's arrivals in [from, to), in time order; ties keep the bundle's order. */
export function arrivals(tenant: string, from: string, to: string, items: Item[] = (bundle as { items: Item[] }).items): Item[] {
  const a = Date.parse(from), b = Date.parse(to);
  return items.map((i, n) => ({ i, n })).filter(({ i }) => i.tenant === tenant && Date.parse(i.at) >= a && Date.parse(i.at) < b).sort((x, y) => Date.parse(x.i.at) - Date.parse(y.i.at) || x.n - y.n).map(({ i }) => i);
}

/**
 * Publishes the arrivals. `speedup` maps simulated time onto real delay (0: all at once, for tests and replays).
 * The queue's batch limit is 100 messages, so larger days go in chunks.
 */
export async function replay(q: Producer, tenant: string, window: { from: string; to: string }, key: string, opts: { speedup?: number; requestId?: () => string; items?: Item[] } = {}): Promise<number> {
  const list = arrivals(tenant, window.from, window.to, opts.items);
  const rid = opts.requestId ?? (() => crypto.randomUUID());
  const start = Date.parse(window.from);
  const msgs: { body: Envelope; delaySeconds?: number }[] = [];
  for (const it of list) {
    const { tenant: _t, scenario: _s, ...item } = it;
    const body = await sign({ v: 1, tenant, duty: null, source_event_id: (it.message_id as string | undefined) ?? it.source_id, kind: it.kind, arrived_at: it.at, request_id: rid(), item }, key);
    const delay = opts.speedup ? Math.min(43_200, Math.round((Date.parse(it.at) - start) / 1000 / opts.speedup)) : 0;
    msgs.push({ body, ...(delay ? { delaySeconds: delay } : {}) });
  }
  for (let i = 0; i < msgs.length; i += 100) await q.sendBatch(msgs.slice(i, i + 100));
  return msgs.length;
}
