// Step 45: the first external adapter (founder's "18a"): the udhaar door served by QuickBooks Online, built against
// Intuit's sandbox. The shop's books stay in QuickBooks; the worker does the work there.
//
// Isolation without row-level security: each company's QuickBooks connection (realm id and sealed tokens) is found
// ONLY from the verified company (ctx), never from input. Customer ids carry their realm ("qbo:<realm>:<id>"), and a
// post into a realm other than the company's own connection is refused before any call.
//
// Never twice, never blind: before a write the adapter re-reads QuickBooks for an entry with our document number
// (the accountant may have changed records there directly); the write carries QuickBooks' own idempotency key
// (`requestid`); a timeout or a 5xx is OUTCOME_UNKNOWN, never retried here: `reconcile` looks the entry up by its
// document number, and what it can't settle goes to a person.
//
// ACCOUNTING DRAFT: udhaar -> an Invoice with one line on the shop's chosen item; repayment -> a Payment. This mapping
// is the co-founder's draft and must be checked and signed by a qualified accountant before a real shop relies on it.
import { createHash } from "node:crypto";
import { fromPaisa, toPaisa } from "../money.ts";
import type { Customer, Movement, OutboxEvent, TenantContext, UdhaarPort } from "./types.ts";
import { inRange } from "./types.ts";

/** What this connector declares, as a DSoR connector contract does (section 35). */
export const QUICKBOOKS_CONNECTOR = {
  vendor: "quickbooks-online",
  downstreamIdempotencyKey: true, // the `requestid` query parameter on every create
  outcomeLookup: true, // query by DocNumber (invoices) and PaymentRefNum (payments)
  cannot: [
    "currencies other than the QuickBooks company's home currency (must be PKR)",
    "deleting or editing a posted entry (corrections are new entries, as in our own books)",
    "an atomic outbox: the event is written right after QuickBooks confirms, so a crash in between is found by reconcile",
  ],
  rateLimit: "about 500 requests a minute per company in QuickBooks; a 429 posts nothing and says so",
} as const;

export class OutcomeUnknown extends Error {
  readonly key: string; // a plain field, not a parameter property: Node's strip-only mode refuses those (19 Dec)
  constructor(key: string, cause: string) { super(`QuickBooks did not confirm entry ${key}: ${cause}. Not retried; reconcile looks it up.`); this.key = key; }
}
export class RateLimited extends Error {
  readonly nothingPosted = true; // the door keeps the entry waiting instead of marking it unknown
  constructor() { super("QuickBooks is busy (rate limit): nothing was posted; try again in a minute"); }
}

/** A company's QuickBooks connection, found only from the verified company. Tokens are sealed at rest. */
export type Connection = { realmId: string; accessToken: string; itemId: string };
export interface ConnectionSource { forCompany(companyId: string): Promise<Connection | null> }

/** One HTTP call to QuickBooks. The Worker passes fetch with the base URL; tests pass a fake QuickBooks. */
export type QboHttp = (req: { method: "GET" | "POST"; realmId: string; path: string; query?: Record<string, string>; token: string; body?: unknown }) =>
  Promise<{ status: number; json: any }>;

/** Where events go after QuickBooks confirms a posting (Neon's outbox in the Worker, memory in tests). */
export interface EventSink {
  add(ctx: TenantContext, e: Omit<OutboxEvent, "eventId">): Promise<void>;
  unsent(ctx: TenantContext): Promise<OutboxEvent[]>;
  markSent(ctx: TenantContext, ids: string[]): Promise<void>;
}

/** Our document number for an entry: short (QuickBooks allows 21 characters), stable, and unique per company. */
export function docNumberFor(companyId: string, key: string): string {
  return `LD-${createHash("sha256").update(`${companyId}\u0000${key}`).digest("hex").slice(0, 17)}`;
}
const NOTE = "ledger-desk key: ";
const qboId = (realm: string, id: string) => `qbo:${realm}:${id}`;
function parseQboId(id: string): { realm: string; id: string } | null {
  const m = /^qbo:([^:]+):(.+)$/.exec(id);
  return m ? { realm: m[1], id: m[2] } : null;
}
const quote = (s: string) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
const money = (n: unknown) => fromPaisa(toPaisa(Number(n).toFixed(2))); // QuickBooks sends JSON numbers; we keep exact 2-place strings

export function createQuickBooksUdhaarPort(deps: { connections: ConnectionSource; http: QboHttp; events: EventSink }): UdhaarPort & {
  reconcile(ctx: TenantContext, key: string, kind: Movement["kind"]): Promise<"posted" | "not_found">;
} {
  async function conn(ctx: TenantContext): Promise<Connection> {
    const c = await deps.connections.forCompany(ctx.companyId);
    if (!c) throw new Error("this company has not connected QuickBooks");
    return c;
  }
  async function call(c: Connection, req: Omit<Parameters<QboHttp>[0], "realmId" | "token">, key?: string) {
    let r: { status: number; json: any };
    try {
      r = await deps.http({ ...req, realmId: c.realmId, token: c.accessToken });
    } catch (e) {
      if (key && req.method === "POST") throw new OutcomeUnknown(key, (e as Error).message || "network error");
      throw e;
    }
    if (r.status === 429) throw new RateLimited();
    if (r.status >= 500 && key && req.method === "POST") throw new OutcomeUnknown(key, `HTTP ${r.status}`);
    if (r.status >= 400) throw new Error(`QuickBooks refused (${r.status}): ${r.json?.Fault?.Error?.[0]?.Message ?? "no detail"}`);
    return r.json;
  }
  const query = async (c: Connection, q: string) => (await call(c, { method: "GET", path: "/query", query: { query: q } })).QueryResponse ?? {};

  async function lookup(c: Connection, ctx: TenantContext, key: string, kind: Movement["kind"]) {
    const doc = docNumberFor(ctx.companyId, key);
    if (kind === "udhaar") return ((await query(c, `select * from Invoice where DocNumber = '${doc}'`)).Invoice ?? [])[0] ?? null;
    return ((await query(c, `select * from Payment where PaymentRefNum = '${doc}'`)).Payment ?? [])[0] ?? null;
  }

  return {
    async listCustomers(ctx) {
      const c = await conn(ctx);
      const rows = (await query(c, "select Id, DisplayName from Customer where Active = true maxresults 1000")).Customer ?? [];
      return rows.map((x: any): Customer => ({ id: qboId(c.realmId, x.Id), name: x.DisplayName }));
    },
    async addCustomer(ctx, name) {
      const c = await conn(ctx);
      const existing = ((await query(c, `select Id, DisplayName from Customer where DisplayName = '${quote(name)}'`)).Customer ?? [])[0];
      if (existing) return { id: qboId(c.realmId, existing.Id), name: existing.DisplayName }; // QuickBooks names are unique
      const created = (await call(c, { method: "POST", path: "/customer", body: { DisplayName: name } })).Customer;
      return { id: qboId(c.realmId, created.Id), name: created.DisplayName };
    },
    async postMovement(ctx, m) {
      const c = await conn(ctx);
      const cust = parseQboId(m.customerId);
      if (!cust || cust.realm !== c.realmId) throw new Error("customer not found in this company's QuickBooks");
      const amount = fromPaisa(toPaisa(m.amount));
      if (await lookup(c, ctx, m.key, m.kind)) return { status: "duplicate" }; // re-read first: never twice
      const doc = docNumberFor(ctx.companyId, m.key);
      const requestid = doc; // QuickBooks' own idempotency key: a repeated request returns the first result
      const body = m.kind === "udhaar"
        ? { CustomerRef: { value: cust.id }, DocNumber: doc, TxnDate: m.at.slice(0, 10), PrivateNote: NOTE + m.key,
            Line: [{ Amount: Number(amount), DetailType: "SalesItemLineDetail", SalesItemLineDetail: { ItemRef: { value: c.itemId }, Qty: 1, UnitPrice: Number(amount) } }] }
        : { CustomerRef: { value: cust.id }, TotalAmt: Number(amount), PaymentRefNum: doc, TxnDate: m.at.slice(0, 10), PrivateNote: NOTE + m.key };
      await call(c, { method: "POST", path: m.kind === "udhaar" ? "/invoice" : "/payment", query: { requestid }, body }, m.key);
      await deps.events.add(ctx, { type: "udhaar.movement_posted", payload: { ...m, amount } });
      return { status: "posted" };
    },
    async listMovements(ctx, range) {
      const c = await conn(ctx);
      const inv = (await query(c, "select * from Invoice where DocNumber like 'LD-%' maxresults 1000")).Invoice ?? [];
      const pay = (await query(c, "select * from Payment maxresults 1000")).Payment ?? [];
      const mine = (x: any) => typeof x.PrivateNote === "string" && x.PrivateNote.startsWith(NOTE);
      const out: Movement[] = [
        ...inv.filter(mine).map((x: any): Movement => ({ key: x.PrivateNote.slice(NOTE.length), customerId: qboId(c.realmId, x.CustomerRef.value), kind: "udhaar", amount: money(x.TotalAmt), currency: "PKR", at: `${x.TxnDate}T00:00:00Z` })),
        ...pay.filter(mine).map((x: any): Movement => ({ key: x.PrivateNote.slice(NOTE.length), customerId: qboId(c.realmId, x.CustomerRef.value), kind: "repayment", amount: money(x.TotalAmt), currency: "PKR", at: `${x.TxnDate}T00:00:00Z` })),
      ];
      return out.filter((m) => inRange(m.at, range)).sort((a, b) => (a.at === b.at ? 0 : a.at < b.at ? -1 : 1)); // QBO dates are whole days
    },
    unsentEvents: (ctx) => deps.events.unsent(ctx),
    markSent: (ctx, ids) => deps.events.markSent(ctx, ids),
    /** Settles an OUTCOME_UNKNOWN by looking the entry up; "not_found" goes to a person, never to the agent. */
    async reconcile(ctx, key, kind) {
      const c = await conn(ctx);
      return (await lookup(c, ctx, key, kind)) ? "posted" : "not_found";
    },
  };
}

export function createMemoryEvents(): EventSink {
  const all = new Map<string, (OutboxEvent & { sent: boolean })[]>();
  const of = (c: string) => all.get(c) ?? (all.set(c, []), all.get(c)!);
  return {
    async add(ctx, e) { of(ctx.companyId).push({ ...e, eventId: crypto.randomUUID(), sent: false }); },
    async unsent(ctx) { return of(ctx.companyId).filter((e) => !e.sent).map(({ sent: _s, ...e }) => structuredClone(e)); },
    async markSent(ctx, ids) { for (const e of of(ctx.companyId)) if (ids.includes(e.eventId)) e.sent = true; },
  };
}
