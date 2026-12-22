// Step 45: the QuickBooks Online adapter passes the same contract as native-neon, against a fake QuickBooks that
// behaves like the sandbox in the ways that matter here (one store per realm, `requestid` idempotency, queries by
// DocNumber and PaymentRefNum). The real sandbox runs by hand or nightly (`npm run qbo-sandbox`), never on every push.
import { describe, it, expect } from "vitest";
import { createQuickBooksUdhaarPort, createMemoryEvents, docNumberFor, OutcomeUnknown, QUICKBOOKS_CONNECTOR, type QboHttp } from "../../src/dsor/quickbooks.ts";
import { createQboConnections, createRoutedUdhaarPort, sealTokens, unsealTokens } from "../../src/dsor/qbo-connections.ts";
import { createFakeUdhaarPort } from "../../src/dsor/fake.ts";
import { createDoor } from "../../src/dsor/door.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";
import { runUdhaarPortContract } from "./udhaar-port.contract.ts";
import { pgliteTenantDb } from "./pglite-db.ts";

type Entity = Record<string, any>;
type Fail = { status?: number; throws?: boolean; afterWrite?: boolean };
export function fakeQuickBooks(opts: { failNext?: Fail[] } = {}) {
  const failNext: Fail[] = opts.failNext ?? [];
  const realms = new Map<string, { Customer: Entity[]; Invoice: Entity[]; Payment: Entity[]; requests: Map<string, Entity> }>();
  const realm = (id: string) => realms.get(id) ?? (realms.set(id, { Customer: [], Invoice: [], Payment: [], requests: new Map() }), realms.get(id)!);
  let next = 1;
  const calls: { method: string; realmId: string; path: string }[] = [];
  const http: QboHttp = async ({ method, realmId, path, query, body, token }) => {
    calls.push({ method, realmId, path });
    if (token !== `token-${realmId}`) return { status: 401, json: { Fault: { Error: [{ Message: "wrong token for realm" }] } } };
    const r = realm(realmId);
    if (method === "GET" && path === "/query") {
      const q = query!.query;
      const m = /from (\w+)(?: where (.+?))?(?: maxresults \d+)?$/i.exec(q)!;
      const table = m[1] as "Customer" | "Invoice" | "Payment";
      let rows = r[table];
      const cond = m[2];
      if (cond) {
        const eq = /(\w+) = '(.*)'/.exec(cond), like = /(\w+) like '(.*)%'/.exec(cond);
        if (like) rows = rows.filter((x) => String(x[like[1]] ?? "").startsWith(like[2]));
        else if (eq) rows = rows.filter((x) => String(x[eq[1]]) === eq[2].replace(/\\'/g, "'"));
        else if (/Active = true/.test(cond)) rows = rows.filter((x) => x.Active !== false);
      }
      return { status: 200, json: { QueryResponse: rows.length ? { [table]: structuredClone(rows) } : {} } };
    }
    const fail = failNext.shift();
    if (fail && !fail.afterWrite) { if (fail.throws) throw new Error("timeout"); return { status: fail.status!, json: {} }; }
    const table = path === "/customer" ? "Customer" : path === "/invoice" ? "Invoice" : "Payment";
    const rid = query?.requestid;
    if (rid && r.requests.has(rid)) return { status: 200, json: { [table]: r.requests.get(rid) } };
    const e: Entity = { ...structuredClone(body as Entity), Id: String(next++) };
    if (table === "Invoice") e.TotalAmt = (body as any).Line.reduce((s: number, l: any) => s + l.Amount, 0);
    r[table].push(e);
    if (rid) r.requests.set(rid, e);
    if (fail?.afterWrite) { if (fail.throws) throw new Error("timeout after write"); return { status: fail.status!, json: {} }; }
    return { status: 200, json: { [table]: e } };
  };
  return { http, realm, calls, failNext };
}

const realmOf: Record<string, string> = { "shop-a": "realm-1", "shop-b": "realm-2" };
const connections = { forCompany: async (c: string) => (realmOf[c] ? { realmId: realmOf[c], accessToken: `token-${realmOf[c]}`, itemId: "item-udhaar" } : null) };
const A = { companyId: "shop-a", userId: "owner-a" };

runUdhaarPortContract("quickbooks-online (fake QuickBooks)", async () => createQuickBooksUdhaarPort({ connections, http: fakeQuickBooks().http, events: createMemoryEvents() }));

describe("QuickBooks adapter: never twice, never blind (step 45)", () => {
  it("declares what QuickBooks supports and cannot do", () => {
    expect(QUICKBOOKS_CONNECTOR.downstreamIdempotencyKey).toBe(true);
    expect(QUICKBOOKS_CONNECTOR.outcomeLookup).toBe(true);
    expect(QUICKBOOKS_CONNECTOR.cannot.length).toBeGreaterThan(0);
  });

  it("re-reads before writing: an entry the accountant already made with our number is not posted again", async () => {
    const qb = fakeQuickBooks();
    const port = createQuickBooksUdhaarPort({ connections, http: qb.http, events: createMemoryEvents() });
    const c = await port.addCustomer(A, "Customer Q");
    qb.realm("realm-1").Invoice.push({ Id: "99", DocNumber: docNumberFor("shop-a", "m-1"), CustomerRef: { value: c.id.split(":")[2] }, TotalAmt: 500, TxnDate: "2026-12-20", PrivateNote: "ledger-desk key: m-1" });
    expect(await port.postMovement(A, { key: "m-1", customerId: c.id, kind: "udhaar", amount: "500.00", currency: "PKR", at: "2026-12-20T10:00:00Z" })).toEqual({ status: "duplicate" });
    expect(qb.calls.filter((x) => x.path === "/invoice")).toEqual([]);
  });

  it("a timeout is OUTCOME_UNKNOWN in the door, never retried; reconcile finds the entry by its number", async () => {
    const qb = fakeQuickBooks();
    const failLater = () => qb.failNext.push({ throws: true, afterWrite: true });
    const port = createQuickBooksUdhaarPort({ connections, http: qb.http, events: createMemoryEvents() });
    await port.addCustomer(A, "Customer T");
    failLater();
    const door = createDoor({ port, authority: createMemoryAuthority({ "shop-a": { "owner-a": "owner" } }) });
    const p = await door.proposeUdhaar(A, { messageId: "m-2", customerName: "Customer T", kind: "udhaar", amount: "300" });
    expect(await door.confirmUdhaar(A, { proposalId: p.proposalId, answer: "yes" })).toEqual({ status: "OUTCOME_UNKNOWN" });
    expect(await door.confirmUdhaar(A, { proposalId: p.proposalId, answer: "yes" })).toEqual({ status: "OUTCOME_UNKNOWN" }); // no blind retry
    expect(qb.calls.filter((x) => x.path === "/invoice")).toHaveLength(1);
    expect(await port.reconcile(A, "m-2", "udhaar")).toBe("posted");
    expect(await port.reconcile(A, "never-sent", "udhaar")).toBe("not_found");
  });

  it("a timeout before the write is also unknown, and reconcile says not_found: a person decides", async () => {
    const qb = fakeQuickBooks();
    const failLater = () => qb.failNext.push({ throws: true });
    const port = createQuickBooksUdhaarPort({ connections, http: qb.http, events: createMemoryEvents() });
    const c = await port.addCustomer(A, "Customer U");
    failLater();
    await expect(port.postMovement(A, { key: "m-3", customerId: c.id, kind: "repayment", amount: "50.00", currency: "PKR", at: "2026-12-20T10:00:00Z" })).rejects.toBeInstanceOf(OutcomeUnknown);
    expect(await port.reconcile(A, "m-3", "repayment")).toBe("not_found");
  });

  it("a rate limit posts nothing and the entry keeps waiting for the owner", async () => {
    const qb = fakeQuickBooks();
    const failLater = () => qb.failNext.push({ status: 429 });
    const port = createQuickBooksUdhaarPort({ connections, http: qb.http, events: createMemoryEvents() });
    await port.addCustomer(A, "Customer R");
    failLater();
    const door = createDoor({ port, authority: createMemoryAuthority({ "shop-a": { "owner-a": "owner" } }) });
    const p = await door.proposeUdhaar(A, { messageId: "m-4", customerName: "Customer R", kind: "udhaar", amount: "10" });
    await expect(door.confirmUdhaar(A, { proposalId: p.proposalId, answer: "yes" })).rejects.toThrow(/rate limit/);
    expect(await door.confirmUdhaar(A, { proposalId: p.proposalId, answer: "yes" })).toEqual({ status: "posted" });
  });

  it("the same request id twice gives QuickBooks' first result (its own idempotency)", async () => {
    const qb = fakeQuickBooks();
    const r1 = await qb.http({ method: "POST", realmId: "realm-1", token: "token-realm-1", path: "/payment", query: { requestid: "LD-x" }, body: { TotalAmt: 1 } });
    const r2 = await qb.http({ method: "POST", realmId: "realm-1", token: "token-realm-1", path: "/payment", query: { requestid: "LD-x" }, body: { TotalAmt: 1 } });
    expect(r2.json.Payment.Id).toBe(r1.json.Payment.Id);
    expect(qb.realm("realm-1").Payment).toHaveLength(1);
  });
});

describe("connections and the adapter switch (step 45)", () => {
  it("tokens are sealed, bound to their company: a sealed row copied to another company does not open", async () => {
    const sealed = await sealTokens("k".repeat(32), "shop-a", { access: "a", refresh: "r" });
    expect(sealed).not.toContain("\"access\"");
    expect(await unsealTokens("k".repeat(32), "shop-a", sealed)).toEqual({ access: "a", refresh: "r" });
    await expect(unsealTokens("k".repeat(32), "shop-b", sealed)).rejects.toThrow();
  });

  it("refreshes a token that is about to expire and keeps it sealed; inactive until the owner picks the item", async () => {
    const db = await pgliteTenantDb();
    let refreshed = 0;
    const store = createQboConnections(db, { sealKey: "s".repeat(32), refresh: async () => { refreshed++; return { access: "new-access", refresh: "new-refresh", expiresInSeconds: 3600 }; }, now: () => new Date("2026-12-20T10:00:00Z") });
    await store.save(A, { realmId: "realm-1", access: "old", refresh: "old-r", expiresInSeconds: 60 });
    expect(await store.source().forCompany("shop-a")).toBeNull();
    expect(await store.adapterOf("shop-a")).toBe("native-neon");
    expect(await store.activate(A, "item-udhaar")).toBe(true);
    expect(await store.adapterOf("shop-a")).toBe("quickbooks");
    expect(await store.source().forCompany("shop-a")).toEqual({ realmId: "realm-1", accessToken: "new-access", itemId: "item-udhaar" });
    expect(refreshed).toBe(1);
    expect(await store.source().forCompany("shop-b")).toBeNull();
    expect(await store.adapterOf("shop-b")).toBe("native-neon");
  });

  it("each company's settings choose its adapter, with no tool changed", async () => {
    const native = createFakeUdhaarPort();
    const qbo = createQuickBooksUdhaarPort({ connections, http: fakeQuickBooks().http, events: createMemoryEvents() });
    const port = createRoutedUdhaarPort({ "native-neon": native, quickbooks: qbo }, async (c) => (c === "shop-a" ? "quickbooks" : "native-neon"));
    const B = { companyId: "shop-b", userId: "owner-b" };
    expect((await port.addCustomer(A, "In QuickBooks")).id).toMatch(/^qbo:realm-1:/);
    expect((await port.addCustomer(B, "In Ledger Desk")).id).toMatch(/^cust-/);
  });
});
