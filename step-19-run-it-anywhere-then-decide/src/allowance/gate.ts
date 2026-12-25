// Step 18: the gate between an event and any model call. The bills duty asks it after the event is claimed and checked for
// attacks, and before the first model call; the morning brief asks it before its own.
import { DUTY as BILLS, type BillsDeps, type Event } from "../duties/bills.ts";
import { routineBySender } from "../interrupt/classify.ts";
import type { Records } from "../records/index.ts";
import { AllowanceStop, periodOf, warnEntry, type Allowance } from "./allowance.ts";
import type { Kind } from "./plan.ts";
import { urgentByCode } from "./urgent.ts";

/** The duties that watch: each of their model calls belongs to one of the month's checks. */
export const CHECKED = [BILLS, "morning-brief"];

/** Takes one check, or throws. Returns the flag for an item done past the limit. */
async function use(a: Allowance, records: Records, orgId: string, item: { key: string; kind: Kind; about: string; urgent?: string }, now: string): Promise<string | undefined> {
  const t = await a.take(orgId, item, now);
  if (!t.ok) throw new AllowanceStop(item.kind, periodOf(now), t);
  const warn = warnEntry(item.kind, periodOf(now), t, now);
  if (warn) await records.addInboxEntry(orgId, warn);
  return t.over ? `over this month's allowance, and done because ${item.urgent ?? "it was urgent"}` : undefined;
}

export const allowanceGate = (a: Allowance, records: Records, orgId: string): NonNullable<BillsDeps["allowance"]> =>
  async (e: Event, w) => {
    if (routineBySender(e)) return undefined; // sorted by its sender's address alone: no model, no check
    return use(a, records, orgId, { key: e.key, kind: e.kind === "message" ? "email" : "monitoring", about: e.summary, urgent: urgentByCode(e, w) }, w.now);
  };

/** The brief's own model call. At the limit the brief still comes, from what code kept for it. */
export const briefGate = (a: Allowance, records: Records, orgId: string) => async (key: string, now: string): Promise<AllowanceStop | undefined> => {
  try {
    await use(a, records, orgId, { key, kind: "monitoring", about: "your morning brief" }, now);
    return undefined;
  } catch (e) {
    if (e instanceof AllowanceStop) return e;
    throw e;
  }
};

const PREFIX = "allowance: ";
export const waitsFor = (s: AllowanceStop) => `${PREFIX}${s.message}`;
/** The brief's words for what waits: nothing is put off without her knowing. */
export async function deferredLine(records: Records, orgId: string): Promise<string | undefined> {
  const w = (await records.waiting(orgId)).filter((x) => x.why.startsWith(PREFIX));
  if (!w.length) return undefined;
  const names = w.slice(0, 5).map((x) => (x.envelope as { item?: { summary?: string } }).item?.summary ?? "no summary");
  return `Not looked at yet, because this month's checks are used up (${w.length}): ${names.join("; ")}${w.length > 5 ? `; and ${w.length - 5} more` : ""}. Code found nothing urgent in them, but I haven't read them closely. More checks: /allowance.`;
}
