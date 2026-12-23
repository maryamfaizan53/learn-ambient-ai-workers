// The case file (SSoR) contract, run against every store. Core rules from the SSoR design:
// append-only; corrections supersede; origin assigned by the server from the source, never by the writer;
// two times on every record; decisions name the KSoR versions they relied on; DSoR evidence by ID only.
import { describe, expect, it } from "vitest";
import type { CaseFile } from "../../src/ssor/case-file.ts";

const a = { companyId: "shop-a", userId: "owner-a" };
const b = { companyId: "shop-b", userId: "owner-b" };
const M = "udhaar-close:2026-12";

export function runCaseFileContract(name: string, make: () => Promise<CaseFile>) {
  describe(`CaseFile contract: ${name}`, () => {
    it("opens a matter once per stable id", async () => {
      const cf = await make();
      expect(await cf.openMatter(a, M, "udhaar-close")).toBe(true);
      expect(await cf.openMatter(a, M, "udhaar-close")).toBe(false);
    });

    it("the server assigns the origin from the source; the writer cannot choose it", async () => {
      const cf = await make();
      await cf.openMatter(a, M, "udhaar-close");
      await cf.observed(a, M, { what: "movement posted", evidenceId: "dsor:shop-a:m1" }, "2026-12-14T10:00:00Z");
      await cf.confirmedByPerson(a, M, { what: "owner confirmed balances" }, "2026-12-31T18:00:00Z");
      await cf.reported(a, M, { what: "customer says he paid" }, "2026-12-20T10:00:00Z");
      await cf.inferred(a, M, { what: "likely late payer" }, "2026-12-21T10:00:00Z");
      expect((await cf.history(a, M)).map((r) => r.origin)).toEqual(["observed", "confirmed", "reported", "inferred"]);
      // There is no way to pass an origin: the body's own "origin" key is just data.
      const r = await cf.inferred(a, M, { what: "x", origin: "confirmed" } as any, "2026-12-21T11:00:00Z");
      expect((await cf.history(a, M)).find((x) => x.id === r)!.origin).toBe("inferred");
    });

    it("every record has two times: when it was true and when it was recorded", async () => {
      const cf = await make();
      await cf.openMatter(a, M, "udhaar-close");
      await cf.reported(a, M, { what: "paid last week" }, "2026-12-01T00:00:00Z");
      const [r] = await cf.history(a, M);
      expect(r.validAt).toBe("2026-12-01T00:00:00.000Z");
      expect(new Date(r.recordedAt).getTime()).toBeGreaterThan(new Date(r.validAt).getTime());
    });

    it("a correction supersedes; nothing is edited, and the history keeps both", async () => {
      const cf = await make();
      await cf.openMatter(a, M, "udhaar-close");
      const first = await cf.reported(a, M, { what: "Akram owes 500" }, "2026-12-10T00:00:00Z");
      await cf.correct(a, M, first, "reported", { what: "Akram owes 450" }, "2026-12-10T00:00:00Z");
      const current = await cf.current(a, M);
      expect(current.map((r) => r.body.what)).toEqual(["Akram owes 450"]);
      expect((await cf.history(a, M)).map((r) => r.body.what)).toEqual(["Akram owes 500", "Akram owes 450"]);
    });

    it("a decision names the KSoR versions it relied on and what it read", async () => {
      const cf = await make();
      await cf.openMatter(a, M, "udhaar-close");
      const id = await cf.decision(a, M, { action: "send monthly summary to owner", read: ["dsor:balances@2026-12-31"], ksor: [{ doc: "udhaar-rules", version: "draft-0" }] }, "2026-12-31T17:00:00Z");
      const d = (await cf.history(a, M)).find((r) => r.id === id)!;
      expect(d.type).toBe("decision");
      expect(d.body.ksor).toEqual([{ doc: "udhaar-rules", version: "draft-0" }]);
    });

    it("isolates shops: one shop never sees another's matters or records", async () => {
      const cf = await make();
      await cf.openMatter(a, M, "udhaar-close");
      await cf.observed(a, M, { what: "x", evidenceId: "e1" }, "2026-12-14T10:00:00Z");
      expect(await cf.history(b, M)).toEqual([]);
      await expect(cf.observed(b, M, { what: "y", evidenceId: "e2" }, "2026-12-14T10:00:00Z")).rejects.toThrow(/matter/i);
    });
  });
}
