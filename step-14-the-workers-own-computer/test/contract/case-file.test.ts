import { describe, expect, it } from "vitest";
import { createMemoryCaseFile } from "../../src/ssor/case-file.ts";
import { createNeonCaseFile } from "../../src/ssor/case-file-neon.ts";
import { runCaseFileContract } from "./case-file.contract.ts";
import { pgliteTenantDb } from "./pglite-db.ts";

runCaseFileContract("memory", async () => createMemoryCaseFile());
runCaseFileContract("neon (on PGlite)", async () => createNeonCaseFile(await pgliteTenantDb()));

describe("append-only is enforced by the database, not just the code", () => {
  it("the app role cannot UPDATE or DELETE a case record", async () => {
    const db = await pgliteTenantDb();
    const cf = createNeonCaseFile(db);
    const ctx = { companyId: "shop-a", userId: "owner-a" };
    await cf.openMatter(ctx, "m", "udhaar-close");
    await cf.reported(ctx, "m", { what: "x" }, "2026-12-01T00:00:00Z");
    await expect(db.withTenant("shop-a", (q) => q("UPDATE case_records SET body = '{}'::jsonb"))).rejects.toThrow(/permission denied/i);
    await expect(db.withTenant("shop-a", (q) => q("DELETE FROM case_records"))).rejects.toThrow(/permission denied/i);
  });
});
