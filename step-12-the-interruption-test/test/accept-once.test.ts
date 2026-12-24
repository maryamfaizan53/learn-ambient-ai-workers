// The consumer accepts each event once, however often the queue delivers it.
import { describe, expect, it } from "vitest";
import { createMemoryAcceptOnce } from "../src/events/accept-once.ts";
import { createNeonAcceptOnce } from "../src/events/accept-once-neon.ts";
import { pgliteTenantDb } from "./contract/pglite-db.ts";

const a = { companyId: "shop-a", userId: "system" };
const b = { companyId: "shop-b", userId: "system" };

for (const [name, make] of [
  ["memory", async () => createMemoryAcceptOnce()],
  ["neon (on PGlite)", async () => createNeonAcceptOnce(await pgliteTenantDb())],
] as const) {
  describe(`accept once: ${name}`, () => {
    it("runs the handler once for an event delivered three times", async () => {
      const once = await make();
      let runs = 0;
      for (let i = 0; i < 3; i++) await once.handle(a, "summary-sender", "ev-1", async () => { runs++; });
      expect(runs).toBe(1);
    });
    it("a handler that throws is not marked done, so the next delivery runs it again", async () => {
      const once = await make();
      let runs = 0;
      await expect(once.handle(a, "c", "ev-2", async () => { runs++; throw new Error("boom"); })).rejects.toThrow();
      await once.handle(a, "c", "ev-2", async () => { runs++; });
      expect(runs).toBe(2);
    });
    it("the same event id in another shop or for another consumer is separate", async () => {
      const once = await make();
      let runs = 0;
      await once.handle(a, "c", "ev-3", async () => { runs++; });
      await once.handle(b, "c", "ev-3", async () => { runs++; });
      await once.handle(a, "other", "ev-3", async () => { runs++; });
      expect(runs).toBe(3);
    });
  });
}
