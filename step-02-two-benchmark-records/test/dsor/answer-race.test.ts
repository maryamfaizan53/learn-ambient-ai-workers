// Code review, 17 Dec 2026: two answers to one entry at the same moment (two links, or WhatsApp and an AI app).
import { describe, expect, it } from "vitest";
import { A, world } from "../tenant/helpers.ts";

async function waiting() {
  const w = world();
  const p = await w.door.proposeUdhaar(A, { messageId: "m-race", customerName: "Customer New", kind: "udhaar", amount: "300" });
  return { w, id: (p as { proposalId: string }).proposalId };
}

describe("two answers at once", () => {
  it("yes and yes: one posting, one new customer", async () => {
    const { w, id } = await waiting();
    const r = await Promise.all([w.door.confirmUdhaar(A, { proposalId: id, answer: "yes" }), w.door.confirmUdhaar(A, { proposalId: id, answer: "yes" })]);
    expect(r.filter((x) => x.status === "posted")).toHaveLength(1);
    expect((await w.port.listCustomers(A)).filter((c) => c.name === "Customer New")).toHaveLength(1);
    expect(await w.port.listMovements(A)).toHaveLength(1);
  });
  it("yes and no: either posted or discarded, never both", async () => {
    const { w, id } = await waiting();
    const [yes, no] = await Promise.all([w.door.confirmUdhaar(A, { proposalId: id, answer: "yes" }), w.door.confirmUdhaar(A, { proposalId: id, answer: "no" })]);
    const moved = (await w.port.listMovements(A)).length;
    if (yes.status === "posted") { expect(moved).toBe(1); expect(no.status).not.toBe("discarded"); }
    else { expect(moved).toBe(0); expect(no.status).toBe("discarded"); }
  });
});
