// Step 30: deleting one company removes it from every Postgres store, writes a lineage row per store,
// verifies afterwards, never touches another company, and can be run twice safely.
import { beforeEach, describe, expect, it } from "vitest";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { deleteCompany, PLAN } from "../../src/deletion/delete-company.ts";

async function seed(raw: any, c: string, u: string) {
  await raw.query(`INSERT INTO "user" (id, name, email, "emailVerified") VALUES ($1, 'Made Up', $2, true)`, [u, `${u}@example.test`]);
  await raw.query(`INSERT INTO organization (id, name, slug, "createdAt") VALUES ($1, $1, $1, now())`, [c]);
  await raw.query(`INSERT INTO member (id, "organizationId", "userId", role, "createdAt") VALUES ($1, $2, $3, 'owner', now())`, [`m-${c}`, c, u]);
  await raw.query(`INSERT INTO session (id, "expiresAt", token, "updatedAt", "userId") VALUES ($1, now() + interval '1 day', $1, now(), $2)`, [`s-${c}`, u]);
  const cust = (await raw.query(`INSERT INTO customers (company_id, name) VALUES ($1, 'Customer X') RETURNING id`, [c])).rows[0].id;
  await raw.query(`INSERT INTO udhaar_movements (company_id, idem_key, customer_id, kind, amount, at) VALUES ($1, 'k1', $2, 'udhaar', 100, now())`, [c, cust]);
  await raw.query(`INSERT INTO udhaar_proposals (company_id, id, message_id, name, kind, amount, match, state) VALUES ($1, $1 || ':k1', 'k1', 'Customer X', 'udhaar', 100, '{"kind":"none"}', 'posted')`, [c]);
  await raw.query(`INSERT INTO door_replies (company_id, message_id, reply) VALUES ($1, 'k1', 'theek hai')`, [c]);
  await raw.query(`INSERT INTO door_decisions (company_id, at, operation, user_id, outcome) VALUES ($1, now(), 'confirm_udhaar', $2, 'posted')`, [c, u]);
  await raw.query(`INSERT INTO matters (company_id, id, kind) VALUES ($1, 'udhaar-close:2026-12', 'udhaar-close')`, [c]);
  await raw.query(`INSERT INTO case_records (company_id, id, matter_id, type, origin, body, valid_at, recorded_by) VALUES ($1, 'r1', 'udhaar-close:2026-12', 'episode', 'observed', '{"what":"Customer X paid 100"}', now(), 'test')`, [c]);
  await raw.query(`INSERT INTO outbox (company_id, type, payload) VALUES ($1, 'udhaar.movement_posted', '{}')`, [c]);
  await raw.query(`INSERT INTO processed_events (company_id, consumer, event_id) VALUES ($1, 'x', 'e1')`, [c]);
  await raw.query(`INSERT INTO owner_messages (company_id, key, text) VALUES ($1, 'close', 'summary')`, [c]);
  await raw.query(`INSERT INTO usage_events (company_id, job_id, correlation_id, kind) VALUES ($1, 'j1', 'c1', 'entry')`, [c]);
  await raw.query(`INSERT INTO feedback_items (company_id, kind, description, source) VALUES ($1, 'praise', 'easy', 'owner')`, [c]);
  await raw.query(`INSERT INTO whatsapp_links (wa_id, company_id, user_id) VALUES ($1, $2, $3)`, [`wa-${c}`, c, u]);
  await raw.query(`INSERT INTO whatsapp_link_codes (code_hash, company_id, user_id, expires_at) VALUES ($1, $2, $3, now())`, [`h-${c}`, c, u]);
  await raw.query(`INSERT INTO whatsapp_rate (wa_id, day, kind, n) VALUES ($1, current_date, 'message', 3)`, [`wa-${c}`]);
}

const PER_COMPANY = ["customers", "udhaar_movements", "udhaar_proposals", "door_replies", "outbox", "processed_events", "owner_messages", "usage_events", "feedback_items", "whatsapp_links", "whatsapp_link_codes"];

describe("delete one company", () => {
  let raw: any;
  const run = async (c: string, req: string) => { let out: any; await raw.transaction(async (tx: any) => { out = await deleteCompany((t, p) => tx.query(t, p), c, req); }); return out; };
  beforeEach(async () => { raw = (await pgliteTenantDb()).raw; await seed(raw, "shop-a", "user-a"); await seed(raw, "shop-b", "user-b"); });

  it("removes A from every store, keeps B whole, and writes a lineage row per store", async () => {
    const lineage = await run("shop-a", "req-1");
    for (const t of PER_COMPANY) {
      expect((await raw.query(`SELECT count(*)::int AS n FROM ${t} WHERE company_id = 'shop-a'`)).rows[0].n, t).toBe(0);
      expect((await raw.query(`SELECT count(*)::int AS n FROM ${t} WHERE company_id = 'shop-b'`)).rows[0].n, t).toBeGreaterThan(0);
    }
    expect((await raw.query(`SELECT count(*)::int AS n FROM whatsapp_rate WHERE wa_id = 'wa-shop-a'`)).rows[0].n).toBe(0);
    expect((await raw.query(`SELECT count(*)::int AS n FROM whatsapp_rate WHERE wa_id = 'wa-shop-b'`)).rows[0].n).toBe(1);
    expect((await raw.query(`SELECT count(*)::int AS n FROM "user" WHERE id = 'user-a'`)).rows[0].n).toBe(0);
    expect((await raw.query(`SELECT count(*)::int AS n FROM session WHERE "userId" = 'user-a'`)).rows[0].n).toBe(0);
    expect((await raw.query(`SELECT count(*)::int AS n FROM organization WHERE id = 'shop-a'`)).rows[0].n).toBe(0);
    expect((await raw.query(`SELECT count(*)::int AS n FROM member WHERE "organizationId" = 'shop-b'`)).rows[0].n).toBe(1);
    // case file: content erased, an erasure record appended, B's untouched
    const a = (await raw.query(`SELECT body FROM case_records WHERE company_id = 'shop-a' ORDER BY seq`)).rows.map((r: any) => r.body);
    expect(a).toEqual([{ erased: true }, { erased: true, request: "req-1" }]);
    expect((await raw.query(`SELECT body FROM case_records WHERE company_id = 'shop-b'`)).rows[0].body).toEqual({ what: "Customer X paid 100" });
    // lineage: every store, and the stores outside Postgres listed with why
    const rows = (await raw.query(`SELECT store, action, rows_after FROM deletion_lineage WHERE request_id = 'req-1'`)).rows;
    expect(rows.length).toBe(lineage.length);
    expect(rows.filter((r: any) => r.action === "not_deletable_here").length).toBeGreaterThanOrEqual(5);
    expect(rows.find((r: any) => r.store === "door_decisions").action).toBe("kept");
  });

  // Step 9: the worker's own tables (steps 4 to 9) name the company `org_id`, and had been left out until this test
  // (so had `documents` and `passages`).
  it("names every table that holds a company's rows, so a new migration can't be forgotten", async () => {
    const t = (await raw.query(`SELECT DISTINCT table_name AS t FROM information_schema.columns WHERE table_schema = 'public' AND column_name IN ('company_id', 'org_id') ORDER BY 1`)).rows.map((r: any) => r.t);
    const elsewhere = new Set(["deletion_lineage", "matters"]); // the record of the deletion itself; the case file's skeleton (an ID and a kind), kept with case_records
    const planned = PLAN.map((p) => `${p.count} ${p.run ?? ""}`).join("\n");
    expect(t.filter((x: string) => !elsewhere.has(x) && !new RegExp(`\\b${x}\\b`).test(planned))).toEqual([]);
  });

  it("removes the ambient worker's tasks, drafts, duties and corrections, and keeps the other company's", async () => {
    for (const [c, u] of [["shop-a", "user-a"], ["shop-b", "user-b"]]) {
      await raw.query(`INSERT INTO tasks (org_id, id, duty, title, current_revision) VALUES ($1, 't1', 'watch-bills', 'A bill', 1)`, [c]);
      await raw.query(`INSERT INTO task_revisions (org_id, task_id, revision, reason, options, rejected, flags, notify) VALUES ($1, 't1', 1, 'r', '[]', '[]', '[]', true)`, [c]);
      await raw.query(`INSERT INTO corrections (org_id, user_id, id, rule, words, said_via, message_id, said_at) VALUES ($1, $2, 'c1', '{"kind":"no-late-payment"}', 'never late', 'inbox', 'm1', now())`, [c, u]);
    }
    await run("shop-a", "req-9");
    for (const t of ["tasks", "task_revisions", "corrections"]) {
      expect((await raw.query(`SELECT count(*)::int AS n FROM ${t} WHERE org_id = 'shop-a'`)).rows[0].n, t).toBe(0);
      expect((await raw.query(`SELECT count(*)::int AS n FROM ${t} WHERE org_id = 'shop-b'`)).rows[0].n, t).toBe(1);
    }
  });

  it("a person who also belongs to another company keeps their sign-in", async () => {
    await raw.query(`INSERT INTO member (id, "organizationId", "userId", role, "createdAt") VALUES ('m-x', 'shop-b', 'user-a', 'staff', now())`);
    await run("shop-a", "req-2");
    expect((await raw.query(`SELECT count(*)::int AS n FROM "user" WHERE id = 'user-a'`)).rows[0].n).toBe(1);
  });

  it("running it twice is safe and changes nothing more", async () => {
    await run("shop-a", "req-3");
    const again = await run("shop-a", "req-4");
    expect(again.filter((r: any) => r.action === "deleted").every((r: any) => r.rowsBefore === 0)).toBe(true);
  });

  it("the app role can neither read nor write the lineage", async () => {
    await run("shop-a", "req-5");
    await expect(raw.transaction(async (tx: any) => { await tx.query("SET LOCAL ROLE ledger_app"); await tx.query("SELECT count(*) FROM deletion_lineage"); })).rejects.toThrow(/permission denied/);
  });

  it("refuses something that isn't a company id", async () => {
    await expect(run("shop-a'; DROP TABLE customers; --", "req-6")).rejects.toThrow(/not a company id/);
  });
});
