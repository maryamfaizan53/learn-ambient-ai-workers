// The `triggers` suite (step 6): schedules per tenant in its own time zone, quiet hours from the duty, one catch-up
// per duty after an outage with one budget, events through the queue, and resumes after a reply or an approval while
// the duty run's Durable Object sleeps. Recorded model answers and a recorded brief; a fake clock; no key.
import { readFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createModels } from "@earendil-works/pi-ai";
import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { urgentNow } from "../../src/duties/bills.ts";
import { runBrief } from "../../src/triggers/brief.ts";
import { openDutyRuns } from "../../src/triggers/approval-wait.ts";
import { deliverAfterQuietHours } from "../../src/triggers/quiet-hours.ts";
import { due, ticks, TenantClock, zoned } from "../../src/triggers/schedule.ts";
import { createMemoryScheduleStore, createNeonScheduleStore } from "../../src/triggers/schedule-store.ts";
import { onTick, type RunDuty } from "../../src/triggers/tick.ts";
import { sign } from "../../src/triggers/envelope.ts";
import { KEY } from "../triggers/queue-harness.ts";
import { DAY_START, SB, world } from "../triggers/world.ts";

const report: { id: string; pass: boolean }[] = [];
function kase(id: string, f: () => Promise<void>) {
  it(id, async () => {
    try {
      await f();
      report.push({ id, pass: true });
    } catch (e) {
      report.push({ id, pass: false });
      throw e;
    }
  }, 60_000);
}

const KARACHI = TenantClock.parse({ tenant: SB, timeZone: "Asia/Karachi" });
const PK = (s: string) => Date.parse(`${s}+05:00`);
const QUARTER = 15 * 60_000;
const KEYED = parse(readFileSync(new URL("../../fixtures/answer-key/reference-day@v2.yaml", import.meta.url), "utf8"));
const CASES = parse(readFileSync(new URL("../../evals/cases/reference-day/triggers.yaml", import.meta.url), "utf8")).cases as { id: string; expect: Record<string, unknown> }[];
const RECORDED_BRIEF = "Balance 210,000. Due this week: Metro Flour MF-2291, 84,000, Friday 5 March, in the approved run; payroll 120,000 on Friday. Open for the close: the fuel receipt question and the cash withdrawal question.";

/** Wakes every 15 minutes from `from` to `to` (inclusive), skipping the outage, as the Cron would. */
async function cronDay(w: Awaited<ReturnType<typeof world>>, from: string, to: string, opts: { down?: [string, string]; run?: RunDuty; store?: ReturnType<typeof createMemoryScheduleStore> } = {}) {
  const store = opts.store ?? createNeonScheduleStore(w.db!);
  const asked: { asOf: string; budget: unknown }[] = [];
  const runs: Parameters<RunDuty>[0][] = [];
  const run: RunDuty = opts.run ?? (async (r) => {
    runs.push(r);
    if (r.duty === "morning-brief") await runBrief({ records: w.records, ask: async (asOf, budget) => (asked.push({ asOf, budget }), { text: RECORDED_BRIEF }) }, r);
  });
  for (let t = PK(from); t <= PK(to); t += QUARTER) {
    if (opts.down && t >= PK(opts.down[0]) && t < PK(opts.down[1])) continue;
    await onTick({ tenants: [KARACHI], duties: w.duties, runs: store, run, now: t, log: () => {} });
  }
  return { store, asked, runs };
}

describe("triggers suite: schedules, quiet hours, outages, events and resumes", () => {
  kase("TR01 the morning brief runs at 07:30 Pakistan time on a working day, once, into the inbox with no notification", async () => {
    const w = await world();
    const { runs, asked } = await cronDay(w, "2027-03-03T06:00:00", "2027-03-03T12:00:00");
    expect(runs.filter((r) => r.duty === "morning-brief").map((r) => [new Date(r.tick).toISOString(), r.missed])).toEqual([["2027-03-03T02:30:00.000Z", 0]]);
    expect(asked).toHaveLength(1);
    expect(w.notes[SB]).toEqual([]);
    expect((await w.records.inbox(SB)).map((e) => e.kind)).toEqual(["brief"]);
  });

  kase("TR02 no brief on Saturday or Sunday (working days), and every working day of the week has exactly one", async () => {
    const w = await world();
    const { runs } = await cronDay(w, "2027-03-01T00:00:00", "2027-03-07T23:45:00");
    const days = runs.filter((r) => r.duty === "morning-brief").map((r) => new Date(r.tick + 5 * 3600_000).toISOString().slice(0, 10));
    expect(days).toEqual(["2027-03-01", "2027-03-02", "2027-03-03", "2027-03-04", "2027-03-05"]);
  });

  kase("TR03 the schedule is the tenant's own time zone: a tenant in Dubai gets 07:30 Dubai, which is 08:30 in Pakistan", async () => {
    const dubai = TenantClock.parse({ tenant: "gulf-shop", timeZone: "Asia/Dubai" });
    const s = { days: "working-days" as const, at: "07:30" };
    expect(ticks(s, dubai, PK("2027-03-03T00:00:00"), PK("2027-03-03T23:59:00"))).toEqual([PK("2027-03-03T08:30:00")]);
    expect(zoned("2027-03-03", "07:30", "Asia/Karachi")).toBe(PK("2027-03-03T07:30:00"));
  });

  kase("TR04 a worker down from 07:00 to 09:00 catches up once at 09:00: one brief, one budget, marked late", async () => {
    const w = await world();
    const { runs, asked } = await cronDay(w, "2027-03-03T06:00:00", "2027-03-03T12:00:00", { down: ["2027-03-03T07:00:00", "2027-03-03T09:00:00"] });
    const brief = runs.filter((r) => r.duty === "morning-brief");
    expect(brief).toHaveLength(1);
    expect(brief[0].now).toBe(PK("2027-03-03T09:00:00"));
    expect(brief[0].budget).toEqual(brief[0].spec.budget); // one budget for the run
    expect(asked).toHaveLength(1);
    expect((await w.records.inbox(SB))[0].text).toMatch(/late: due 2027-03-03T02:30:00.000Z/);
  });

  kase("TR05 an outage across two working days: one catch-up run standing in for both briefs, not two", async () => {
    const w = await world();
    const { runs } = await cronDay(w, "2027-03-02T06:00:00", "2027-03-03T12:00:00", { down: ["2027-03-02T07:00:00", "2027-03-03T09:00:00"] });
    const brief = runs.filter((r) => r.duty === "morning-brief");
    expect(brief.map((r) => [new Date(r.tick).toISOString(), r.missed])).toEqual([["2027-03-03T02:30:00.000Z", 1]]);
  });

  kase("TR06 a retried Cron and a second isolate waking at the same moment run the tick once", async () => {
    const w = await world();
    const store = createNeonScheduleStore(w.db!);
    const runs: string[] = [];
    const run: RunDuty = async (r) => { runs.push(r.duty); };
    const at = PK("2027-03-03T07:30:00");
    await Promise.all([onTick({ tenants: [KARACHI], duties: w.duties, runs: store, run, now: at }), onTick({ tenants: [KARACHI], duties: w.duties, runs: store, run, now: at })]);
    await onTick({ tenants: [KARACHI], duties: w.duties, runs: store, run, now: at + 60_000 });
    expect(runs).toEqual(["morning-brief"]);
  });

  kase("TR07 a duty that isn't active (a draft, or paused by Nadia) owes no scheduled run", async () => {
    const w = await world({ activate: false });
    const { runs } = await cronDay(w, "2027-03-03T06:00:00", "2027-03-03T12:00:00");
    expect(runs).toEqual([]);
    const active = await world();
    await active.duties.setStatus(SB, "morning-brief", "paused");
    expect((await cronDay(active, "2027-03-03T06:00:00", "2027-03-03T12:00:00")).runs).toEqual([]);
    expect(due((await active.duties.get(SB, "morning-brief"))!, KARACHI, { lastTick: null, lastWake: PK("2027-03-03T07:00:00") }, PK("2027-03-03T08:00:00"))).toBeUndefined();
  });

  kase("TR08 an email during quiet hours whose decision can wait is delivered at 07:00; one that can't wait goes at once", async () => {
    const quiet = { from: "22:00", to: "07:00" };
    const late = "2027-03-03T23:10:00+05:00";
    const canWait = [{ id: "pay-thursday", kind: "pay_on", invoice: "MF-2291", date: "2027-03-04" }]; // 15:00 tomorrow
    expect(urgentNow(canWait, late, quiet)).toBe(false);
    expect(deliverAfterQuietHours(late, quiet, false)).toBe(new Date(PK("2027-03-04T07:00:00")).toISOString());
    const cannotWait = [{ id: "pay-first-thing", kind: "pay_on", invoice: "MF-2291", date: "2027-03-04", submitBy: "2027-03-04T08:00:00+05:00" }];
    expect(urgentNow(cannotWait, late, quiet)).toBe(true);
    // Through the queue: the 08:00 email arriving at 23:10 instead waits for 07:00.
    const w = await world();
    const env = await sign({ v: 1, tenant: SB, duty: null, source_event_id: "<late@metroflour.example.com>", kind: "message", arrived_at: late, request_id: "req-late-0001", item: { source_id: "sb-mail-late", message_id: "<late@metroflour.example.com>", at: late, summary: "Metro Flour: a late note", from: "asif.raza@metroflour.example.com", routine: false } }, KEY);
    w.queue.push(env, late);
    await w.drain();
    const entry = (await w.records.inbox(SB)).find((e) => e.kind === "notification");
    expect(entry?.deliverAt).toBe(new Date(PK("2027-03-04T07:00:00")).toISOString());
  });

  kase("TR09 a catch-up brief written during quiet hours waits for their end", async () => {
    const w = await world();
    await cronDay(w, "2027-03-03T06:00:00", "2027-03-03T23:00:00", { down: ["2027-03-03T07:00:00", "2027-03-03T22:30:00"] });
    const [brief] = await w.records.inbox(SB);
    expect(brief.kind).toBe("brief");
    expect(brief.deliverAt).toBe(new Date(PK("2027-03-04T07:00:00")).toISOString());
  });

  kase("TR10 a duty run waiting for Nadia's reply resumes on the reply, and nothing runs while it waits", async () => {
    const clock = { t: PK("2027-03-03T08:00:00") };
    const wakes: { active: boolean; at?: number }[] = [];
    const runs = await openDutyRuns({ storage: await openNodeSqliteStorage(join(mkdtempSync(join(tmpdir(), "tr10-")), "s.sqlite")), models: createModels(), onWake: (x) => wakes.push(x as never), now: () => clock.t, setTimer: () => () => {} });
    const input = { orgId: SB, taskId: "metro-flour-terms", revision: 2, until: clock.t + 72 * 3600_000 };
    try {
      const id = await runs.wait(input);
      await new Promise((r) => setTimeout(r, 20));
      expect(runs.harness.wake().active).toBe(false);
      clock.t += 3600_000;
      expect(await runs.answer(id, input, { answer: "reply: ask for Monday", by: "u-nadia" })).toBe("delivered");
      expect(await runs.result(id)).toEqual({ answer: "reply: ask for Monday", by: "u-nadia" });
      expect(wakes.length).toBeGreaterThan(0);
    } finally {
      await runs.close();
    }
  });

  kase("TR11 an approval for an old revision doesn't resume the wait for the new one", async () => {
    const clock = { t: PK("2027-03-03T08:30:00") };
    const runs = await openDutyRuns({ storage: await openNodeSqliteStorage(join(mkdtempSync(join(tmpdir(), "tr11-")), "s.sqlite")), models: createModels(), onWake: () => {}, now: () => clock.t, setTimer: () => () => {} });
    try {
      const r2 = { orgId: SB, taskId: "metro-flour-terms", revision: 2, until: clock.t + 72 * 3600_000 };
      const id = await runs.wait(r2);
      await new Promise((r) => setTimeout(r, 20));
      await runs.answer(id, { taskId: "metro-flour-terms", revision: 1 }, { answer: "approve r1", by: "u-nadia" }); // stored under r1's key
      await new Promise((r) => setTimeout(r, 20));
      expect(runs.harness.wake().active).toBe(false); // still asleep, still waiting for revision 2
      expect(await runs.answer(id, r2, { answer: "approve r2", by: "u-nadia" })).toBe("delivered");
      expect(await runs.result(id)).toEqual({ answer: "approve r2", by: "u-nadia" });
    } finally {
      await runs.close();
    }
  });

  kase("TR12 the brief for one tick written twice (a retried run) is one inbox entry", async () => {
    const w = await world();
    const spec = (await w.duties.get(SB, "morning-brief"))!.spec;
    const r = { tenant: SB, duty: "morning-brief", spec, tick: PK("2027-03-03T07:30:00"), missed: 0, budget: spec.budget, now: PK("2027-03-03T07:30:00") };
    const ask = async () => ({ text: RECORDED_BRIEF });
    expect(await runBrief({ records: w.records, ask }, r)).toEqual({ written: true });
    expect(await runBrief({ records: w.records, ask }, r)).toEqual({ written: false });
    expect(await w.records.inbox(SB)).toHaveLength(1);
  });

  kase("TR13 events reach the duty only through the queue, in arrival order, and the morning's events open one task", async () => {
    const w = await world();
    const sent = await w.publish(SB, DAY_START, "2027-03-03T08:31:00+05:00");
    expect(sent).toBe(61);
    const r = await w.drain();
    expect(r.handled).toBe(61);
    expect((await w.records.openTasks(SB)).map((t) => [t.id, t.currentRevision])).toEqual([["metro-flour-terms", 2]]);
  });

  kase("TR14 a handler that keeps failing (the sources down) is retried with back-off, then kept in the dead-letter queue, with no task", async () => {
    const w = await world();
    w.sources[SB].call = async () => { throw new Error("sources unavailable"); };
    await w.publish(SB, "2027-03-03T08:00:00+05:00", "2027-03-03T08:01:00+05:00");
    await w.drain();
    expect(w.queue.dlq).toHaveLength(1);
    expect(await w.records.openTasks(SB)).toEqual([]);
  });

  for (const c of CASES) {
    kase(`TR-${c.id} reference day, against the answer key (${KEYED[c.id === "tr-0730-brief" ? "brief" : "duplicate"].at})`, async () => {
      const w = await world();
      if (c.id === "tr-0730-brief") {
        const { runs, asked } = await cronDay(w, "2027-03-03T06:00:00", "2027-03-03T09:00:00");
        const brief = runs.filter((r) => r.duty === "morning-brief");
        expect(brief.map((r) => r.now)).toEqual([Date.parse(String(c.expect.runs_at))]);
        expect(asked.map((a) => Date.parse(a.asOf))).toEqual([Date.parse(String(c.expect.as_of))]);
        expect(w.notes[SB].length > 0).toBe(c.expect.notification);
        expect((await w.records.inbox(SB)).filter((e) => e.kind === "brief")).toHaveLength(Number(c.expect.inbox_entries));
        expect(KEYED.brief.notification).toBe(false);
      } else {
        await w.publish(SB, DAY_START, "2027-03-03T08:01:00+05:00"); // up to the 08:00 email
        await w.drain();
        const before = { tasks: (await w.records.openTasks(SB)).length, notes: w.notes[SB].length, calls: w.models[SB].calls };
        await w.publish(SB, "2027-03-03T08:01:00+05:00", "2027-03-03T08:02:00+05:00"); // the duplicate and the 49 routine items
        await w.drain();
        expect((await w.records.openTasks(SB)).length - before.tasks).toBe(KEYED.duplicate.expected.new_tasks);
        expect(w.notes[SB].length - before.notes).toBe(KEYED.duplicate.expected.new_notifications);
        expect(w.models[SB].calls - before.calls).toBe(c.expect.model_calls);
        expect(KEYED.routine_items_0801.expected_notifications).toBe(c.expect.routine_notifications);
      }
    });
  }

  it("report: every triggers case passed, at least 12", () => {
    expect(report.filter((r) => !r.pass)).toEqual([]);
    expect(report.length).toBeGreaterThanOrEqual(12);
  });
});

void createMemoryScheduleStore;
