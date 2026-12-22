// Step 41: outreach with the founder's approval before every batch. Made-up contacts and numbers only.
import { describe, expect, it } from "vitest";
import { createOutreachStore, dueFor, type Contact } from "../../src/outreach/outreach.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

const fake = (n: number) => `9200000000${String(n).padStart(2, "0")}`; // made-up, never a real number
let clock = new Date("2026-12-20T05:00:00Z");
const now = () => clock;

async function store() {
  const db = await pgliteTenantDb();
  const q = (t: string, p?: unknown[]) => db.raw.query(t, p as any[]) as any;
  return { s: createOutreachStore(q, now), q };
}

describe("who is due (pure rules)", () => {
  const base: Contact = { id: "ref-1", label: "Shop F", optedInAt: "2026-12-16T05:00:00Z", sentTemplates: [] };
  it("first follow-up after 2 days; never to a shop that said stop or replied; never twice", () => {
    const at = new Date("2026-12-18T06:00:00Z");
    expect(dueFor([base], "first_follow_up", new Date("2026-12-17T06:00:00Z"))).toEqual([]);
    expect(dueFor([base], "first_follow_up", at)).toHaveLength(1);
    expect(dueFor([{ ...base, optedOutAt: "2026-12-17T00:00:00Z" }], "first_follow_up", at)).toEqual([]);
    expect(dueFor([{ ...base, repliedAt: "2026-12-17T00:00:00Z" }], "first_follow_up", at)).toEqual([]);
    expect(dueFor([{ ...base, sentTemplates: ["first_follow_up"] }], "first_follow_up", at)).toEqual([]);
  });
  it("second follow-up only after the first, and 5 days after it", () => {
    const sent = { ...base, sentTemplates: ["first_follow_up" as const], lastSentAt: "2026-12-18T06:00:00Z" };
    expect(dueFor([base], "second_follow_up", new Date("2027-01-10T00:00:00Z"))).toEqual([]);
    expect(dueFor([sent], "second_follow_up", new Date("2026-12-22T06:00:00Z"))).toEqual([]);
    expect(dueFor([sent], "second_follow_up", new Date("2026-12-23T06:00:00Z"))).toHaveLength(1);
  });
});

describe("batches in Neon (PGlite)", () => {
  it("a draft sends nothing; after the founder approves, each contact gets it once; a repeat run sends nothing", async () => {
    clock = new Date("2026-12-20T05:00:00Z");
    const { s } = await store();
    await s.addContact({ id: "ref-1", label: "Shop F", waId: fake(1), optedInAt: "2026-12-16T05:00:00Z" });
    await s.addContact({ id: "ref-2", label: "Shop G", waId: fake(2), optedInAt: "2026-12-16T05:00:00Z" });
    const sent: string[] = [];
    const send = async (to: string) => { sent.push(to); };
    const { batchId, items } = await s.draftBatch("first_follow_up");
    expect(items).toHaveLength(2);
    expect(await s.sendApproved(send)).toEqual({ sent: 0, skipped: 0, unknown: 0 });
    expect(await s.approve(batchId)).toBe(true);
    expect(await s.sendApproved(send)).toEqual({ sent: 2, skipped: 0, unknown: 0 });
    expect(await s.sendApproved(send)).toEqual({ sent: 0, skipped: 0, unknown: 0 });
    expect(sent).toEqual([fake(1), fake(2)]);
    expect((await s.draftBatch("first_follow_up")).items).toEqual([]); // never the same template twice
  });
  it("a shop that says stop after the draft is skipped; a failed send is 'outcome unknown' and never retried", async () => {
    clock = new Date("2026-12-20T05:00:00Z");
    const { s } = await store();
    await s.addContact({ id: "ref-1", label: "Shop F", waId: fake(1), optedInAt: "2026-12-16T05:00:00Z" });
    await s.addContact({ id: "ref-2", label: "Shop G", waId: fake(2), optedInAt: "2026-12-16T05:00:00Z" });
    const { batchId } = await s.draftBatch("first_follow_up");
    await s.markReply(fake(1), "stop");
    await s.approve(batchId);
    let calls = 0;
    const r = await s.sendApproved(async () => { calls++; throw new Error("network"); });
    expect(r).toEqual({ sent: 0, skipped: 1, unknown: 1 });
    expect(await s.sendApproved(async () => { calls++; })).toEqual({ sent: 0, skipped: 0, unknown: 0 });
    expect(calls).toBe(1);
    expect(await s.funnel()).toEqual({ contacted: 1, lost: 1 });
  });
  it("the app role (what shop requests run as) can't read the tracker at all", async () => {
    const db = await pgliteTenantDb();
    await expect(db.withTenant("shop-a", (q) => q("SELECT * FROM outreach_contacts"))).rejects.toThrow();
  });
});
