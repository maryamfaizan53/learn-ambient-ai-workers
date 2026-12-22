// Step 33: the shop's books as a CSV (founder, 16 Dec 2026: CSV, every entry with its date and balance;
// "sirf owner dekh sakta hai"; the founder answers a leaving shop's written request within 7 days).
import { describe, expect, it } from "vitest";
import { apiV1 } from "../../src/api/v1.ts";
import { createAuditLog } from "../../src/audit/audit.ts";
import { createDoor, Refused } from "../../src/dsor/door.ts";
import { createFakeUdhaarPort } from "../../src/dsor/fake.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";
import { csvCell, toCsv } from "../../src/export/csv.ts";
import { EXPORT_IDENTITY, exportRoute } from "../../src/export/admin.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { A, A_STAFF, B, req, world } from "../tenant/helpers.ts";

async function seed(door: ReturnType<typeof world>["door"], ctx = A) {
  const add = async (id: string, name: string, kind: "udhaar" | "repayment", amount: string) => {
    const p = await door.proposeUdhaar(ctx, { messageId: id, customerName: name, kind, amount });
    await door.confirmUdhaar(ctx, { proposalId: p.proposalId, answer: "yes" });
  };
  await add("m1", "Customer One", "udhaar", "500");
  await add("m2", "Customer Two", "udhaar", "250.50");
  await add("m3", "Customer One", "repayment", "200");
}

describe("export the books as CSV", () => {
  it("has every posted entry with its Karachi date and the customer's running balance", async () => {
    const w = world();
    await seed(w.door);
    const { rows } = await w.door.exportBooks(A);
    expect(rows.map((r) => [r.date, r.customer, r.kind, r.amount, r.balanceAfter])).toEqual([
      ["2026-12-14", "Customer One", "udhaar", "500.00", "500.00"],
      ["2026-12-14", "Customer Two", "udhaar", "250.50", "250.50"],
      ["2026-12-14", "Customer One", "repayment", "200.00", "300.00"],
    ]);
    const csv = toCsv(rows);
    expect(csv.split("\r\n")[0]).toBe("date,time_utc,customer,kind,amount,balance_after,currency,entry_key");
    expect(csv.trim().split("\r\n")).toHaveLength(4);
  });

  it("only the owner can export; staff and another shop are refused", async () => {
    const w = world();
    await seed(w.door);
    await expect(w.door.exportBooks(A_STAFF)).rejects.toBeInstanceOf(Refused);
    expect((await w.door.exportBooks(B)).rows).toEqual([]); // shop B sees only its own (empty) books
  });

  it("a cell Excel would run as a formula is neutralised; commas and quotes are escaped; numbers stay numbers", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell("-50.00")).toBe("-50.00");
    expect(csvCell("Khan, Senior")).toBe("\"Khan, Senior\"");
  });

  it("the API gives the owner a CSV file and writes an 'export' audit entry; staff get 403 and nothing is audited", async () => {
    const w = world();
    await seed(w.door);
    const audit = createAuditLog(await pgliteTenantDb(), w.authority);
    const deps = { ...w, audit };
    expect((await apiV1(deps, req("/api/v1/export.csv", "tok-a-staff"))).status).toBe(403);
    const res = await apiV1(deps, req("/api/v1/export.csv", "tok-a"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toContain("ledger-desk-books-");
    expect(await res.text()).toContain("Customer One,repayment,200.00,300.00");
    const entries = (await audit.list(A)).filter((e) => e.action === "export");
    expect(entries.map((e) => [e.actor, e.detail])).toEqual([["owner-a", { via: "api", rows: 3 }]]);
  });

  it("the API refuses to export without an audit log", async () => {
    const w = world();
    expect((await apiV1(w, req("/api/v1/export.csv", "tok-a"))).status).toBe(503);
  });
});

describe("the founder's export on a shop's request (/admin/export)", () => {
  const TOKEN = "t".repeat(40);
  function setup() {
    const port = createFakeUdhaarPort();
    const authority = createMemoryAuthority({ "shop-a": { "owner-a": "owner", [EXPORT_IDENTITY]: "system" }, "shop-b": { "owner-b": "owner" } });
    const door = createDoor({ port, authority, now: () => new Date("2026-12-14T10:00:00Z") });
    const audited: Array<[string, Record<string, unknown>]> = [];
    const call = (body: unknown, token = TOKEN) => exportRoute(TOKEN, (companyId) => door.exportBooks({ companyId, userId: EXPORT_IDENTITY }),
      async (companyId, detail) => { audited.push([companyId, detail]); }, new Request("https://x/admin/export", { method: "POST", headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(body) }));
    return { door, audited, call };
  }

  it("needs the admin token and a request reference, and audits the export", async () => {
    const s = setup();
    await seed(s.door as never);
    expect((await s.call({ companyId: "shop-a", requestRef: "req-16dec" }, "wrong")).status).toBe(401);
    expect((await s.call({ companyId: "shop-a" })).status).toBe(400);
    const res = await s.call({ companyId: "shop-a", requestRef: "req-16dec" });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Customer Two,udhaar,250.50,250.50");
    expect(s.audited).toEqual([["shop-a", { via: "admin", requestRef: "req-16dec", rows: 3 }]]);
  });

  it("refuses a request reference the audit log would refuse (a full date looks like a phone number), before exporting anything", async () => {
    const s = setup();
    await seed(s.door as never);
    const res = await s.call({ companyId: "shop-a", requestRef: "request test 2026-12-16" });
    expect(res.status).toBe(400);
    expect(s.audited).toEqual([]);
    expect((await s.door.store.listDecisions({ companyId: "shop-a", userId: EXPORT_IDENTITY })).some((d) => d.operation === "export_books")).toBe(false);
  });

  it("is refused for a shop where the export identity has no role", async () => {
    const s = setup();
    expect((await s.call({ companyId: "shop-b", requestRef: "req-16dec" })).status).toBe(403);
    expect(s.audited).toEqual([]);
  });

  it("is off when no admin token is configured", async () => {
    const res = await exportRoute(undefined, async () => ({ asOf: "", rows: [] }), async () => {}, new Request("https://x/admin/export", { method: "POST" }));
    expect(res.status).toBe(404);
  });
});
