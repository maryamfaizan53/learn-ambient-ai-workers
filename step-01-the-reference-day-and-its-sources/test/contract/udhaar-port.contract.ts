// The contract every UdhaarPort adapter must pass (fake now, native-neon next, any later one too).
// Written once; each adapter file calls runUdhaarPortContract with its own factory.
import { describe, expect, it } from "vitest";
import type { TenantContext, UdhaarPort } from "../../src/dsor/types.ts";

const shopA: TenantContext = { companyId: "shop-a", userId: "owner-a" };
const shopB: TenantContext = { companyId: "shop-b", userId: "owner-b" };

export function runUdhaarPortContract(name: string, make: () => Promise<UdhaarPort>) {
  describe(`UdhaarPort contract: ${name}`, () => {
    it("adds a customer and lists it for the same shop only", async () => {
      const port = await make();
      const c = await port.addCustomer(shopA, "Grocer customer 1");
      expect((await port.listCustomers(shopA)).map((x) => x.id)).toContain(c.id);
      expect(await port.listCustomers(shopB)).toEqual([]);
    });

    it("posts a movement once per idempotency key", async () => {
      const port = await make();
      const c = await port.addCustomer(shopA, "Customer X");
      const m = { key: "msg-1", customerId: c.id, kind: "udhaar" as const, amount: "500.00", currency: "PKR" as const, at: "2026-12-14T10:00:00Z" };
      expect((await port.postMovement(shopA, m)).status).toBe("posted");
      expect((await port.postMovement(shopA, m)).status).toBe("duplicate");
      expect(await port.listMovements(shopA)).toHaveLength(1);
    });

    it("lists only a time range when asked (from inclusive, to exclusive)", async () => {
      const port = await make();
      const c = await port.addCustomer(shopA, "Customer R");
      for (const [key, at] of [["r1", "2026-12-12T00:00:00Z"], ["r2", "2026-12-13T00:00:00Z"], ["r3", "2026-12-14T00:00:00Z"], ["r4", "2026-12-15T00:00:00Z"]]) // whole days: QuickBooks keeps dates only
        await port.postMovement(shopA, { key, customerId: c.id, kind: "udhaar", amount: "10.00", currency: "PKR", at });
      const day = await port.listMovements(shopA, { from: "2026-12-13T00:00:00.000Z", to: "2026-12-15T00:00:00.000Z" });
      expect(day.map((m) => m.key)).toEqual(["r2", "r3"]);
      expect(await port.listMovements(shopA)).toHaveLength(4);
    });

    it("keeps money as exact decimal strings", async () => {
      const port = await make();
      const c = await port.addCustomer(shopA, "Customer Y");
      await port.postMovement(shopA, { key: "k1", customerId: c.id, kind: "udhaar", amount: "0.10", currency: "PKR", at: "2026-12-14T10:00:00Z" });
      await port.postMovement(shopA, { key: "k2", customerId: c.id, kind: "udhaar", amount: "0.20", currency: "PKR", at: "2026-12-14T10:01:00Z" });
      const amounts = (await port.listMovements(shopA)).map((m) => m.amount);
      expect(amounts).toEqual(["0.10", "0.20"]);
    });

    it("never shows one shop's movements or customers to another (cross-tenant)", async () => {
      const port = await make();
      const c = await port.addCustomer(shopA, "Customer Z");
      await port.postMovement(shopA, { key: "k1", customerId: c.id, kind: "udhaar", amount: "100.00", currency: "PKR", at: "2026-12-14T10:00:00Z" });
      expect(await port.listMovements(shopB)).toEqual([]);
      await expect(
        port.postMovement(shopB, { key: "k9", customerId: c.id, kind: "udhaar", amount: "1.00", currency: "PKR", at: "2026-12-14T10:00:00Z" }),
      ).rejects.toThrow(/customer/i);
    });

    it("the same idempotency key in two shops is two different postings", async () => {
      const port = await make();
      const a = await port.addCustomer(shopA, "A1");
      const b = await port.addCustomer(shopB, "B1");
      expect((await port.postMovement(shopA, { key: "same", customerId: a.id, kind: "udhaar", amount: "1.00", currency: "PKR", at: "2026-12-14T10:00:00Z" })).status).toBe("posted");
      expect((await port.postMovement(shopB, { key: "same", customerId: b.id, kind: "udhaar", amount: "1.00", currency: "PKR", at: "2026-12-14T10:00:00Z" })).status).toBe("posted");
    });
    it("outbox: a posting writes exactly one event in the same transaction; a duplicate writes none", async () => {
      const port = await make();
      const c = await port.addCustomer(shopA, "Customer O");
      const m = { key: "ob-1", customerId: c.id, kind: "udhaar" as const, amount: "75.00", currency: "PKR" as const, at: "2026-12-14T10:00:00Z" };
      await port.postMovement(shopA, m);
      await port.postMovement(shopA, m);
      const events = await port.unsentEvents(shopA);
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({ type: "udhaar.movement_posted", payload: { key: "ob-1", amount: "75.00" } });
      expect(await port.unsentEvents(shopB)).toEqual([]);
      await port.markSent(shopA, [events[0].eventId]);
      expect(await port.unsentEvents(shopA)).toEqual([]);
    });
  });
}
