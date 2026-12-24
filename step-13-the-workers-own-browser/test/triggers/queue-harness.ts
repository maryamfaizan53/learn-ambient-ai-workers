// A simulated events queue for the dedupe and triggers suites: the sources Worker's `replay` publishes the day's
// arrivals, and `drain` delivers them to the worker's consumer in simulated time, one message per batch, with the
// queue's retries (a retried message comes back after its delay) and a dead-letter queue after `maxRetries`.
import type { Envelope } from "../../src/triggers/envelope.ts";
import { handleBatch, type IntakeDeps, type IntakeReport, type QueueMessage } from "../../src/triggers/intake.ts";
import { replay } from "../../sources/src/replay.ts";

export const KEY = "k".repeat(16) + "-test-only-signing-key-" + "k".repeat(8); // built here, never a real secret

type Pending = { id: string; body: unknown; at: number; attempts: number };

export function fakeQueue(maxRetries = 5) {
  let seq = 0;
  const q = {
    pending: [] as Pending[],
    dlq: [] as Pending[],
    sent: 0,
    async sendBatch(ms: { body: Envelope; delaySeconds?: number }[]) {
      for (const m of ms) q.pending.push({ id: `m${++seq}`, body: structuredClone(m.body), at: Date.parse(m.body.arrived_at), attempts: 0 });
      q.sent += ms.length;
    },
    /** Puts a raw body on the queue (a forged or broken message). */
    push(body: unknown, at: string) {
      q.pending.push({ id: `m${++seq}`, body, at: Date.parse(at), attempts: 0 });
    },
    /** Delivers everything due by `until`, oldest first, moving the simulated clock to each delivery. */
    async drain(d: Omit<IntakeDeps, "now"> & { clock: { t: number } }, until = Infinity): Promise<IntakeReport> {
      const total: IntakeReport = { handled: 0, duplicates: 0, routine: 0, skipped: 0, rejected: 0, retried: 0, tasksCreated: 0, revised: 0, asked: 0, waiting: 0, quarantined: 0 };
      for (;;) {
        q.pending.sort((a, b) => a.at - b.at);
        const next = q.pending[0];
        if (!next || next.at > until) break;
        q.pending.shift();
        d.clock.t = Math.max(d.clock.t, next.at);
        let settled = false;
        const msg: QueueMessage = {
          id: next.id,
          body: next.body,
          attempts: next.attempts + 1,
          ack: () => { settled = true; },
          retry: (o) => {
            settled = true;
            const again = { ...next, attempts: next.attempts + 1, at: d.clock.t + (o?.delaySeconds ?? 0) * 1000 };
            (again.attempts > maxRetries ? q.dlq : q.pending).push(again);
          },
        };
        const r = await handleBatch([msg], { ...d, now: () => new Date(d.clock.t).toISOString(), log: d.log ?? (() => {}) });
        if (!settled) throw new Error("a message was neither acked nor retried");
        for (const k of Object.keys(total) as (keyof IntakeReport)[]) total[k] += r[k];
      }
      return total;
    },
  };
  return q;
}

/** Publishes a tenant's arrivals in a window, as the sources Worker does. */
export const publish = (q: ReturnType<typeof fakeQueue>, tenant: string, from: string, to: string) => replay(q, tenant, { from, to }, KEY, { requestId: (() => { let n = 0; return () => `req-${tenant}-${String(++n).padStart(4, "0")}`; })() });
