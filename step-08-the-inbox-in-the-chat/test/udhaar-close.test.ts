// The month-end udhaar close (founder's choice 2-d: a Cron starts a Workflow). The process logic is tested
// with a fake step runner that behaves like Workflows: each named step's result is saved, and a rerun after a
// crash returns saved results instead of running the step again.
import { describe, expect, it } from "vitest";
import { createFakeUdhaarPort } from "../src/dsor/fake.ts";
import { createDoor } from "../src/dsor/door.ts";
import { createMemoryAuthority } from "../src/dsor/authority.ts";
import { createMemoryCaseFile } from "../src/ssor/case-file.ts";
import { closeId, isLastDayInKarachi, runUdhaarClose, type CloseDeps, type Step } from "../src/process/udhaar-close.ts";

const owner = { companyId: "shop-a", userId: "owner-a" };

class FakeStep implements Step {
  saved = new Map<string, unknown>();
  ran: string[] = [];
  events = new Map<string, unknown>();
  crashAfter?: string;
  async do<T>(name: string, fn: () => Promise<T>): Promise<T> {
    if (this.saved.has(name)) return this.saved.get(name) as T;
    this.ran.push(name);
    const out = await fn();
    this.saved.set(name, out);
    if (this.crashAfter === name) { this.crashAfter = undefined; throw new Error("crash"); }
    return out;
  }
  async waitForEvent<T>(name: string, opts: { type: string; timeout: string }): Promise<{ payload: T }> {
    if (this.saved.has(name)) return this.saved.get(name) as { payload: T };
    if (!this.events.has(opts.type)) throw new Error(`timeout waiting for ${opts.type}`);
    const ev = { payload: this.events.get(opts.type) as T };
    this.saved.set(name, ev);
    return ev;
  }
}

async function shop() {
  const port = createFakeUdhaarPort();
  const authority = createMemoryAuthority({ "shop-a": { "owner-a": "owner", "system:close": "system" } });
  const door = createDoor({ port, authority, now: () => new Date("2026-12-31T18:00:00Z") });
  const p = await door.proposeUdhaar(owner, { messageId: "m1", customerName: "Akram", kind: "udhaar", amount: "500" });
  await door.confirmUdhaar(owner, { proposalId: p.proposalId, answer: "yes" });
  const sent: { key: string; text: string }[] = [];
  const deps: CloseDeps = {
    door, authority, caseFile: createMemoryCaseFile(),
    notify: async (_ctx, key, text) => { if (!sent.some((s) => s.key === key)) sent.push({ key, text }); },
    now: () => new Date("2026-12-31T18:00:00Z"),
  };
  return { deps, sent };
}

describe("month-end udhaar close", () => {
  it("has a stable id per shop and month, so a second start finds the first", () => {
    expect(closeId("shop-a", "2026-12")).toBe("company-shop-a-close-2026-12");
  });

  it("runs only on the last day of the month in Karachi time", () => {
    expect(isLastDayInKarachi(new Date("2026-12-31T18:00:00Z"))).toBe(true); // 11 PM Karachi, 31 Dec
    expect(isLastDayInKarachi(new Date("2026-12-30T18:00:00Z"))).toBe(false);
    expect(isLastDayInKarachi(new Date("2026-11-30T18:00:00Z"))).toBe(true);
  });

  it("reads balances, records them and the decision BEFORE sending, then waits for the owner's check", async () => {
    const { deps, sent } = await shop();
    const step = new FakeStep();
    step.events.set("owner-check", { answer: "haan", userId: "owner-a" });
    const out = await runUdhaarClose(step, deps, { companyId: "shop-a", period: "2026-12" });
    expect(out.status).toBe("closed");
    expect(sent.map((s) => s.key)).toEqual(["company-shop-a-close-2026-12:summary", "company-shop-a-close-2026-12:report"]);
    expect(sent[0].text).toContain("Akram");
    const h = await deps.caseFile.history(owner, "udhaar-close:2026-12");
    expect(h.map((r) => `${r.type}/${r.origin}`)).toEqual(["episode/observed", "decision/inferred", "claim/confirmed"]);
  });

  it("a crash after sending the summary never sends it twice", async () => {
    const { deps, sent } = await shop();
    const step = new FakeStep();
    step.events.set("owner-check", { answer: "haan", userId: "owner-a" });
    step.crashAfter = "send summary";
    await expect(runUdhaarClose(step, deps, { companyId: "shop-a", period: "2026-12" })).rejects.toThrow("crash");
    await runUdhaarClose(step, deps, { companyId: "shop-a", period: "2026-12" }); // Workflows reruns from the top
    expect(sent.filter((s) => s.key.endsWith(":summary"))).toHaveLength(1);
    expect(step.ran.filter((n) => n === "send summary")).toHaveLength(1);
  });

  it("the owner's 'nahi' stops the close: no report", async () => {
    const { deps, sent } = await shop();
    const step = new FakeStep();
    step.events.set("owner-check", { answer: "nahi", userId: "owner-a" });
    expect((await runUdhaarClose(step, deps, { companyId: "shop-a", period: "2026-12" })).status).toBe("owner_said_no");
    expect(sent.map((s) => s.key)).toEqual(["company-shop-a-close-2026-12:summary"]);
  });

  it("no answer before the deadline: recorded, no report", async () => {
    const { deps, sent } = await shop();
    const step = new FakeStep(); // no event arrives
    expect((await runUdhaarClose(step, deps, { companyId: "shop-a", period: "2026-12" })).status).toBe("no_answer");
    expect(sent).toHaveLength(1);
    const h = await deps.caseFile.history(owner, "udhaar-close:2026-12");
    expect(h.at(-1)).toMatchObject({ type: "claim", origin: "inferred" });
  });

  it("an event claiming a yes from someone who is not the owner is refused (authority re-checked)", async () => {
    const { deps, sent } = await shop();
    const step = new FakeStep();
    step.events.set("owner-check", { answer: "haan", userId: "someone-else" });
    expect((await runUdhaarClose(step, deps, { companyId: "shop-a", period: "2026-12" })).status).toBe("refused_event");
    expect(sent).toHaveLength(1);
  });
});
