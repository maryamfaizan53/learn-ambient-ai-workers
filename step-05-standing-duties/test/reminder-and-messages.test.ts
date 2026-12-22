// The morning reminder (founder's choice 3-d) and the owner-message sink both processes use until the
// WhatsApp door exists (step 20).
import { describe, expect, it } from "vitest";
import { reminderId, runMorningReminder } from "../src/process/morning-reminder.ts";
import { createNeonOwnerMessages } from "../src/process/owner-messages.ts";
import { pgliteTenantDb } from "./contract/pglite-db.ts";

describe("morning reminder", () => {
  it("has a stable id per shop and Karachi day", () => {
    expect(reminderId("shop-a", new Date("2026-12-14T03:00:00Z"))).toBe("company-shop-a-reminder-2026-12-14");
    expect(reminderId("shop-a", new Date("2026-12-13T20:00:00Z"))).toBe("company-shop-a-reminder-2026-12-14"); // 1 AM Karachi
  });
  it("sends one reminder however often the step reruns", async () => {
    const sent: string[] = [];
    const step = { saved: new Map<string, unknown>(), async do<T>(n: string, f: () => Promise<T>) { if (!this.saved.has(n)) this.saved.set(n, await f()); return this.saved.get(n) as T; } };
    const deps = { notify: async (_c: unknown, key: string) => { if (!sent.includes(key)) sent.push(key); } };
    await runMorningReminder(step, deps, { companyId: "shop-a", day: "2026-12-14" });
    await runMorningReminder(step, deps, { companyId: "shop-a", day: "2026-12-14" });
    expect(sent).toEqual(["company-shop-a-reminder-2026-12-14"]);
  });
});

describe("owner messages (Neon on PGlite)", () => {
  it("keeps one message per key and per shop", async () => {
    const db = await pgliteTenantDb();
    const box = createNeonOwnerMessages(db);
    const a = { companyId: "shop-a", userId: "system" };
    await box.notify(a, "k1", "hello");
    await box.notify(a, "k1", "hello again");
    expect((await box.unsent(a)).map((m) => m.text)).toEqual(["hello"]);
    expect(await box.unsent({ companyId: "shop-b", userId: "system" })).toEqual([]);
  });
});
