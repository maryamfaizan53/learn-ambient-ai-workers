// Step 23: long work in the chat. Made-up companies; jobs are fakes standing in for the step 19 Workflow.
import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { buildMcpServer } from "../../src/mcp/server.ts";
import { createFakeJobs, createMemoryJobEvents, type JobEvent } from "../../src/process/jobs.ts";
import { seal, unseal } from "../../src/mcp/seal.ts";
import { A, B, world } from "../tenant/helpers.ts";

const KEY = "made-up-seal-key-for-tests-32-chars-min";

async function connect(opts: { who?: typeof A; elicit?: boolean | "decline" | "no"; roleNow?: string } = {}) {
  const w = world();
  const events = createMemoryJobEvents();
  const jobs = createFakeJobs(events);
  const who = opts.who ?? A;
  const server = buildMcpServer({
    door: w.door, tenant: { ctx: who, role: "owner" },
    longWork: { jobs, sealKey: KEY, approvalLink: async (c, u, j) => `https://ledger.test/approve?for=${u}&job=${j}`, currentRole: async () => opts.roleNow ?? "owner" },
  });
  const elicit = opts.elicit ?? true;
  const client = new Client({ name: "t", version: "1" }, { capabilities: elicit ? { elicitation: { form: {} } } : {} });
  let asked = 0;
  if (elicit) client.setRequestHandler("elicitation/create", async () => { asked++; return elicit === "decline" ? { action: "decline" } : { action: "accept", content: { confirm: elicit !== "no" } }; });
  const [ct, st] = InMemoryTransport.createLinkedPair();
  await server.connect(st); await client.connect(ct);
  return { client, jobs, events, asked: () => asked };
}

describe("long work: start and follow", () => {
  it("start_close returns a job handle at once, for the signed-in company; the same month twice is the same job", async () => {
    const { client } = await connect();
    const r1: any = await client.callTool({ name: "start_close", arguments: { period: "2026-12" } });
    const r2: any = await client.callTool({ name: "start_close", arguments: { period: "2026-12" } });
    expect(r1.structuredContent.jobId).toBe("company-shop-a-close-2026-12");
    expect(r2.structuredContent.jobId).toBe(r1.structuredContent.jobId);
  });
  it("job status is reported for the right company only", async () => {
    const a = await connect();
    await a.client.callTool({ name: "start_close", arguments: { period: "2026-12" } });
    const ok: any = await a.client.callTool({ name: "get_job_status", arguments: { jobId: "company-shop-a-close-2026-12" } });
    expect(ok.structuredContent.status).toBe("running");
    const b = await connect({ who: B });
    const no: any = await b.client.callTool({ name: "get_job_status", arguments: { jobId: "company-shop-a-close-2026-12" } });
    expect(no.isError).toBe(true);
    expect(JSON.stringify(no)).not.toMatch(/running/);
  });
  it("events go only to subscribers of the same company and carry no record contents", async () => {
    const { client, events, jobs } = await connect();
    const seenA: JobEvent[] = []; const seenB: JobEvent[] = [];
    events.subscribe("shop-a", (e) => seenA.push(e));
    events.subscribe("shop-b", (e) => seenB.push(e));
    await client.callTool({ name: "start_close", arguments: { period: "2026-12" } });
    await jobs.set("company-shop-a-close-2026-12", "waiting");
    expect(seenA.map((e) => e.status)).toEqual(["running", "waiting"]);
    expect(seenB).toEqual([]);
    for (const e of seenA) expect(Object.keys(e).sort()).toEqual(["at", "companyId", "jobId", "status"]);
  });
});

describe("long work: the owner's confirmation", () => {
  async function waiting(opts: Parameters<typeof connect>[0] = {}) {
    const c = await connect(opts);
    await c.client.callTool({ name: "start_close", arguments: { period: "2026-12" } });
    await c.jobs.set("company-shop-a-close-2026-12", "waiting");
    return c;
  }
  it("approve_close asks the person and does nothing until they say yes", async () => {
    const c = await waiting({ elicit: true });
    const r: any = await c.client.callTool({ name: "approve_close", arguments: { jobId: "company-shop-a-close-2026-12" } });
    expect(c.asked()).toBe(1);
    expect(r.content[0].text).toMatch(/Confirmed/);
    expect(c.jobs.confirmations).toEqual([{ jobId: "company-shop-a-close-2026-12", userId: "owner-a" }]);
  });
  it("no, or closing the form, changes nothing", async () => {
    for (const elicit of ["no", "decline"] as const) {
      const c = await waiting({ elicit });
      await c.client.callTool({ name: "approve_close", arguments: { jobId: "company-shop-a-close-2026-12" } }).catch(() => undefined);
      expect(c.jobs.confirmations).toEqual([]);
    }
  });
  it("an app without forms gets the signed link (step 20), never a model-confirmable second call", async () => {
    const c = await waiting({ elicit: false });
    const r: any = await c.client.callTool({ name: "approve_close", arguments: { jobId: "company-shop-a-close-2026-12" } });
    expect(r.content[0].text).toMatch(/https:\/\/ledger\.test\/approve\?for=owner-a&job=company-shop-a-close-2026-12/);
    expect(c.jobs.confirmations).toEqual([]);
  });
  it("an owner demoted while the close ran is refused at the moment of confirming, with a clear reason", async () => {
    const c = await waiting({ elicit: true, roleNow: "staff" });
    const r: any = await c.client.callTool({ name: "approve_close", arguments: { jobId: "company-shop-a-close-2026-12" } });
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toMatch(/only the owner/);
    expect(c.jobs.confirmations).toEqual([]);
  });
  it("another company's job can't be confirmed", async () => {
    const c = await connect({ who: B });
    const r: any = await c.client.callTool({ name: "approve_close", arguments: { jobId: "company-shop-a-close-2026-12" } });
    expect(r.isError).toBe(true);
  });
});

describe("sealed requestState", () => {
  const b = { companyId: "shop-a", userId: "owner-a", tool: "approve_close", args: { jobId: "company-shop-a-close-2026-12" } };
  it("accepts the exact binding, and refuses another person, company, tool, changed arguments, expiry or a forged seal", async () => {
    const s = await seal(KEY, b, 600);
    expect(await unseal(KEY, s, b)).toEqual({ ok: true });
    expect((await unseal(KEY, s, { ...b, userId: "owner-b" })).ok).toBe(false);
    expect((await unseal(KEY, s, { ...b, companyId: "shop-b" })).ok).toBe(false);
    expect((await unseal(KEY, s, { ...b, tool: "start_close" })).ok).toBe(false);
    expect((await unseal(KEY, s, { ...b, args: { jobId: "company-shop-a-close-2027-01" } })).ok).toBe(false);
    expect(await unseal(KEY, await seal(KEY, b, -1), b)).toEqual({ ok: false, reason: "expired" });
    expect((await unseal("another-key-of-at-least-32-characters!!", s, b)).ok).toBe(false);
    expect((await unseal(KEY, s.replace(/.$/, (c) => (c === "0" ? "1" : "0")), b)).ok).toBe(false);
  });
});
