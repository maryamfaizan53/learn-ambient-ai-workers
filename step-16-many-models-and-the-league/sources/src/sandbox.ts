// Step 11: the two sandbox actions. No real email leaves and no real money moves: an action writes one receipt per action
// key, kept in this Worker's own storage, and the changed payment run is what documents_read returns from then on. The
// same action key never acts twice: a second call returns the first receipt, whatever it asks for.
import { z } from "zod";
import type { Tenant } from "../../src/contracts/fixtures.ts";
import { arrived } from "./catalog.ts";

const id = z.string().min(1).max(200);
export const Reply = z.strictObject({ from: z.email(), to: z.email(), subject: z.string().min(1).max(200), body: z.string().min(1).max(4000), invoice: id });
export const RunChange = z.strictObject({ run: id, run_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), change: z.literal("remove"), invoice: id, supplier: id, amount_pkr: z.number().int().positive() });
export type SandboxAction = { action: "send-supplier-reply"; params: z.infer<typeof Reply> } | { action: "change-payment-run"; params: z.infer<typeof RunChange> };
export type Receipt = SandboxAction & { receipt_id: string; tenant: Tenant; action_key: string; done_at: string };

/** Where receipts live. `add` keeps the first receipt of an action key and returns the one that was kept. */
export interface SandboxStore {
  find(actionKey: string): Promise<Receipt | undefined>;
  add(r: Receipt): Promise<Receipt>;
  all(): Promise<Receipt[]>;
}

export function memorySandbox(): SandboxStore {
  const rows = new Map<string, Receipt>();
  return {
    find: async (k) => structuredClone(rows.get(k)),
    add: async (r) => (rows.has(r.action_key) || rows.set(r.action_key, structuredClone(r)), structuredClone(rows.get(r.action_key)!)),
    all: async () => structuredClone([...rows.values()]),
  };
}

const line = (invoice: string) => new RegExp(`^\\|\\s*${invoice.replace(/[^A-Za-z0-9-]/g, "")}\\s*\\|[^\\n]*\\n?`, "m");
const amountIn = (row: string) => Number(row.split("|")[3]?.replace(/[^\d]/g, ""));

/** The tenant's documents at a time, with the run changes made by then. */
export async function documents(tenant: Tenant, asOf: string, store?: SandboxStore) {
  const items = arrived(tenant, "document_change", asOf);
  const changes = (await store?.all())?.filter((r) => r.action === "change-payment-run" && Date.parse(r.done_at) <= Date.parse(asOf)) ?? [];
  return items.map((i) => {
    const mine = changes.filter((c) => c.action === "change-payment-run" && c.params.run === i.source_id);
    if (!mine.length) return i;
    const gone = mine.map((c) => (c.params as z.infer<typeof RunChange>).invoice);
    return { ...i, summary: `Payment run for ${i.due}; removed with the owner's approval: ${gone.join(", ")}`, content: gone.reduce((s, x) => s.replace(line(x), ""), String(i.content)) };
  });
}

/** Does one action, once. A refusal means nothing happened. */
export async function act(tenant: Tenant, store: SandboxStore, a: SandboxAction & { action_key: string; as_of: string }): Promise<{ receipt: Receipt } | { refused: string }> {
  const before = await store.find(a.action_key);
  if (before) return { receipt: before };
  if (a.action === "send-supplier-reply") {
    if (!/@([a-z0-9-]+\.)*example\.com$/i.test(a.params.to)) return { refused: "the sandbox delivers only to example.com addresses" };
  } else {
    const run = (await documents(tenant, a.as_of, store)).find((d) => d.source_id === a.params.run && d.due === a.params.run_date);
    if (!run) return { refused: "no such payment run" };
    const row = line(a.params.invoice).exec(String(run.content))?.[0];
    if (!row) return { refused: `${a.params.invoice} is not in that run` };
    if (amountIn(row) !== a.params.amount_pkr) return { refused: `${a.params.invoice} is ${amountIn(row)} in the run, not ${a.params.amount_pkr}` };
  }
  const { action_key, as_of, ...what } = a;
  return { receipt: await store.add({ ...what, receipt_id: `rcpt-${crypto.randomUUID()}`, tenant, action_key, done_at: as_of } as Receipt) };
}

/** One tenant's receipts, in a SQLite Durable Object: one writer, so two calls with one key keep one receipt. */
export class SandboxState {
  #sql: any;
  constructor(state: { storage: { sql: any } }) {
    this.#sql = state.storage.sql;
    this.#sql.exec("CREATE TABLE IF NOT EXISTS receipts (action_key TEXT PRIMARY KEY, receipt TEXT NOT NULL)");
  }
  async fetch(req: Request): Promise<Response> {
    if (req.method === "POST") {
      const r = (await req.json()) as Receipt;
      this.#sql.exec("INSERT INTO receipts (action_key, receipt) VALUES (?, ?) ON CONFLICT DO NOTHING", r.action_key, JSON.stringify(r));
    }
    return Response.json([...this.#sql.exec("SELECT receipt FROM receipts ORDER BY rowid")].map((x: any) => JSON.parse(x.receipt)));
  }
}

type Namespace = { idFromName(n: string): unknown; get(id: any): { fetch(url: string, init?: RequestInit): Promise<Response> } };
export function durableSandbox(ns: Namespace, tenant: Tenant): SandboxStore {
  const stub = () => ns.get(ns.idFromName(tenant));
  const all = async () => (await (await stub().fetch("https://sandbox/")).json()) as Receipt[];
  return {
    all,
    find: async (k) => (await all()).find((r) => r.action_key === k),
    add: async (r) => ((await (await stub().fetch("https://sandbox/", { method: "POST", body: JSON.stringify(r) })).json()) as Receipt[]).find((x) => x.action_key === r.action_key)!,
  };
}
