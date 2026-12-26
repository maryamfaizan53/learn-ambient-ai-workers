// The demo database for the two screenshots: one account, one waiting bill, the figures as of the demo moment, and a
// refusal to touch a database that already holds anyone.
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { createAuth } from "../../src/auth/better-auth.ts";
import { itemView, workList } from "../../src/inbox/inbox.ts";
import { inboxClock, inboxRoleOf } from "../../src/inbox/wire.ts";
import { handleInbox } from "../../src/inbox/web.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { createNeonRecords } from "../../src/records/index.ts";
import { arrived } from "../../sources/src/catalog.ts";
import type { SourceItem, SourcesClient } from "../../src/sources/client.ts";
import { seedInboxDemo } from "../../scripts/seed-inbox-demo.ts";
import { pglitePool } from "../auth/pglite-pool.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

const config = readFileSync(new URL("../../wrangler.demo.jsonc", import.meta.url), "utf8");
const NOW = /"INBOX_DEMO_NOW": "([^"]+)"/.exec(config)![1];
const KIND = { mail_search: "message", bank_transactions: "bank_row", calendar_list: "calendar_change", documents_read: "document_change" } as const;

it("the seeded account signs in, and sees the bill with its figures at the demo's moment", async () => {
  const db = await pgliteTenantDb(), pool = pglitePool(db.raw) as never;
  const who = { email: "nadia.demo@example.test", password: randomBytes(12).toString("hex") };
  const r = await seedInboxDemo(db, pool, who);
  expect(r.tasks).toEqual(["metro-flour-terms"]);

  const auth = createAuth({ DATABASE_URL: "unused", BETTER_AUTH_SECRET: randomBytes(32).toString("hex"), BETTER_AUTH_URL: "http://localhost" }, pool);
  expect((await auth.api.signInEmail({ body: who })).user.id).toBe(r.userId);
  await expect(auth.api.signUpEmail({ body: { email: "else@example.test", password: who.password, name: "x" } })).rejects.toThrow(); // no allowlist: nobody else

  expect(await inboxRoleOf(db)("sunrise-bakery", r.userId)).toBe("owner");
  const sources: SourcesClient = { call: async (tool, a) => arrived("sunrise-bakery", KIND[tool], a.as_of) as unknown as SourceItem[], close: async () => {} };
  const deps = { records: createNeonRecords(db), duties: createNeonDutyStore(db), sources, now: inboxClock(NOW), itemLink: () => "" };
  const me = { companyId: "sunrise-bakery", userId: r.userId, role: "owner" as const };
  expect((await workList(deps, me))[0]).toMatchObject({ id: "metro-flour-terms", state: "waiting", revision: 2 });
  const v = (await itemView(deps, me, "metro-flour-terms"))!;
  expect(v.figures!.bills[0]).toMatchObject({ invoice: "MF-2291", amount: "PKR 84,000" });
  expect(v.sources!.length).toBeGreaterThan(0);
  // What `npm run demo:check` looks for on the deployed Worker's two pages.
  const page = async (path: string) => (await handleInbox(new Request(`https://demo.example.test${path}`), deps, async () => me)).text();
  expect(await page("/inbox")).toContain("Metro Flour");
  const item = await page("/inbox/metro-flour-terms");
  expect(item).toContain("MF-2291");
  expect(item).toContain("84,000");

  await expect(seedInboxDemo(db, pool, who)).rejects.toThrow("already has a company or a person");
}, 60_000);

it("the clock is the real one unless the demo sets a full time", () => {
  expect(Math.abs(Date.parse(inboxClock()()) - Date.now())).toBeLessThan(5_000);
  expect(inboxClock(NOW)()).toBe(NOW);
  for (const bad of ["2027-03-03", "2027-03-03T08:35:00", "soon"]) expect(() => inboxClock(bad)).toThrow("INBOX_DEMO_NOW");
  expect(readFileSync(new URL("../../wrangler.jsonc", import.meta.url), "utf8")).not.toContain("INBOX_DEMO_NOW");
});
