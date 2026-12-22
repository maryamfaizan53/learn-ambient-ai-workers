// Step 33: data retention, the founder's periods (16 Dec 2026): queued messages 30 days after sending,
// audit log 1 year, feedback 1 year, AI conversations 90 days idle; the books kept while the shop is a customer.
import { describe, expect, it } from "vitest";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { runRetention, conversationExpired, CONVERSATION_IDLE_DAYS } from "../../src/retention/retention.ts";

const NOW = new Date("2027-06-01T00:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();

async function seed(db: Awaited<ReturnType<typeof pgliteTenantDb>>, shop: string) {
  const r = db.raw;
  await r.query(`INSERT INTO owner_messages (company_id, key, text, created_at, sent_at) VALUES
    ($1, 'old-sent', 'x', $2, $2), ($1, 'new-sent', 'x', $3, $3), ($1, 'old-unsent', 'x', $2, NULL)`, [shop, daysAgo(40), daysAgo(10)]);
  await r.query(`INSERT INTO audit_log (company_id, actor, action, at) VALUES ($1, 'a', 'sign_in', $2), ($1, 'a', 'sign_in', $3)`, [shop, daysAgo(400), daysAgo(100)]);
  await r.query(`INSERT INTO feedback_items (company_id, kind, description, source, created_at) VALUES ($1, 'praise', 'acha hai', 'owner', $2), ($1, 'bug', 'ruk gaya', 'owner', $3)`, [shop, daysAgo(400), daysAgo(5)]);
  const c = (await r.query(`INSERT INTO customers (company_id, name) VALUES ($1, 'Customer One') RETURNING id`, [shop])).rows[0] as { id: string };
  await r.query(`INSERT INTO udhaar_movements (company_id, idem_key, customer_id, kind, amount, currency, at) VALUES ($1, 'm-old', $2, 'udhaar', 500, 'PKR', $3)`, [shop, c.id, daysAgo(900)]);
}
const count = async (db: any, table: string, shop: string) => Number((await db.raw.query(`SELECT count(*) AS n FROM ${table} WHERE company_id = $1`, [shop])).rows[0].n);

describe("retention job", () => {
  it("deletes only what has expired, for this shop only, and keeps the books", async () => {
    const db = await pgliteTenantDb();
    await seed(db, "shop-a");
    await seed(db, "shop-b");
    const audited: unknown[] = [];
    const r = await runRetention({ db, audit: { record: async (...a: unknown[]) => void audited.push(a) } }, { companyId: "shop-a", now: NOW });
    expect(r).toEqual({ owner_messages: 1, audit_log: 1, feedback_items: 1 });
    expect(await count(db, "owner_messages", "shop-a")).toBe(2); // the new one, and the unsent one
    expect(await count(db, "audit_log", "shop-a")).toBe(1);
    expect(await count(db, "feedback_items", "shop-a")).toBe(1);
    expect(await count(db, "udhaar_movements", "shop-a")).toBe(1); // books: kept while the shop is a customer
    for (const t of ["owner_messages", "audit_log", "feedback_items"]) expect(await count(db, t, "shop-b")).toBe(t === "owner_messages" ? 3 : 2);
    expect(audited).toHaveLength(1);
  });

  it("running it twice deletes nothing more", async () => {
    const db = await pgliteTenantDb();
    await seed(db, "shop-a");
    const audit = { record: async () => {} };
    await runRetention({ db, audit }, { companyId: "shop-a", now: NOW });
    expect(await runRetention({ db, audit }, { companyId: "shop-a", now: NOW })).toEqual({ owner_messages: 0, audit_log: 0, feedback_items: 0 });
  });

  it("the app can't call it without a company", async () => {
    const db = await pgliteTenantDb();
    await expect(db.withTenant("", (q) => q("SELECT retention_purge(now())"))).rejects.toThrow();
  });
});

describe("AI conversations: 90 days idle", () => {
  it("expires a conversation only after 90 days without a message", () => {
    expect(CONVERSATION_IDLE_DAYS).toBe(90);
    const last = Date.parse("2027-01-01T00:00:00Z");
    expect(conversationExpired(last, last + 89 * 86_400_000)).toBe(false);
    expect(conversationExpired(last, last + 90 * 86_400_000)).toBe(true);
    expect(conversationExpired(undefined, last)).toBe(false);
  });
});
