import { describe, expect, it } from "vitest";
import { createNativeNeonUdhaarPort } from "../../src/dsor/native-neon.ts";
import { pgliteTenantDb } from "./pglite-db.ts";
import { runUdhaarPortContract } from "./udhaar-port.contract.ts";

// The native adapter's SQL, run on PGlite (real Postgres in WASM) with forced RLS as a non-superuser.
runUdhaarPortContract("native-neon (on PGlite)", async () => createNativeNeonUdhaarPort(await pgliteTenantDb()));

describe("row-level security holds even if the app forgets a WHERE", () => {
  it("a raw SELECT under shop B's setting returns none of shop A's rows", async () => {
    const db = await pgliteTenantDb();
    const port = createNativeNeonUdhaarPort(db);
    await port.addCustomer({ companyId: "shop-a", userId: "u" }, "Only A");
    const rows = await db.withTenant("shop-b", async (q) => (await q("SELECT * FROM customers")).rows);
    expect(rows).toEqual([]);
  });

  it("an insert claiming another company is refused by the database", async () => {
    const db = await pgliteTenantDb();
    await expect(
      db.withTenant("shop-b", (q) => q("INSERT INTO customers (company_id, name) VALUES ('shop-a', 'sneaky')")),
    ).rejects.toThrow(/row-level security/i);
  });

  it("with no company set, nothing is visible", async () => {
    const db = await pgliteTenantDb();
    await createNativeNeonUdhaarPort(db).addCustomer({ companyId: "shop-a", userId: "u" }, "A");
    const rows = await db.raw.transaction(async (tx) => {
      await tx.query("SET LOCAL ROLE ledger_app");
      return (await tx.query("SELECT * FROM customers")).rows;
    });
    expect(rows).toEqual([]);
  });
});
