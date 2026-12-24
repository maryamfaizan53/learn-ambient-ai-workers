// Step 37: getting paid. The founder's choices: one plan at Rs 500 a month; 7 days' grace, then read-only.
import { describe, expect, it } from "vitest";
import { addMonths, createNeonBilling, paidCheck } from "../../src/billing/billing.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { createDoor, Refused } from "../../src/dsor/door.ts";
import { createFakeUdhaarPort } from "../../src/dsor/fake.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";

const A = { companyId: "shop-a", userId: "owner-a" };
const B = { companyId: "shop-b", userId: "owner-b" };

describe("paid check", () => {
  it("pilot (no account) and paid shops may start work; 7 days' grace after; then read-only", () => {
    expect(paidCheck(null, "2026-12-16")).toEqual({ ok: true, state: "pilot" });
    const acc = { plan: "monthly-500", paidUntil: "2027-01-15" };
    expect(paidCheck(acc, "2027-01-15").state).toBe("paid");
    expect(paidCheck(acc, "2027-01-22")).toEqual({ ok: true, state: "grace", graceEnds: "2027-01-22" });
    expect(paidCheck(acc, "2027-01-23")).toEqual({ ok: false, state: "unpaid", since: "2027-01-23" });
  });
  it("adds months without running past a short month", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
  });
});

describe("billing in Neon (PGlite)", () => {
  it("a repeated payment webhook extends the plan once", async () => {
    const billing = createNeonBilling(await pgliteTenantDb());
    const pay = { provider: "jazzcash" as const, providerRef: "T123", amountPkr: "500.00", months: 1, today: "2026-12-16" };
    expect(await billing.recordPayment(A, pay)).toEqual({ status: "recorded", paidUntil: "2027-01-15" });
    expect(await billing.recordPayment(A, pay)).toEqual({ status: "duplicate" });
    expect(await billing.account(A)).toEqual({ plan: "monthly-500", paidUntil: "2027-01-15", monitoring: false });
  });
  it("refuses an amount that doesn't match the plan", async () => {
    const billing = createNeonBilling(await pgliteTenantDb());
    await expect(billing.recordPayment(A, { provider: "easypaisa", providerRef: "E1", amountPkr: "450.00", months: 1, today: "2026-12-16" })).rejects.toThrow();
  });
  it("one shop's payment never shows on another shop's account", async () => {
    const billing = createNeonBilling(await pgliteTenantDb());
    await billing.recordPayment(A, { provider: "jazzcash", providerRef: "T1", amountPkr: "500.00", months: 1, today: "2026-12-16" });
    expect(await billing.account(B)).toBeNull();
  });
  it("an upheld dispute gives a credit and marks the result rejected; a rejected one gives nothing", async () => {
    const db = await pgliteTenantDb();
    const billing = createNeonBilling(db);
    await db.withTenant("shop-a", (q) => q(`INSERT INTO usage_events (company_id, job_id, correlation_id, kind) VALUES ('shop-a', 'j1', 'c1', 'entry'), ('shop-a', 'j2', 'c2', 'entry')`));
    expect(await billing.openDispute(A, "j1", "wrong amount posted")).toBe("opened");
    expect(await billing.openDispute(A, "j1", "again")).toBe("already_open");
    expect(await billing.decideDispute(A, "j1", true)).toBe("upheld");
    expect(await billing.decideDispute(A, "j1", true)).toBe("not_open");
    await billing.openDispute(A, "j2", "not mine");
    expect(await billing.decideDispute(A, "j2", false)).toBe("rejected");
    expect(await billing.credits(A)).toBe("16.66");
    const outcome = await db.withTenant("shop-a", async (q) => (await q(`SELECT job_id, outcome FROM usage_events ORDER BY job_id`)).rows);
    expect(outcome).toEqual([{ job_id: "j1", outcome: "discarded" }, { job_id: "j2", outcome: null }]);
    expect(await billing.credits(B)).toBe("0.00");
  });
});

describe("the door with the paid gate", () => {
  function setup(today: string, paidUntil: string | null) {
    const door = createDoor({
      port: createFakeUdhaarPort(), authority: createMemoryAuthority({ "shop-a": { "owner-a": "owner" } }),
      now: () => new Date(`${today}T10:00:00Z`),
      paid: async (_ctx, day) => { const c = paidCheck(paidUntil ? { plan: "monthly-500", paidUntil } : null, day); if (!c.ok) throw new Error("not paid"); },
    });
    return door;
  }
  it("an unpaid shop can't add an entry, but can still read and answer what was already waiting", async () => {
    const paidDoor = setup("2027-01-10", "2027-01-15");
    const p = await paidDoor.proposeUdhaar(A, { messageId: "m1", customerName: "Customer One", kind: "udhaar", amount: "100" });
    const late = setup("2027-02-01", "2027-01-15");
    await expect(late.proposeUdhaar(A, { messageId: "m2", customerName: "Customer One", kind: "udhaar", amount: "100" })).rejects.toBeInstanceOf(Refused);
    await expect(late.balances(A)).resolves.toBeDefined();
    expect(p.proposalId).toBeTruthy();
  });
  it("a pilot shop (no account) works as before", async () => {
    await expect(setup("2027-02-01", null).proposeUdhaar(A, { messageId: "m1", customerName: "Customer One", kind: "udhaar", amount: "100" })).resolves.toBeDefined();
  });
});

describe("the founder's manual payment route", async () => {
  const { paymentRoute } = await import("../../src/billing/admin.ts");
  const TOKEN = "t".repeat(40);
  const call = (body: unknown, token = TOKEN, seen: unknown[] = []) => paymentRoute(TOKEN, async (p) => { seen.push(p); return { status: "recorded" }; },
    new Request("https://x/admin/payment", { method: "POST", headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(body) }));
  it("needs the token, a transaction id that isn't a phone number, and a whole number of months", async () => {
    const ok = { companyId: "shop-a", provider: "jazzcash", providerRef: "TXN-88", amountPkr: "500.00", months: 1 };
    expect((await call(ok, "wrong")).status).toBe(401);
    expect((await call({ ...ok, providerRef: "03001234567" })).status).toBe(400);
    expect((await call({ ...ok, months: 0 })).status).toBe(400);
    expect((await call(ok)).status).toBe(200);
  });
});
