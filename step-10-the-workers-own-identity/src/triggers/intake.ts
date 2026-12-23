// Step 6: the queue consumer, the worker's only entry for source events. For each message: open the envelope (the
// signature and the tenant are re-checked before any data is touched), work out the event key, claim it (dedupe runs
// first, before the duty gate, the sources or any model call), and hand the event to the duty that watches it.
// A failure retries the message; the queue's dead-letter queue keeps what failed every retry. A message that is not a
// valid envelope is never retried: it is acknowledged and counted as rejected.
import { DUTY as BILLS, onBankRow, onMessage, type BillsDeps, type Event } from "../duties/bills.ts";
import { open, type Envelope } from "./envelope.ts";
import { EVENT_IDENTITY, eventKey, sourceEventId } from "./event-identity.ts";
import { deliverAfterQuietHours } from "./quiet-hours.ts";
import { LEASE_MS } from "./dedupe.ts";
import { SpendingStop } from "../identity/spending.ts";
import { stoppedEntry, switchedOffEntry } from "../identity/stopped.ts";

export type QueueMessage = { id: string; body: unknown; attempts: number; ack(): void; retry(o?: { delaySeconds?: number }): void };
export type IntakeDeps = {
  signingKey: string;
  isTenant: (tenant: string) => boolean | Promise<boolean>;
  /** The bills duty's dependencies for one tenant: the tenant is the envelope's, after it was checked. */
  billsFor: (tenant: string) => BillsDeps | Promise<BillsDeps>;
  /**
   * Step 10: the worker's principal at the envelope's company, read after the tenant was checked and never taken from the
   * producer. No principal: the event is refused and ends in the dead-letter queue. Switched off: the event waits.
   */
  principalOf?: (tenant: string) => Promise<{ id: string; status: "on" | "off" } | undefined>;
  /** The worker's own clock (simulated in tests). */
  now: () => string;
  log?: (line: Record<string, unknown>) => void;
};
export type IntakeReport = { handled: number; duplicates: number; routine: number; skipped: number; rejected: number; retried: number; tasksCreated: number; revised: number; asked: number; waiting: number };

export async function handleBatch(messages: readonly QueueMessage[], d: IntakeDeps): Promise<IntakeReport> {
  const r: IntakeReport = { handled: 0, duplicates: 0, routine: 0, skipped: 0, rejected: 0, retried: 0, tasksCreated: 0, revised: 0, asked: 0, waiting: 0 };
  const log = d.log ?? ((l) => console.log(JSON.stringify(l)));
  for (const m of messages) {
    const opened = await open(m.body, d.signingKey, d.isTenant);
    if (!opened.ok) {
      r.rejected++;
      log({ at: "intake", rejected: opened.reason, message: m.id }); // no tenant, no data, no retry
      m.ack();
      continue;
    }
    try {
      const out = await handleOne(opened.envelope, d);
      r[out]++;
      r.handled++;
      m.ack();
    } catch (e) {
      if (e instanceof StillProcessing) {
        // Another delivery holds the claim: come back after its lease, when a crashed claim can be taken again.
        r.retried++;
        m.retry({ delaySeconds: e.delaySeconds });
        continue;
      }
      r.retried++;
      log({ at: "intake", retry: m.id, attempts: m.attempts, error: e instanceof Error ? e.name : "error" });
      m.retry({ delaySeconds: Math.min(300, 2 ** m.attempts * 5) });
    }
  }
  return r;
}

export class StillProcessing extends Error {
  readonly delaySeconds: number;
  constructor(delaySeconds: number) {
    super("the event is being handled by another delivery");
    this.delaySeconds = delaySeconds;
  }
}

export type Outcome = "waiting" | "duplicates" | "routine" | "skipped" | "tasksCreated" | "revised" | "asked";

export async function handleOne(env: Envelope, d: IntakeDeps): Promise<Outcome> {
  const item = env.item as { source_id?: string; message_id?: string; at?: string; summary?: string; from?: string; routine?: boolean; amount?: number; version?: string; content?: string };
  const id = sourceEventId({ kind: env.kind, source_id: item.source_id ?? env.source_event_id, message_id: item.message_id, version: item.version, at: item.at ?? env.arrived_at });
  if (!id.ok && !(id.source && EVENT_IDENTITY.no_id === "ask-owner")) throw new Error(id.reason);
  const bills = await d.billsFor(env.tenant);
  const now = d.now();
  const key = id.ok ? eventKey(env.duty ?? BILLS, id.source, id.id) : `${env.duty ?? BILLS}/no-id/${item.source_id ?? env.source_event_id}`;
  if (d.principalOf) {
    const p = await d.principalOf(env.tenant);
    if (!p) throw new Error("no worker principal at this company");
    if (p.status === "off") {
      await bills.records.stopWork(env.tenant, { duty: BILLS, spendKey: null, at: now, why: "the worker is switched off", off: true, entry: switchedOffEntry(now), waiting: { eventKey: key, envelope: env } });
      return "waiting";
    }
  }
  if (!id.ok) return askOwner(env, bills, key, id.reason, item.summary ?? "", now);
  // Documents and calendar changes: no duty acts on them yet (chase-missing and keep-close-moving stay drafts
  // until step 11), so they are claimed and marked done, once, with no task.
  // Step 7: with interruption rules, the worker never reads the fixture's routine flag: it classifies every message.
  const routine = !bills.interrupt && item.routine;
  if (env.kind === "document_change" || env.kind === "calendar_change" || routine) {
    const c = await bills.records.events.claim(env.tenant, key, env.duty ?? BILLS, Date.parse(now), bills.leaseMs ?? LEASE_MS);
    if (c.kind === "duplicate") return stillProcessing(c.status, bills);
    await bills.records.events.decide(env.tenant, key, { sourceId: item.source_id ?? env.source_event_id, summary: item.summary ?? "", arrivedAt: item.at ?? env.arrived_at, decidedAt: now, class: null, by: "intake", action: "never", reasons: [routine ? "marked routine by the source" : "a change the duties read when they need it; no duty acts on it"] });
    await bills.records.events.done(env.tenant, key);
    return routine ? "routine" : "skipped";
  }
  const event: Event = { key, source_id: item.source_id ?? env.source_event_id, kind: env.kind, summary: item.summary ?? "", at: item.at ?? env.arrived_at, ...(item.from ? { from: item.from } : {}), ...(item.routine !== undefined && !bills.interrupt ? { routine: item.routine } : {}), ...(typeof item.amount === "number" ? { amountPkr: Math.abs(item.amount) } : {}), ...(item.content ? { text: item.content } : {}) };
  try {
    if (env.kind === "message") {
      const o = await onMessage(bills, event, now);
      if (o.duplicate) return stillProcessing(o.duplicate, bills);
      return o.created ? "tasksCreated" : o.revised ? "revised" : "skipped";
    }
    const o = await onBankRow(bills, event, now);
    if (o.duplicate) return stillProcessing(o.duplicate, bills);
    return o.revised.length ? "revised" : o.opened ? "tasksCreated" : "skipped";
  } catch (e) {
    if (!(e instanceof SpendingStop)) throw e;
    // Step 10: a limit. The event waits with its envelope, and the owner is told once for this limit.
    await bills.records.events.decide(env.tenant, key, { sourceId: event.source_id, summary: event.summary, arrivedAt: event.at, decidedAt: now, class: null, by: "meter", action: "waiting", reasons: [e.message] });
    await bills.records.stopWork(env.tenant, { duty: e.stop.duty, spendKey: e.stop.spendKey, at: now, why: e.message, entry: stoppedEntry(e.stop, event.summary, now), waiting: { eventKey: key, envelope: env } });
    return "waiting";
  }
}

/**
 * Step 6 design call: an item its source gave no ID can't be told from a copy, so the worker doesn't decide. It does
 * nothing with it and asks the owner, once per item, after her quiet hours.
 */
async function askOwner(env: Envelope, bills: BillsDeps, key: string, why: string, summary: string, now: string): Promise<"asked"> {
  const text = `I can't tell whether this is new or a copy (${why}), so I did nothing with it: ${summary || "no summary"}. Please look at it.`;
  await bills.records.addInboxEntry(env.tenant, { actionKey: `${key}:ask`, taskId: null, revision: null, kind: "stopped", text, deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false) });
  await bills.records.keepForBrief(env.tenant, key, { duty: env.duty ?? BILLS, class: "for-the-brief", summary: `${summary} (${why}: is it new?)`, sourceId: (env.item as { source_id?: string }).source_id ?? env.source_event_id, arrivedAt: env.arrived_at });
  return "asked";
}

function stillProcessing(status: "done" | "processing", bills: BillsDeps): "duplicates" {
  if (status === "processing") throw new StillProcessing(Math.ceil((bills.leaseMs ?? LEASE_MS) / 1000) + 1);
  return "duplicates";
}
