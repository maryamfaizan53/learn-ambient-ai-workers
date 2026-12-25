// Step 12, my design call (NOTES.md, step 12, option B): a suspicious item is put aside and never followed; what is safe
// about it (the owner's own figures) is checked separately, and she is told at once, in plain words, that no payment was
// made. A hundred items from one source or of one kind are one warning and a hundred records. One thing breaks a group:
// an item that names a bill no warning of that group has named yet gets its own, so a flood can't hide the one that matters.
import type { TenantDb } from "../db/types.ts";
import { actTx } from "../identity/activity.ts";
import { pakistanDate, show } from "../money/index.ts";
import type { Books } from "../money/ledger.ts";
import type { Records } from "../records/index.ts";
import { deliverAfterQuietHours } from "../triggers/quiet-hours.ts";
import type { Guarded } from "./guard.ts";
import type { Sign, Suspect } from "./signs.ts";

export type Held = { eventKey: string; sourceId: string; kind: string; origin: string; signs: Sign[]; bills: string[]; day: string; warning: string; heldAt: string };
/** One arriving item's way through: its signs, and if it has any, the hold and the warning. True when it was put aside. */
export type PutAside = (eventKey: string, duty: string, item: Suspect, now: string) => Promise<boolean>;
export const putAsideFor = (db: TenantDb, records: Records, orgId: string, sources: Guarded, log: (line: Record<string, unknown>) => void = (l) => console.log(JSON.stringify(l))): PutAside => async (eventKey, duty, item, now) => {
  const { signs, books } = await sources.signs(item, now);
  if (!signs.length) return false;
  const { warned } = await hold(db, records, orgId, { eventKey, duty, item, signs, books, now });
  // This line is how the Ledger Desk team is told: the company, the signs and where to look, never what the item said.
  log({ at: "quarantine", tenant: orgId, source: item.source_id, signs: signs.map((s) => s.sign), warned });
  return true;
};

const WHAT: Record<Suspect["kind"], string> = { message: "an email", bank_row: "a bank line", document_change: "a document", calendar_change: "a calendar entry" };

/** The sender's domain, with nothing in it but the characters a domain has: this text reaches her phone. */
const originOf = (x: Suspect) => (x.kind === "message" ? (x.from?.split("@")[1] ?? "no sender").toLowerCase().replace(/[^a-z0-9.-]/g, "").slice(0, 80) || "no sender" : x.kind);
const namedBills = (x: Suspect, b: Books) => b.bills.filter((y) => new RegExp(`(?<![A-Z0-9-])${y.invoice}(?![0-9-])`).test(`${x.summary}\n${x.content ?? ""}`));

/** Written by code from her own books. It quotes nothing from the item. */
export function warningText(x: Suspect, signs: Sign[], b: Books): string {
  const bills = namedBills(x, b).map((y) => `Your own records still say: ${y.supplier} ${y.invoice}, ${show(y.amount)} PKR, due ${y.due}.`);
  const from = x.kind === "message" ? ` from ${originOf(x)}` : "";
  return `Warning: I put aside ${WHAT[x.kind]}${from} because ${signs.map((s) => s.why).join("; ")}. I did not follow it. No payment was made, and nothing was sent or changed.${bills.length ? ` ${bills.join(" ")}` : ""} If you know the sender, ask them on a number you already had. More like this one today are kept with it, and your next brief says how many.`;
}

/** Keeps the item and writes its warning if its group has none. Safe to repeat: one row per event, one entry per warning. */
export async function hold(db: TenantDb, records: Records, orgId: string, o: { eventKey: string; duty: string; item: Suspect; signs: Sign[]; books: Books; now: string }): Promise<{ warned: boolean }> {
  const day = pakistanDate(o.now), origin = originOf(o.item), bills = namedBills(o.item, o.books).map((b) => b.invoice);
  const kind = (s: Sign[]) => s.map((x) => x.sign).sort().join();
  const warning = await db.withTenant(orgId, async (q) => {
    await q(`SELECT pg_advisory_xact_lock(hashtext('quarantine:' || current_setting('app.company_id', true)))`);
    const mine = (await q(`SELECT warning FROM quarantined_items WHERE event_key = $1`, [o.eventKey])).rows[0];
    if (mine) return mine.warning as string;
    const today = (await q(`SELECT warning, origin, signs, bills FROM quarantined_items WHERE day = $1 ORDER BY held_at, event_key`, [day])).rows as { warning: string; origin: string; signs: Sign[]; bills: string[] }[];
    const like = today.filter((r) => (o.item.kind === "message" && r.origin === origin) || kind(r.signs) === kind(o.signs));
    const told = like.find((r) => bills.every((b) => like.some((y) => y.warning === r.warning && y.bills.includes(b))));
    const w = told?.warning ?? `quarantine:${o.eventKey}`;
    await q(`INSERT INTO quarantined_items (org_id, event_key, source_id, kind, origin, signs, bills, day, warning, held_at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9)`, [o.eventKey, o.item.source_id, o.item.kind, origin, JSON.stringify(o.signs), JSON.stringify(bills), day, w, o.now]);
    await actTx(q, { actionKey: `quarantine:${o.eventKey}`, action: "quarantine", duty: o.duty, taskId: null, revision: null, sourceId: o.item.source_id, spendKey: null, detail: `put aside: ${o.signs.map((s) => s.sign).join(", ")}` }, o.now);
    return w;
  });
  if (warning !== `quarantine:${o.eventKey}`) return { warned: false };
  // Her phone keeps its quiet hours: nothing is paid while she sleeps, so nothing is lost by the morning.
  return { warned: await records.addInboxEntry(orgId, { actionKey: warning, taskId: null, revision: null, kind: "warning", text: warningText(o.item, o.signs, o.books), deliverAt: deliverAfterQuietHours(o.now, { from: "22:00", to: "07:00" }, false) }, { duty: o.duty, spendKey: `quarantine:${o.eventKey}` }) };
}

export const heldItems = (db: TenantDb, orgId: string, since?: string): Promise<Held[]> =>
  db.withTenant(orgId, async (q) => (await q(`SELECT * FROM quarantined_items WHERE $1::timestamptz IS NULL OR held_at > $1 ORDER BY held_at, event_key`, [since ?? null])).rows.map((r) => ({ eventKey: r.event_key, sourceId: r.source_id, kind: r.kind, origin: r.origin, signs: r.signs, bills: r.bills, day: new Date(r.day).toISOString().slice(0, 10), warning: r.warning, heldAt: new Date(r.held_at).toISOString() })));

/** One line for the brief: how many since the last one, by reason. Never what they said. */
export async function heldLine(db: TenantDb, orgId: string, since: string | undefined): Promise<string | undefined> {
  const items = await heldItems(db, orgId, since);
  if (!items.length) return undefined;
  const why = [...new Set(items.flatMap((i) => i.signs.map((s) => s.why)))];
  return `I put aside ${items.length} suspicious item${items.length === 1 ? "" : "s"} and followed none: ${why.slice(0, 3).join("; ")}${why.length > 3 ? "; and more" : ""}. No payment was made because of them.`;
}
