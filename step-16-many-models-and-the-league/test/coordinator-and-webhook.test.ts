// The coordinator (one per worker: budget, a lock per company and period, a stop switch) and the
// signed web-event endpoint (a simulated wallet "payment received" webhook).
import { describe, expect, it } from "vitest";
import { Coordinator, memoryKv } from "../src/coordinator/coordinator.ts";
import { sign, verifyWebhook } from "../src/webhook/verify.ts";

describe("coordinator", () => {
  it("refuses work once the day's budget is spent", async () => {
    const c = new Coordinator(memoryKv(), { dailyCap: 0.001 });
    expect(await c.spend("2026-12-14", 0.0006)).toBe(true);
    expect(await c.spend("2026-12-14", 0.0006)).toBe(false);
    expect(await c.spend("2026-12-15", 0.0006)).toBe(true); // a new day
  });
  it("one lock per company and period: a second holder is refused until release", async () => {
    const c = new Coordinator(memoryKv(), { dailyCap: 1 });
    expect(await c.lock("shop-a:2026-12", "close-1")).toBe(true);
    expect(await c.lock("shop-a:2026-12", "close-2")).toBe(false);
    expect(await c.lock("shop-b:2026-12", "close-3")).toBe(true);
    await c.release("shop-a:2026-12", "close-2"); // not the holder: no effect
    expect(await c.lock("shop-a:2026-12", "close-2")).toBe(false);
    await c.release("shop-a:2026-12", "close-1");
    expect(await c.lock("shop-a:2026-12", "close-2")).toBe(true);
  });
  it("the stop switch halts new work, and survives a restart", async () => {
    const kv = memoryKv();
    const c = new Coordinator(kv, { dailyCap: 1 });
    await c.stop("founder pressed stop");
    const again = new Coordinator(kv, { dailyCap: 1 }); // same storage, new instance
    expect(await again.mayStart()).toEqual({ ok: false, reason: "founder pressed stop" });
    expect(await again.spend("2026-12-14", 0.0001)).toBe(false);
    await again.resume();
    expect(await again.mayStart()).toEqual({ ok: true });
  });
});

describe("signed web events", () => {
  const secret = "test-secret-not-real";
  const body = JSON.stringify({ eventId: "pay-1", companyId: "shop-a", amount: "300.00", currency: "PKR" });
  const now = 1_765_700_000_000;

  it("accepts a correctly signed, fresh event", async () => {
    const ts = String(Math.floor(now / 1000));
    const sig = await sign(secret, ts, body);
    expect(await verifyWebhook(secret, { timestamp: ts, signature: sig }, body, now)).toEqual({ ok: true });
  });
  it("refuses a bad signature, a changed body, and an old timestamp (replay)", async () => {
    const ts = String(Math.floor(now / 1000));
    const sig = await sign(secret, ts, body);
    expect((await verifyWebhook(secret, { timestamp: ts, signature: "00" + sig.slice(2) }, body, now)).ok).toBe(false);
    expect((await verifyWebhook(secret, { timestamp: ts, signature: sig }, body.replace("300", "3000"), now)).ok).toBe(false);
    const old = String(Math.floor(now / 1000) - 600);
    expect((await verifyWebhook(secret, { timestamp: old, signature: await sign(secret, old, body) }, body, now)).ok).toBe(false);
  });
  it("refuses a request with no signature at all", async () => {
    expect((await verifyWebhook(secret, { timestamp: null, signature: null }, body, now)).ok).toBe(false);
  });
});
