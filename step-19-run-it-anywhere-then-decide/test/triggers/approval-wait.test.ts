// While a duty run waits 24 simulated hours for an approval, nothing runs: the Harness reports itself not active, with
// the deadline as its next wake, so a Durable Object would arm an alarm and sleep. The approval still resumes it, after
// a restart too. A fake clock and timer; no model call.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createModels } from "@earendil-works/pi-ai";
import type { Wake } from "@earendil-works/pi-durable";
import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";
import { describe, expect, it } from "vitest";
import { openDutyRuns } from "../../src/triggers/approval-wait.ts";

const HOUR = 3600_000;
const T0 = Date.parse("2027-03-03T08:00:00+05:00");

function fakeClock() {
  let t = T0;
  const timers: { at: number; fn: () => void }[] = [];
  return {
    now: () => t,
    setTimer: (fn: () => void, ms: number) => {
      const x = { at: t + ms, fn };
      timers.push(x);
      return () => {
        const i = timers.indexOf(x);
        if (i >= 0) timers.splice(i, 1);
      };
    },
    advance(ms: number) {
      t += ms;
      for (const x of timers.filter((x) => x.at <= t)) {
        timers.splice(timers.indexOf(x), 1);
        x.fn();
      }
    },
  };
}

describe("a duty run waiting for approval sleeps, and the approval resumes it", () => {
  it("not active for 24 simulated hours, the alarm at the deadline; the owner's yes completes it", async () => {
    const clock = fakeClock();
    const wakes: Wake[] = [];
    const runs = await openDutyRuns({ storage: await openNodeSqliteStorage(join(mkdtempSync(join(tmpdir(), "wait-")), "s.sqlite")), models: createModels(), onWake: (w) => wakes.push(w), now: clock.now, setTimer: clock.setTimer as never });
    const input = { orgId: "sunrise-bakery", taskId: "metro-flour-terms", revision: 2, until: T0 + 72 * HOUR };
    const id = await runs.wait(input);
    for (let h = 0; h < 24; h++) {
      clock.advance(HOUR);
      await new Promise((r) => setTimeout(r, 0));
    }
    const w = runs.harness.wake();
    expect(wakes.at(-1)).toEqual(w); // the host was told
    expect(w.active).toBe(false); // nothing to run: the object can sleep
    expect(w.at).toBe(input.until); // the only alarm is the deadline
    expect(await runs.answer(id, input, { answer: "approve", by: "u-nadia" })).toBe("delivered");
    expect(await runs.result(id)).toEqual({ answer: "approve", by: "u-nadia" });
    expect(await runs.answer(id, input, { answer: "approve", by: "u-nadia" })).not.toBe("delivered"); // a second yes does nothing
    await runs.close();
  }, 30_000);

  it("survives a restart while asleep: a new Harness on the same storage takes the answer", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "wait-")), "s.sqlite");
    const clock = fakeClock();
    const input = { orgId: "sunrise-bakery", taskId: "metro-flour-terms", revision: 2, until: T0 + 72 * HOUR };
    const first = await openDutyRuns({ storage: await openNodeSqliteStorage(file), models: createModels(), onWake: () => {}, now: clock.now, setTimer: clock.setTimer as never });
    const id = await first.wait(input);
    await new Promise((r) => setTimeout(r, 20));
    await first.close(); // the object is evicted
    clock.advance(24 * HOUR);
    const second = await openDutyRuns({ storage: await openNodeSqliteStorage(file), models: createModels(), onWake: () => {}, now: clock.now, setTimer: clock.setTimer as never });
    second.harness.resume();
    expect(await second.answer(id, input, { answer: "approve", by: "u-nadia" })).toBe("delivered");
    expect(await second.result(id)).toEqual({ answer: "approve", by: "u-nadia" });
    await second.close();
  }, 30_000);

  it("after the deadline the wait expires, and a late answer is refused", async () => {
    const clock = fakeClock();
    const runs = await openDutyRuns({ storage: await openNodeSqliteStorage(join(mkdtempSync(join(tmpdir(), "wait-")), "s.sqlite")), models: createModels(), onWake: () => {}, now: clock.now, setTimer: clock.setTimer as never });
    const input = { orgId: "sunrise-bakery", taskId: "t", revision: 1, until: T0 + 2 * HOUR };
    const id = await runs.wait(input);
    await new Promise((r) => setTimeout(r, 20));
    clock.advance(3 * HOUR);
    runs.alarm(); // the host's alarm at the deadline
    expect(await runs.result(id)).toEqual({ expired: true });
    expect(await runs.answer(id, input, { answer: "approve", by: "u-nadia" })).not.toBe("delivered");
    await runs.close();
  }, 30_000);
});
