// Step 47: the nightly sandbox reset, only for a made-up "sandbox-" company.
import { describe, it, expect } from "vitest";
import { resetSandbox } from "../../src/ops/sandbox.ts";
import { createDoor } from "../../src/dsor/door.ts";
import { createNativeNeonUdhaarPort } from "../../src/dsor/native-neon.ts";
import { createNeonDoorStore } from "../../src/dsor/store-neon.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

async function setup(slug: string) {
  const db = await pgliteTenantDb();
  await db.raw.query(`INSERT INTO organization (id, name, slug, "createdAt") VALUES ('org-x', 'Made-up', $1, now())`, [slug]);
  const owner = { companyId: "org-x", userId: "demo-owner" };
  const door = createDoor({ port: createNativeNeonUdhaarPort(db), store: createNeonDoorStore(db), authority: createMemoryAuthority({ "org-x": { "demo-owner": "owner" } }) });
  const q = (t: string, p?: unknown[]) => db.raw.query(t, p as any[]) as Promise<{ rows: any[] }>;
  return { db, owner, door, q };
}

describe("sandbox reset (step 47)", () => {
  it("resets to the same made-up books every night, with one entry waiting to try", async () => {
    const { owner, door, q } = await setup("sandbox-demo");
    expect(await resetSandbox(q, door, owner, "2026-12-20")).toEqual({ removed: 0, posted: 4 });
    const view = async () => (await door.balances(owner)).balances.map((b) => [b.name, b.balance, b.entries]);
    const first = await view();
    const second = await resetSandbox(q, door, owner, "2026-12-21");
    expect(second.removed).toBeGreaterThan(0);
    expect(await view()).toEqual(first);
    expect(await door.pending(owner)).toHaveLength(1);
  });
  it("refuses to reset a company that is not a sandbox", async () => {
    const { owner, door, q } = await setup("real-shop");
    await expect(resetSandbox(q, door, owner, "2026-12-20")).rejects.toThrow(/not a sandbox/);
  });
});
