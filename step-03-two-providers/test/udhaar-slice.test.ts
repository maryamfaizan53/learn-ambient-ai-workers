// Slice 2 failure cases from docs/spec-slice-2.md (founder's pick: all five), plus door tests
// named after the DSoR requirements they check (no claim of full conformance).
import { describe, expect, it } from "vitest";
import { createFakeUdhaarPort } from "../src/dsor/fake.ts";
import { createDoor, type Door } from "../src/dsor/door.ts";
import { createMemoryAuthority } from "../src/dsor/authority.ts";
import { udhaarTools } from "../src/tools/udhaar.ts";

const owner = { companyId: "shop-a", userId: "owner-a" };
const staff = { companyId: "shop-a", userId: "staff-a" };
const otherOwner = { companyId: "shop-b", userId: "owner-b" };

function setup() {
  const port = createFakeUdhaarPort();
  const authority = createMemoryAuthority({ "shop-a": { "owner-a": "owner", "staff-a": "staff" }, "shop-b": { "owner-b": "owner" } });
  const door: Door = createDoor({ port, authority, now: () => new Date("2026-12-14T10:00:00Z") });
  const tools = udhaarTools(door);
  return { port, door, tools };
}

describe("case 5: the owner says nahi", () => {
  it("nothing is posted", async () => {
    const { tools, port } = setup();
    const p = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "Customer One", kind: "udhaar", amount: "500" });
    expect(p.question).toMatch(/sahi hai\?/);
    const r = await tools.confirm_udhaar.run(owner, { proposalId: p.proposalId, answer: "no" });
    expect(r.status).toBe("discarded");
    expect(await port.listMovements(owner)).toEqual([]);
  });
});

describe("case 2: amount misread", () => {
  it("the question shows the amount understood, and nothing posts before yes", async () => {
    const { tools, port } = setup();
    const p = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "Customer One", kind: "udhaar", amount: "5000" });
    expect(p.question).toContain("Rs 5,000");
    expect(await port.listMovements(owner)).toEqual([]);
  });

  it("after nahi, a corrected message posts the right amount", async () => {
    const { tools, port } = setup();
    const p1 = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "Customer One", kind: "udhaar", amount: "5000" });
    await tools.confirm_udhaar.run(owner, { proposalId: p1.proposalId, answer: "no" });
    const p2 = await tools.propose_udhaar.run(owner, { messageId: "m2", customerName: "Customer One", kind: "udhaar", amount: "500" });
    await tools.confirm_udhaar.run(owner, { proposalId: p2.proposalId, answer: "yes" });
    expect((await port.listMovements(owner)).map((m) => m.amount)).toEqual(["500.00"]);
  });

  it("a non-number or zero amount is refused, never guessed", async () => {
    const { tools } = setup();
    await expect(tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "C", kind: "udhaar", amount: "paanch sau" } as any)).rejects.toThrow();
    await expect(tools.propose_udhaar.run(owner, { messageId: "m2", customerName: "C", kind: "udhaar", amount: "0" })).rejects.toThrow();
  });
});

describe("case 3: a part repayment", () => {
  it("is recorded as a repayment that lowers the balance, never as new udhaar", async () => {
    const { tools } = setup();
    const a = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "Customer One", kind: "udhaar", amount: "1000" });
    await tools.confirm_udhaar.run(owner, { proposalId: a.proposalId, answer: "yes" });
    const b = await tools.propose_udhaar.run(owner, { messageId: "m2", customerName: "Customer One", kind: "repayment", amount: "300" });
    expect(b.question).toMatch(/wapas/);
    await tools.confirm_udhaar.run(owner, { proposalId: b.proposalId, answer: "yes" });
    const bal = await tools.udhaar_balances.run(owner, {});
    expect(bal.balances).toEqual([expect.objectContaining({ name: "Customer One", balance: "700.00", entries: 2 })]);
  });
});

describe("case 4: the same message arrives twice", () => {
  it("only one entry is posted", async () => {
    const { tools, port } = setup();
    const p1 = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "Customer One", kind: "udhaar", amount: "500" });
    const p2 = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "Customer One", kind: "udhaar", amount: "500" });
    expect(p2.proposalId).toBe(p1.proposalId);
    await tools.confirm_udhaar.run(owner, { proposalId: p1.proposalId, answer: "yes" });
    const again = await tools.confirm_udhaar.run(owner, { proposalId: p1.proposalId, answer: "yes" });
    expect(again.status).toBe("already_posted");
    expect(await port.listMovements(owner)).toHaveLength(1);
  });
});

describe("case 1: the same name spelled two ways", () => {
  it("asks whether it is the existing customer, and never adds a second one without yes", async () => {
    const { tools, port } = setup();
    const a = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "Ahmed", kind: "udhaar", amount: "200" });
    await tools.confirm_udhaar.run(owner, { proposalId: a.proposalId, answer: "yes" });
    const b = await tools.propose_udhaar.run(owner, { messageId: "m2", customerName: "Ahmad", kind: "udhaar", amount: "100" });
    expect(b.question).toMatch(/Ahmed wale hi\?/);
    await tools.confirm_udhaar.run(owner, { proposalId: b.proposalId, answer: "yes" });
    expect(await port.listCustomers(owner)).toHaveLength(1);
    const bal = await tools.udhaar_balances.run(owner, {});
    expect(bal.balances[0]).toMatchObject({ name: "Ahmed", balance: "300.00" });
  });

  it("with answer new_customer, a separate customer is added", async () => {
    const { tools, port } = setup();
    const a = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "Ahmed", kind: "udhaar", amount: "200" });
    await tools.confirm_udhaar.run(owner, { proposalId: a.proposalId, answer: "yes" });
    const b = await tools.propose_udhaar.run(owner, { messageId: "m2", customerName: "Ahmad", kind: "udhaar", amount: "100" });
    await tools.confirm_udhaar.run(owner, { proposalId: b.proposalId, answer: "new_customer" });
    expect(await port.listCustomers(owner)).toHaveLength(2);
  });
});

describe("door (named after DSoR requirements; not a conformance claim)", () => {
  it("permission is denied by default: staff may see balances but cannot propose or confirm (founder's choice b, 13 Dec 2026)", async () => {
    const { tools } = setup();
    await expect(tools.propose_udhaar.run(staff, { messageId: "m1", customerName: "C", kind: "udhaar", amount: "1" })).rejects.toThrow(/not allowed/);
    const p = await tools.propose_udhaar.run(owner, { messageId: "m2", customerName: "C", kind: "udhaar", amount: "1" });
    await expect(tools.confirm_udhaar.run(staff, { proposalId: p.proposalId, answer: "yes" })).rejects.toThrow(/not allowed/);
    await expect(tools.udhaar_balances.run(staff, {})).resolves.toBeTruthy();
  });

  it("a refusal is recorded as a decision before the answer", async () => {
    const { tools, door } = setup();
    await expect(tools.propose_udhaar.run(staff, { messageId: "m1", customerName: "C", kind: "udhaar", amount: "1" })).rejects.toThrow();
    const log = await door.decisions(owner);
    expect(log.at(-1)).toMatchObject({ operation: "propose_udhaar", outcome: "refused" });
  });

  it("authority is re-checked: a user removed from the shop is refused", async () => {
    const port = createFakeUdhaarPort();
    const authority = createMemoryAuthority({ "shop-a": { "owner-a": "owner" } });
    const door = createDoor({ port, authority });
    const tools = udhaarTools(door);
    await tools.udhaar_balances.run(owner, {});
    authority.remove("shop-a", "owner-a");
    await expect(tools.udhaar_balances.run(owner, {})).rejects.toThrow(/not allowed/);
  });

  it("an intent is recorded before the posting, and the decision names it", async () => {
    const { tools, door } = setup();
    const p = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "C", kind: "udhaar", amount: "10" });
    await tools.confirm_udhaar.run(owner, { proposalId: p.proposalId, answer: "yes" });
    const ops = (await door.decisions(owner)).map((d) => `${d.operation}:${d.outcome}`);
    expect(ops).toEqual(["propose_udhaar:allowed", "confirm_udhaar:intent", "confirm_udhaar:posted"]);
  });

  it("an adapter failure with an unknown outcome is OUTCOME_UNKNOWN, never success or failure, and not retried", async () => {
    const port = createFakeUdhaarPort();
    let calls = 0;
    const flaky = { ...port, postMovement: async () => { calls++; throw new Error("timeout"); } };
    const authority = createMemoryAuthority({ "shop-a": { "owner-a": "owner" } });
    const door = createDoor({ port: flaky, authority });
    const tools = udhaarTools(door);
    const p = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "C", kind: "udhaar", amount: "10" });
    const r = await tools.confirm_udhaar.run(owner, { proposalId: p.proposalId, answer: "yes" });
    expect(r.status).toBe("OUTCOME_UNKNOWN");
    expect(calls).toBe(1);
    const again = await tools.confirm_udhaar.run(owner, { proposalId: p.proposalId, answer: "yes" });
    expect(again.status).toBe("OUTCOME_UNKNOWN");
    expect(calls).toBe(1);
  });

  it("cross-tenant: another shop's owner cannot confirm or see this shop's proposal", async () => {
    const { tools } = setup();
    const p = await tools.propose_udhaar.run(owner, { messageId: "m1", customerName: "C", kind: "udhaar", amount: "10" });
    await expect(tools.confirm_udhaar.run(otherOwner, { proposalId: p.proposalId, answer: "yes" })).rejects.toThrow(/not found/);
    expect((await tools.udhaar_balances.run(otherOwner, {})).balances).toEqual([]);
  });

  it("tool inputs never carry a company: a companyId in the input is rejected", async () => {
    const { tools } = setup();
    await expect(tools.udhaar_balances.run(owner, { companyId: "shop-b" } as any)).rejects.toThrow();
  });
});

describe("a restart loses nothing (founder's yes, 13 Dec 2026)", () => {
  it("a proposal made before a restart can be confirmed after it, once", async () => {
    const { createMemoryDoorStore } = await import("../src/dsor/store.ts");
    const port = createFakeUdhaarPort();
    const store = createMemoryDoorStore(); // stands in for the object's storage / Neon, which outlive the process
    const authority = createMemoryAuthority({ "shop-a": { "owner-a": "owner" } });
    const before = udhaarTools(createDoor({ port, authority, store }));
    const p = await before.propose_udhaar.run(owner, { messageId: "m1", customerName: "C", kind: "udhaar", amount: "10" });

    const after = udhaarTools(createDoor({ port, authority, store })); // a new door, as after an eviction
    expect(await after.confirm_udhaar.run(owner, { proposalId: p.proposalId, answer: "yes" })).toEqual({ status: "posted" });
    expect(await after.confirm_udhaar.run(owner, { proposalId: p.proposalId, answer: "yes" })).toEqual({ status: "already_posted" });
    expect(await port.listMovements(owner)).toHaveLength(1);
  });
});
