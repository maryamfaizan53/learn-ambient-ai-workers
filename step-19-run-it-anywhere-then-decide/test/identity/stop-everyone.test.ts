// The pilot's stop (PILOT.md): one shop and every shop, timed, on two shops with work under way.
import { expect, it } from "vitest";
import { principalOf, setWorkerStatus, switchEveryoneOff } from "../../src/identity/principals.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { CS, policyWorld, SB } from "../policy/world.ts";
import { sql } from "../switch-world.ts";

it("every shop is off at once: a send that was already approved isn't made, and only the shop named comes back", async () => {
  const w = await policyWorld(), q = sql(w.db) as never;
  const [send] = await w.approvedOnly();
  const status = async () => [(await principalOf(w.db, SB))?.status, (await principalOf(w.db, CS))?.status];
  expect(await status()).toEqual(["on", "on"]);

  const t0 = performance.now();
  expect(await switchEveryoneOff(q)).toEqual({ shops: [CS, SB], changed: 2 });
  const refused = await w.authorize(w.d, w.request(send));
  const took = performance.now() - t0;
  expect(refused).toMatchObject({ ok: false, reason: expect.stringContaining("switched off") });
  expect(await status()).toEqual(["off", "off"]);
  expect(await w.receipts()).toEqual([]);
  expect(took).toBeLessThan(5 * 60_000); // PILOT.md: under five minutes
  console.log(`stop for every shop, until a send is refused: ${took.toFixed(0)} ms`);

  expect(await switchEveryoneOff(q)).toEqual({ shops: [CS, SB], changed: 0 });
  expect(await setWorkerStatus(q, SB, "on")).toBe(true);
  expect(await status()).toEqual(["on", "off"]);
});

it("a database user who can't see the shops is told that nothing was stopped", async () => {
  const db = await pgliteTenantDb();
  await db.raw.exec("CREATE ROLE plain_user; GRANT USAGE ON SCHEMA public TO plain_user; GRANT SELECT, UPDATE ON worker_principals TO plain_user; SET ROLE plain_user");
  await expect(switchEveryoneOff(sql(db) as never)).rejects.toThrow(/nothing was switched off/);
  await db.raw.exec("RESET ROLE");
  expect((await principalOf(db, SB))?.status).toBe("on");
});
