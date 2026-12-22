// Step 46: two of Ledger Desk's OWN operations run as workers of an internal tenant (founder's "19a"):
//   daily-count     -> every evening: per shop, what came in, what is stuck, what is unknown
//   monthly-finance -> on the 1st: money in, model cost, margin per shop and in total
// Each has a role contract in code: what it may do alone, what it must escalate, to whom (by role), within how long.
// Neither calls a model and neither touches a shop's books: they read counts and send a message to a person.
// Shops appear as "shop 1..n" in a fixed order, never by name or number.
import { fromPaisa, toPaisa } from "../money.ts";

export const INTERNAL_TENANT = "ledger-desk-internal";
export type PersonRole = "founder" | "founding_partner";
export type Escalation = { to: PersonRole; withinHours: number; reason: string };

export type WorkerDefinition = {
  id: "daily-count" | "monthly-finance";
  version: number;
  tenant: typeof INTERNAL_TENANT;
  purpose: string;
  mayAlone: readonly ("read_counts" | "read_usage" | "read_payments" | "message_founder")[];
  mustEscalate: Readonly<Record<string, { to: PersonRole; withinHours: number }>>;
  status: "active" | "suspended";
};

/** The registry of the company's own workers (versioned definitions; a change is a new version). */
export const INTERNAL_WORKERS: readonly WorkerDefinition[] = [
  {
    id: "daily-count", version: 1, tenant: INTERNAL_TENANT, status: "active",
    purpose: "Count each shop's day and flag what is stuck, so no entry waits unseen.",
    mayAlone: ["read_counts", "message_founder"],
    mustEscalate: {
      outcome_unknown: { to: "founder", withinHours: 2 },       // a posting nobody can confirm: a person settles it
      waiting_over_24h: { to: "founder", withinHours: 24 },     // an owner hasn't answered an entry for a day
      quiet_3_days: { to: "founding_partner", withinHours: 48 }, // a shop stopped sending: the partner knows the owner
    },
  },
  {
    id: "monthly-finance", version: 1, tenant: INTERNAL_TENANT, status: "active",
    purpose: "Report money in, model cost and margin, per shop and in total, on the 1st of each month.",
    mayAlone: ["read_usage", "read_payments", "message_founder"],
    mustEscalate: {
      negative_margin: { to: "founder", withinHours: 72 }, // a shop costs more than it pays
      unpaid_active_shop: { to: "founder", withinHours: 72 }, // working without a paid or pilot plan
    },
  },
] as const;

export function worker(id: WorkerDefinition["id"]): WorkerDefinition {
  const w = INTERNAL_WORKERS.find((x) => x.id === id);
  if (!w || w.status !== "active") throw new Error(`internal worker ${id} is not active`);
  return w;
}

/** The contract check, in code: an action not on the worker's list is refused. */
export function mayDo(w: WorkerDefinition, action: WorkerDefinition["mayAlone"][number]): boolean {
  return w.mayAlone.includes(action);
}
function escalate(w: WorkerDefinition, kind: string, reason: string): Escalation {
  const rule = w.mustEscalate[kind];
  if (!rule) throw new Error(`${w.id} has no escalation path for ${kind}`);
  return { to: rule.to, withinHours: rule.withinHours, reason };
}

// ---------------------------------------------------------------- daily count

export type ShopDay = { companyId: string; proposed: number; posted: number; waitingOver24h: number; unknown: number; lastEntryAt: string | null };

export function dailyCount(day: string, shops: ShopDay[], now: Date): { text: string; escalations: Escalation[] } {
  const w = worker("daily-count");
  if (!mayDo(w, "read_counts")) throw new Error("not allowed");
  const order = [...shops].sort((a, b) => a.companyId.localeCompare(b.companyId));
  const label = (c: string) => `shop ${order.findIndex((s) => s.companyId === c) + 1}`;
  const escalations: Escalation[] = [];
  for (const s of order) {
    if (s.unknown > 0) escalations.push(escalate(w, "outcome_unknown", `${label(s.companyId)}: ${s.unknown} entr${s.unknown === 1 ? "y" : "ies"} with an unknown outcome; check the books before anyone retries`));
    if (s.waitingOver24h > 0) escalations.push(escalate(w, "waiting_over_24h", `${label(s.companyId)}: ${s.waitingOver24h} waiting more than a day for the owner's answer`));
    const quiet = s.lastEntryAt === null || now.getTime() - Date.parse(s.lastEntryAt) >= 3 * 86400_000;
    if (quiet) escalations.push(escalate(w, "quiet_3_days", `${label(s.companyId)}: no entry for 3 days or more`));
  }
  const total = (k: "proposed" | "posted") => order.reduce((n, s) => n + s[k], 0);
  const lines = [`Ledger Desk, ${day}: ${order.length} shops, ${total("proposed")} entries in, ${total("posted")} posted.`,
    ...order.map((s) => `${label(s.companyId)}: ${s.proposed} in, ${s.posted} posted${s.waitingOver24h ? `, ${s.waitingOver24h} waiting >1 day` : ""}${s.unknown ? `, ${s.unknown} UNKNOWN` : ""}`),
    escalations.length ? `Needs a person (${escalations.length}):` : "Nothing needs a person.",
    ...escalations.map((e) => `- [${e.to}, within ${e.withinHours}h] ${e.reason}`)];
  return { text: lines.join("\n"), escalations };
}

// ---------------------------------------------------------------- monthly finance

export type ShopMonth = { companyId: string; paid: string; costUsd: number; entries: number; plan: "paid" | "pilot" | "none" };

/** Model cost is in US dollars; it is converted with the rate the founder sets (never fetched or guessed). */
export function monthlyFinance(month: string, shops: ShopMonth[], usdToPkr: number): { text: string; escalations: Escalation[]; totals: { paid: string; costPkr: string; margin: string } } {
  const w = worker("monthly-finance");
  if (!mayDo(w, "read_usage") || !mayDo(w, "read_payments")) throw new Error("not allowed");
  if (!(usdToPkr > 0)) throw new Error("set the US dollar rate (USD_TO_PKR) before the report runs");
  const order = [...shops].sort((a, b) => a.companyId.localeCompare(b.companyId));
  const costPaisa = (usd: number) => BigInt(Math.round(usd * usdToPkr * 100));
  const escalations: Escalation[] = [];
  let paidSum = 0n, costSum = 0n;
  const lines = [`Ledger Desk finance, ${month} (model cost at Rs ${usdToPkr} per US$; WhatsApp and hosting not included):`];
  order.forEach((s, i) => {
    const paid = toPaisa(s.paid), cost = costPaisa(s.costUsd), margin = paid - cost;
    paidSum += paid; costSum += cost;
    lines.push(`shop ${i + 1}: paid Rs ${fromPaisa(paid)}, model cost Rs ${fromPaisa(cost)}, margin Rs ${margin < 0n ? "-" + fromPaisa(-margin) : fromPaisa(margin)}, ${s.entries} entries`);
    if (margin < 0n && s.plan === "paid") escalations.push(escalate(w, "negative_margin", `shop ${i + 1} cost more than it paid this month`));
    if (s.plan === "none" && s.entries > 0) escalations.push(escalate(w, "unpaid_active_shop", `shop ${i + 1} sent ${s.entries} entries with no paid or pilot plan`));
  });
  const margin = paidSum - costSum;
  const totals = { paid: fromPaisa(paidSum), costPkr: fromPaisa(costSum), margin: margin < 0n ? "-" + fromPaisa(-margin) : fromPaisa(margin) };
  lines.push(`Total: paid Rs ${totals.paid}, model cost Rs ${totals.costPkr}, margin Rs ${totals.margin}.`);
  lines.push(escalations.length ? `Needs a person (${escalations.length}):` : "Nothing needs a person.", ...escalations.map((e) => `- [${e.to}, within ${e.withinHours}h] ${e.reason}`));
  return { text: lines.join("\n"), escalations, totals };
}
