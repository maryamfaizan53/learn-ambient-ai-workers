// Step 20 cross-tenant suite: a member of company A can never list, read or approve anything of company B,
// through any route. Written before the API (red first), then made to pass by the tenant module.
import { describe, expect, it } from "vitest";
import { apiV1 } from "../../src/api/v1.ts";
import { udhaarTools } from "../../src/tools/udhaar.ts";
import { A, B, req, world } from "./helpers.ts";

async function seedB(w: ReturnType<typeof world>) {
  const t = udhaarTools(w.door);
  const p = await t.propose_udhaar.run(B, { messageId: "b1", customerName: "Customer Bee", kind: "udhaar", amount: "900" });
  await t.confirm_udhaar.run(B, { proposalId: p.proposalId, answer: "yes" });
  return p.proposalId;
}

describe("cross-tenant: the company comes from the session only", () => {
  it("A's balances never include B's records", async () => {
    const w = world(); await seedB(w);
    const r = await apiV1(w, req("/api/v1/balances", "tok-a"));
    expect(r.status).toBe(200);
    expect(((await r.json()) as { balances: unknown[] }).balances).toEqual([]);
  });
  it("a company id in the URL, a header or the body is ignored or refused", async () => {
    const w = world(); await seedB(w);
    const viaQuery = await apiV1(w, req("/api/v1/balances?companyId=shop-b", "tok-a"));
    expect(((await viaQuery.json()) as { balances: unknown[] }).balances).toEqual([]);
    const viaHeader = await apiV1(w, req("/api/v1/balances", "tok-a", { headers: { "x-company-id": "shop-b" } }));
    expect(((await viaHeader.json()) as { balances: unknown[] }).balances).toEqual([]);
    const viaBody = await apiV1(w, req("/api/v1/udhaar/propose", "tok-a", { method: "POST", json: { messageId: "x1", customerName: "Customer Bee", kind: "udhaar", amount: "5", companyId: "shop-b" } }));
    expect(viaBody.status).toBe(400); // strict schema: a company field is not an input
    expect(await w.port.listMovements(B)).toHaveLength(1);
  });
  it("A cannot confirm B's waiting entry by its id", async () => {
    const w = world();
    const p = await udhaarTools(w.door).propose_udhaar.run(B, { messageId: "b2", customerName: "Customer Bee", kind: "udhaar", amount: "100" });
    const r = await apiV1(w, req("/api/v1/udhaar/confirm", "tok-a", { method: "POST", json: { proposalId: p.proposalId, answer: "yes" } }));
    expect(r.status).toBe(403);
    expect(await w.port.listMovements(B)).toEqual([]);
  });
  it("a session pointed at a company the person is not a member of is refused", async () => {
    const w = world(); await seedB(w);
    const r = await apiV1(w, req("/api/v1/balances", "tok-a-claims-b"));
    expect(r.status).toBe(403);
  });
  it("staff (founder's choice b) can read their own shop's balances only, and cannot see waiting entries or confirm", async () => {
    const w = world(); await seedB(w);
    const p = await udhaarTools(w.door).propose_udhaar.run(A, { messageId: "a1", customerName: "Customer Aye", kind: "udhaar", amount: "100" });
    const own = await apiV1(w, req("/api/v1/balances?companyId=shop-b", "tok-a-staff"));
    expect(own.status).toBe(200);
    expect(((await own.json()) as { balances: unknown[] }).balances).toEqual([]); // shop A has no posted entries; B's never show
    expect((await apiV1(w, req("/api/v1/pending", "tok-a-staff"))).status).toBe(403);
    expect((await apiV1(w, req("/api/v1/udhaar/confirm", "tok-a-staff", { method: "POST", json: { proposalId: p.proposalId, answer: "yes" } }))).status).toBe(403);
    expect(await w.port.listMovements(A)).toEqual([]);
  });
  it("a removed member is refused on the very next request, with the same session", async () => {
    const w = world();
    expect((await apiV1(w, req("/api/v1/balances", "tok-a"))).status).toBe(200);
    w.authority.remove("shop-a", "owner-a");
    expect((await apiV1(w, req("/api/v1/balances", "tok-a"))).status).toBe(403);
  });
  it("no session, no access", async () => {
    const w = world();
    expect((await apiV1(w, req("/api/v1/balances", null))).status).toBe(401);
    expect((await apiV1(w, req("/api/v1/balances", "forged"))).status).toBe(401);
  });
  it("the worker, asked by A for B's records, has no way to name B: no tool takes a company", async () => {
    const w = world(); await seedB(w);
    const t = udhaarTools(w.door);
    for (const tool of Object.values(t)) {
      const shape = Object.keys((tool.input as any).shape);
      expect(shape.some((k) => /company|tenant|org/i.test(k))).toBe(false);
    }
    expect(() => t.udhaar_balances.input.parse({ companyId: "shop-b" })).toThrow();
    expect((await t.udhaar_balances.run(A, {})).balances).toEqual([]);
  });
});
