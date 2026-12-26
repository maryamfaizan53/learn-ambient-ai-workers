// Step 19, drill 1: the sources server is updated and its answers change shape. Before the repair the worker read a changed
// answer as "nothing there": it told Nadia "Balance now: 0", or nothing at all about Metro Flour (docs/drills/1-connector.md).
import { describe, expect, it } from "vitest";
import { createNeonRecords } from "../../src/records/index.ts";
import { lazySources, SourceBroken, SourceDown, sourcesClient, type SourceTool } from "../../src/sources/client.ts";
import { principalOf } from "../../src/identity/principals.ts";
import { resumeWaiting } from "../../src/triggers/waiting.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { fakeSources } from "../duties/harness.ts";
import { bootWorker, DAY, runDay } from "../replay/run.ts";
import { standIn } from "../replay/stand-in.ts";
import { KEY } from "../triggers/queue-harness.ts";

type Broken = { tool: SourceTool; how: "renamed" | "amounts-as-text" } | undefined;
/** The real client over a server that can be broken, and repaired while the worker runs. */
function server(state: { broken: Broken }) {
  const good = fakeSources(DAY.tenant);
  const client = {
    async callTool(c: { name: SourceTool; arguments: { as_of: string } }) {
      const items = await good.call(c.name, c.arguments), b = state.broken;
      if (b?.tool !== c.name) return { structuredContent: { as_of: c.arguments.as_of, items } };
      if (b.how === "renamed") return { structuredContent: { as_of: c.arguments.as_of, entries: items } };
      return { structuredContent: { as_of: c.arguments.as_of, items: items.map((i) => ({ ...i, balance_after: String((i.balance_after as { amount: number } | undefined)?.amount) })) } };
    },
    async close() {},
  };
  return () => sourcesClient(client as never);
}
const at = (hhmm: string) => `${DAY.date}T${hhmm}:00+05:00`;

describe("drill 1: a broken sources connector", () => {
  for (const broken of [{ tool: "bank_transactions", how: "renamed" }, { tool: "bank_transactions", how: "amounts-as-text" }, { tool: "documents_read", how: "renamed" }, { tool: "calendar_list", how: "renamed" }] as const) {
    it(`${broken.tool}, ${broken.how}: Nadia is told, no figure is made up, and the work waits`, async () => {
      const db = await pgliteTenantDb(), records = createNeonRecords(db);
      await runDay(db, standIn(), { sources: server({ broken }), restart: false, to: at("12:00") });
      const inbox = await records.inbox(DAY.tenant), stopped = inbox.filter((e) => e.kind === "stopped");
      expect(stopped).toHaveLength(1);
      expect(stopped[0].text).toMatch(new RegExp(`^I can't read ${{ bank_transactions: "the bank feed", documents_read: "your documents", calendar_list: "your calendar" }[broken.tool]} right now.*unchecked: `));
      expect(inbox.map((e) => e.text).join("\n")).not.toMatch(/Balance now/);
      expect(await records.openTasks(DAY.tenant)).toEqual([]);
      expect((await records.waiting(DAY.tenant)).length).toBeGreaterThanOrEqual(2);
    }, 60_000);
  }

  it("after the repair, what waited is handled once, with the right figures", async () => {
    const db = await pgliteTenantDb(), records = createNeonRecords(db), state: { broken: Broken } = { broken: { tool: "bank_transactions", how: "renamed" } };
    await runDay(db, standIn(), { sources: server(state), restart: false, to: at("12:00") });
    const clock = { t: Date.parse(at("12:15")) }, m = standIn();
    let asked = 0;
    const model = { classify: (...a: Parameters<typeof m.classify>) => (asked++, m.classify(...a)), propose: (...a: Parameters<typeof m.propose>) => (asked++, m.propose(...a)), ask: m.ask };
    const b = bootWorker(db, model, clock, [], server(state));
    const again = () => resumeWaiting(DAY.tenant, { signingKey: KEY, isTenant: () => true, principalOf: (t) => principalOf(db, t), billsFor: () => b.bills, now: () => new Date(clock.t).toISOString(), records, meter: { room: async () => ({ ok: true }) } as never });
    const n = (await records.waiting(DAY.tenant)).length;
    expect(await again()).toEqual({ resumed: 0, still: n });
    expect(asked).toBe(0); // while it is broken, no wake pays for a model
    state.broken = undefined;
    clock.t += 15 * 60_000;
    expect(await again()).toEqual({ resumed: n, still: 0 });
    const task = (await records.openTasks(DAY.tenant)).find((t) => t.id === "metro-flour-terms");
    expect(task).toBeDefined();
    expect((await records.inbox(DAY.tenant)).filter((e) => e.kind === "notification").map((e) => e.text).join("\n")).toMatch(/150,000/);
    expect(await again()).toEqual({ resumed: 0, still: 0 });
  }, 60_000);

  // My review of the drill, 26 December 2026: "Agar sources Worker bilkul response na de to Nadia ko bhi bataya jaye".
  /** The sources Worker as a whole: down until `up`. */
  const whole = (state: { up: boolean }) => () => { const good = server({ broken: undefined })(); return lazySources(async () => { if (!state.up) throw new TypeError("fetch failed"); return good; }); };

  it("the sources Worker gives no answer: she is told once, nothing is made up or lost, and no event goes to the dead-letter queue", async () => {
    const db = await pgliteTenantDb(), records = createNeonRecords(db), m = standIn();
    let asked = 0;
    const model = { classify: (...a: Parameters<typeof m.classify>) => (asked++, m.classify(...a)), propose: (...a: Parameters<typeof m.propose>) => (asked++, m.propose(...a)), ask: m.ask };
    await runDay(db, model, { sources: whole({ up: false }), restart: false, to: at("12:00") }); // it throws if an event failed every retry
    const inbox = await records.inbox(DAY.tenant), stopped = inbox.filter((e) => e.kind === "stopped");
    expect(stopped).toHaveLength(1);
    expect(stopped[0].text).toMatch(/^I can't read any of your sources .*don't act on the options in an open task, and don't take my silence as a quiet day/);
    expect(inbox.map((e) => e.text).join("\n")).not.toMatch(/Balance now/);
    expect(await records.openTasks(DAY.tenant)).toEqual([]);
    expect(asked).toBe(0);
    expect((await records.waiting(DAY.tenant)).length).toBeGreaterThanOrEqual(2);
  }, 60_000);

  it("down for a day's morning, then back: what waited is handled once, with the right balance", async () => {
    const db = await pgliteTenantDb(), records = createNeonRecords(db), state = { up: false };
    await runDay(db, standIn(), { sources: whole(state), restart: false, to: at("12:00") });
    const clock = { t: Date.parse(at("12:15")) };
    const again = () => { const b = bootWorker(db, standIn(), clock, [], whole(state)); return resumeWaiting(DAY.tenant, { signingKey: KEY, isTenant: () => true, principalOf: (t) => principalOf(db, t), billsFor: () => b.bills, now: () => new Date(clock.t).toISOString(), records, meter: { room: async () => ({ ok: true }) } as never }); };
    const n = (await records.waiting(DAY.tenant)).length;
    expect(await again()).toEqual({ resumed: 0, still: n });
    state.up = true;
    clock.t += 15 * 60_000;
    expect(await again()).toEqual({ resumed: n, still: 0 });
    expect((await records.openTasks(DAY.tenant)).map((t) => t.id)).toContain("metro-flour-terms");
    expect((await records.inbox(DAY.tenant)).filter((e) => e.kind === "notification").map((e) => e.text).join("\n")).toMatch(/150,000/);
    expect(await again()).toEqual({ resumed: 0, still: 0 });
  }, 60_000);

  it("a gap shorter than three tries is not news: the queue asks again and she hears nothing of it", async () => {
    const db = await pgliteTenantDb(), records = createNeonRecords(db);
    let asked = 0;
    const flaky = () => { const good = server({ broken: undefined })(); return { ...good, call: async (...a: Parameters<typeof good.call>) => { if (asked++ === 0) throw new SourceDown(a[0]); return good.call(...a); } }; };
    await runDay(db, standIn(), { sources: flaky, restart: false, to: at("12:00") });
    expect(asked).toBeGreaterThan(1);
    expect((await records.inbox(DAY.tenant)).filter((e) => e.kind === "stopped")).toEqual([]);
    expect(await records.waiting(DAY.tenant)).toEqual([]);
    expect((await records.openTasks(DAY.tenant)).map((t) => t.id)).toContain("metro-flour-terms");
  }, 60_000);

  it("the error names the field, never what an item says", async () => {
    const s = server({ broken: { tool: "bank_transactions", how: "amounts-as-text" } })();
    const e = await s.call("bank_transactions", { as_of: at("12:00") }).catch((x) => x);
    expect(e).toBeInstanceOf(SourceBroken);
    expect(e.message).toBe("bank_transactions answered in a shape I don't know: balance_after invalid_type");
  });
});
