// Step 9: a real restart, not a mocked one. Every Durable Object is stopped with abortAllDurableObjects() at three
// points of the reference day, one of them in the middle of a run, and the day must end exactly as an unbroken one.
//   npm run test:restart
import { abortAllDurableObjects, env } from "cloudflare:test";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { scoreDay, type DayKey, type DayLog } from "../../src/evals/day.ts";
import { LEASE_MS } from "../../src/triggers/dedupe.ts";
import { DAY } from "../replay/run.ts";
import { fakeQueue, publish } from "../triggers/queue-harness.ts";
import { pgCall, type DayWorker, type Settled } from "./day-worker.ts";
import { decode } from "./wire.ts";
// @ts-expect-error a raw import: the Workers runtime has no project files to read
import keyText from "../../fixtures/answer-key/reference-day@v3.yaml?raw";

const key = parse(keyText) as DayKey;
const at = (hhmm: string) => Date.parse(`${DAY.date}T${hhmm}:00+05:00`);
type Stub = { [K in "setUp" | "deliver" | "tick" | "reload" | "log" | "state"]: DayWorker[K] };
const E = env as unknown as { DAY: { getByName(n: string): Stub } } & Parameters<typeof pgCall>[0];

/** One day through the object. `stops`: idle stops at a quarter hour, and a stop in the middle of one delivery. */
async function day(db: string, stops: { idle: number[]; during?: string }) {
  await pgCall(E, { op: "new", db });
  let stub = E.DAY.getByName(db);
  await stub.setUp(db);
  const seen = [(await stub.state()).instance];
  const stop = async () => {
    await abortAllDurableObjects();
    await pgCall(E, { op: "dropped", db }); // the database sees its client disappear
    stub = E.DAY.getByName(db); // a fresh stub: the old one is broken for good
    seen.push((await stub.state()).instance);
  };
  const q = fakeQueue();
  await publish(q, DAY.tenant, new Date(at("00:00")).toISOString(), new Date(at("12:00")).toISOString());
  const reloads: { tasks: string[]; modelCalls: number }[] = [];
  let during = stops.during;
  for (let t = at("06:00"); t <= at("12:00"); t += 15 * 60_000) {
    for (;;) {
      q.pending.sort((a, b) => a.at - b.at);
      if (!q.pending[0] || q.pending[0].at > t) break;
      const m = q.pending.shift()!;
      let r: Settled;
      if (during && JSON.stringify(m.body).includes(during)) {
        during = undefined;
        const lost = stub.deliver(db, m.body, m.attempts + 1, m.at, true).then(() => "answered", () => "lost");
        while (!(await stub.state()).waiting) await new Promise((r) => setTimeout(r, 20));
        await stop();
        expect(await lost).toBe("lost");
        r = { ack: false, delaySeconds: 0 }; // never acknowledged, so the queue delivers it again
      } else r = await stub.deliver(db, m.body, m.attempts + 1, m.at);
      if (!r.ack) q.pending.push({ ...m, attempts: m.attempts + 1, at: m.at + r.delaySeconds * 1000 });
      expect(m.attempts).toBeLessThan(6);
    }
    if (stops.idle.includes(t)) {
      await stop();
      reloads.push({ tasks: await stub.reload(db), modelCalls: (await stub.state()).modelCalls });
    }
    await stub.tick(db, t);
  }
  return { log: decode(await stub.log(db)) as DayLog, seen, reloads };
}

/**
 * What must be the same: everything but two honest traces of a crash. The lost delivery counts as one more attempt, and
 * its alert goes when the crashed claim's lease ends, so its time is compared on its own below.
 */
const outcome = (l: DayLog) => JSON.parse(JSON.stringify({ ...l, lines: l.lines.map(({ attempts: _a, ...x }) => x) }, (k, v) => (k === "deliverAt" ? undefined : v)));

describe("a real restart of every Durable Object", () => {
  it("ends the day with the same tasks, revisions, notifications and drafts as a day with no restart", async () => {
    const unbroken = await day("unbroken", { idle: [] });
    expect(new Set(unbroken.seen).size).toBe(1);
    expect(scoreDay(unbroken.log, key).filter((c) => !c.ok)).toEqual([]);

    const broken = await day("broken", { idle: [at("07:45"), at("08:15")], during: "sb-mail-metro-flour-terms" });
    expect(new Set(broken.seen).size).toBe(4); // three stops, four different objects
    expect(broken.reloads).toEqual([{ tasks: [], modelCalls: 0 }, { tasks: [key.tasks.id], modelCalls: 0 }]);
    expect(outcome(broken.log)).toEqual(outcome(unbroken.log));
    const times = (l: DayLog) => l.notifications.map((n) => Date.parse(n.deliverAt));
    const [late, same] = times(broken.log).map((t, i) => t - times(unbroken.log)[i]);
    expect(late).toBeGreaterThan(0);
    expect(late).toBeLessThanOrEqual(LEASE_MS + 1000); // the crash costs at most one lease
    expect(same).toBe(0);
    expect(broken.log.lines.find((l) => l.source === "sb-mail-metro-flour-terms")!.attempts).toBeGreaterThan(1);
  }, 300_000);
});
