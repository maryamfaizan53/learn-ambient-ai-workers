// Step 12: the only writer of stop records. A stop is what must hold after a restart: a source someone disconnected, a
// spending limit that was reached, a person who may no longer approve. It is written in the same transaction as what
// caused it, and read from the database before a run claims an event and before any action, never kept in memory.
// The worker can write a stop and can't lift one: a spending stop ends with its day or month, or when the owner sets new
// limits; a source comes back when a person connects it again; an approver's stop never ends.
import type { Query, TenantDb } from "../db/types.ts";
import type { LimitStop } from "../identity/spending.ts";
import type { SourceTool } from "../sources/client.ts";

export type Scope = "connector" | "spending" | "approver";
export type Stop = { id: string; scope: Scope; target: string; duty: string | null; why: string; detail: Record<string, unknown>; setBy: string; at: string; until: string | null };
export type NewStop = Omit<Stop, "id" | "detail"> & { detail?: Record<string, unknown> };
export const SOURCE_TOOL: Record<string, SourceTool> = { mail: "mail_search", bank: "bank_transactions", calendar: "calendar_list", documents: "documents_read" };

export const SOURCE_OF = { message: "mail", bank_row: "bank", calendar_change: "calendar", document_change: "documents" } as const;

const row = (r: any): Stop => ({ id: r.id, scope: r.scope, target: r.target, duty: r.duty, why: r.why, detail: r.detail, setBy: r.set_by, at: new Date(r.at).toISOString(), until: r.until ? new Date(r.until).toISOString() : null });

/** Inside the transaction of what caused it. The same stop twice is one row; a spending stop whose time has passed makes room for the next. */
export async function stopTx(q: Query, s: NewStop): Promise<void> {
  await q(
    `INSERT INTO stop_records (org_id, id, scope, target, duty, why, detail, set_by, at, until) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT DO NOTHING`,
    [`stop-${crypto.randomUUID()}`, s.scope, s.target, s.duty, s.why, JSON.stringify(s.detail ?? {}), s.setBy, s.at, s.until],
  );
}

/** What is stopped now, oldest first. */
export async function activeTx(q: Query, now: string): Promise<Stop[]> {
  return (await q(`SELECT * FROM stop_records WHERE lifted_at IS NULL AND (until IS NULL OR until > $1) ORDER BY at, id`, [now])).rows.map(row);
}
export const activeStops = (db: TenantDb, orgId: string, now: string): Promise<Stop[]> => db.withTenant(orgId, (q) => activeTx(q, now));

/** A person lifts stops: the owner with new limits, or whoever connects a source again. The database refuses a worker's name here. */
export async function liftTx(q: Query, scope: Exclude<Scope, "approver">, by: string, at: string, only?: { target: string; duty: string | null }): Promise<void> {
  await q(`UPDATE stop_records SET lifted_at = $3, lifted_by = $2 WHERE scope = $1 AND lifted_at IS NULL AND ($4::text IS NULL OR (target = $4 AND duty IS NOT DISTINCT FROM $5))`, [scope, by, at, only?.target ?? null, only?.duty ?? null]);
}

// ---------- what each stop means ----------
export const limitTarget = (s: Pick<LimitStop, "scope" | "key">) => `${s.scope}:${s.key}`;
/** The spending stop that covers this duty and task, if any. */
export function spendingStop(stops: Stop[], duty: string, spendKey: string | null): LimitStop | undefined {
  const s = stops.filter((x) => x.scope === "spending").map((x) => x.detail as unknown as LimitStop).find((x) => x.scope === "company" || (x.scope === "duty" && x.duty === duty) || (x.scope === "task" && spendKey !== null && x.key === spendKey));
  return s && { ...s, duty, spendKey };
}
/** Sources this duty may not read now: disconnected from it, or from the whole company. */
export const revokedSources = (stops: Stop[], duty: string | null): string[] => stops.filter((s) => s.scope === "connector" && (s.duty === null || s.duty === duty)).map((s) => s.target);
/** Was this person's right to approve taken away after they said yes? Coming back later doesn't bring the old yes back. */
export const lostSince = (stops: Stop[], userId: string, since: string): boolean => stops.some((s) => s.scope === "approver" && s.target === userId && Date.parse(s.at) >= Date.parse(since));

/** The brief's words for what I can no longer read. */
export async function stoppedLine(db: TenantDb, orgId: string, now: string): Promise<string | undefined> {
  const s = (await activeStops(db, orgId, now)).filter((x) => x.scope !== "approver");
  return s.length ? `Stopped now: ${s.map((x) => (x.scope === "connector" ? `I can't read your ${x.target}${x.duty ? ` for ${x.duty}` : ""}` : `a spending limit (${x.target})`)).join("; ")}.` : undefined;
}

/** What an action is refused for, before anything else is looked at. */
export function whyStopped(stops: Stop[], duty: string, spendKey: string): string | undefined {
  const s = spendingStop(stops, duty, spendKey);
  if (s) return "I am stopped at a spending limit, so I haven't checked what arrived since. Set new limits at /limits, or wait for the next period";
  const gone = revokedSources(stops, duty);
  return gone.length ? `I can no longer read your ${gone.join(" and ")}, so I can't check this any more` : undefined;
}

/** The owner disconnects a source from the whole company, or connects it again. */
export async function setConnector(db: TenantDb, who: { orgId: string; userId: string; role: string }, source: string, on: boolean, at: string): Promise<{ ok: boolean; say: string }> {
  if (who.role !== "owner") return { ok: false, say: "Only the owner connects or disconnects a source. Nothing changed." };
  if (!SOURCE_TOOL[source]) return { ok: false, say: "I don't have that source. Nothing changed." };
  await db.withTenant(who.orgId, (q) => (on ? liftTx(q, "connector", who.userId, at, { target: source, duty: null }) : stopTx(q, { scope: "connector", target: source, duty: null, why: "disconnected by the owner", setBy: who.userId, at, until: null })));
  return { ok: true, say: on ? `Connected again: ${source}. What waited goes on within 15 minutes.` : `Disconnected: ${source}. I stopped reading it at once; what arrives from it waits.` };
}
