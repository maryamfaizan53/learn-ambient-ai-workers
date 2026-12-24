// Step 9: keeping a correction. Three moves, each by the signed-in owner: she says it (a pending row and a question),
// she picks the scope (the worker replays it on earlier cases and shows what it would have changed), and it applies.
// When it ends she is asked again (renew), and she can read, or forget, every one. Nothing here takes an event, an email or a document: the caller is a
// verified person on the inbox or the chat, and the words are theirs.
import type { Bill } from "../money/index.ts";
import { addDays, pakistanDate } from "../money/index.ts";
import type { Identity } from "../duties/schema.ts";
import { endedAlertTimes } from "../duties/alert-time.ts";
import type { DutyStore } from "../duties/store.ts";
import { isActive, replayOn, ruleText, scopeText, type PastCase } from "./apply.ts";
import { MEMORY_RULES, type MemoryRules } from "./rules.ts";
import { CATEGORY, CorrectionRule, type ActiveCorrection, type Correction, type Replay, type Scope } from "./schema.ts";
import type { CorrectionStore } from "./store.ts";

export type Said = { rule: unknown; words: string; via: "inbox" | "chat"; messageId: string; taskId?: string; invoice?: string; supplier?: string };
export type MemoryDeps = {
  store: CorrectionStore;
  now: () => string;
  rules?: MemoryRules;
  /** Earlier cases of this company (src/records/ history) and the bills they were about. */
  past: (orgId: string) => Promise<{ cases: PastCase[]; bills: Bill[] }>;
};
export type Outcome =
  | { ok: true; kind: "question"; id: string; say: string; scopes: Scope[]; expires: string }
  | { ok: true; kind: "needs-second-yes"; id: string; say: string; replay: Replay }
  | { ok: true; kind: "kept"; id: string; say: string; replay: Replay }
  | { ok: true; kind: "forgotten"; id: string; say: string }
  | { ok: false; say: string };

const no = (say: string): Outcome => ({ ok: false, say: `${say} Nothing was remembered.` });
const person = (who: Identity) => ({ orgId: who.orgId, userId: who.userId });
const DAY = 86_400_000;

function expiry(days: number, now: string, until?: string): string {
  const longest = Date.parse(now) + days * DAY;
  // A named date means the end of that day in Pakistan; a later one is cut to the longest this kind is kept.
  const wanted = until ? Date.parse(`${addDays(until, 1)}T00:00:00+05:00`) : longest;
  return new Date(Math.min(wanted, longest)).toISOString();
}

/** She said it. The rule must be one the worker can hold and the design call allows; the scope is asked, never guessed. */
export async function propose(d: MemoryDeps, who: Identity, said: Said): Promise<Outcome> {
  const rules = d.rules ?? MEMORY_RULES;
  if (who.role !== "owner") return no("Only the owner can correct what the worker offers.");
  if (rules.status !== "decided") return no("What I may remember hasn't been decided yet (step 9 design call).");
  const parsed = CorrectionRule.safeParse(said.rule);
  if (!parsed.success) return no("I can't hold that as a correction: I can only rule out late payments, asking a supplier, or a phrase in a draft.");
  const days = rules.keep_days[CATEGORY[parsed.data.kind]];
  if (days === null) return no(`I don't keep corrections about ${CATEGORY[parsed.data.kind]}.`);
  const words = said.words.trim();
  if (!words || words.length > 500 || !said.messageId) return no("I need your own words, up to 500 characters.");
  const now = d.now();
  const { bills } = await d.past(who.orgId);
  const bill = bills.find((b) => b.invoice === said.invoice);
  const supplier = bill?.supplier ?? bills.find((b) => b.supplier.toLowerCase() === said.supplier?.toLowerCase())?.supplier;
  const id = `c-${await digest(`${who.orgId}|${who.userId}|${said.messageId}|${JSON.stringify(parsed.data)}`)}`;
  await d.store.add(person(who), { id, rule: parsed.data, status: "pending", scope: null, about: { invoice: bill?.invoice ?? null, supplier: supplier ?? null }, provenance: { userId: who.userId, words, via: said.via, messageId: said.messageId, saidAt: now, taskId: said.taskId ?? null }, confirmedAt: null, expiresAt: null, replay: null });
  return question(rules, days, now, id, parsed.data, bill?.invoice, supplier);
}

/** Only this time or from now on, for which supplier, and until when: the three things she is always asked. */
function question(rules: MemoryRules, days: number, now: string, id: string, rule: Correction["rule"], invoice?: string | null, supplier?: string | null): Outcome {
  const scopes = offered(rules, invoice, supplier);
  if (!scopes.length) return no("I couldn't tell which bill or supplier you mean.");
  const expires = expiry(days, now);
  const ask = scopes.map((s) => (s.type === "invoice" ? `only this time (invoice ${s.invoice})` : s.type === "supplier" ? `from now on for ${s.supplier}` : "from now on for every supplier"));
  return { ok: true, kind: "question", id, scopes, expires, say: `I understood: ${ruleText(rule)}. Do you mean it ${ask.join(", or ")}? And until when? The longest I keep this is ${pakistanDate(expires)}; then I ask you again. Nothing changes until you choose.` };
}

/** Asks her again about one that has ended (or one still waiting). It stops being kept until she chooses again. */
export async function renew(d: MemoryDeps, who: Identity, id: string): Promise<Outcome> {
  const rules = d.rules ?? MEMORY_RULES;
  if (who.role !== "owner") return no("Only the owner can confirm a correction.");
  if (rules.status !== "decided") return no("What I may remember hasn't been decided yet.");
  const now = d.now();
  const c = await d.store.get(person(who), id);
  if (!c) return no("You have no correction with that ID.");
  if (isActive(c, now)) return { ok: false, say: `That one still holds, until ${pakistanDate(c.expiresAt)}. Nothing changed.` };
  const days = rules.keep_days[CATEGORY[c.rule.kind]];
  if (days === null) return no(`I don't keep corrections about ${CATEGORY[c.rule.kind]}.`);
  if (c.status === "active" && !(await d.store.reopen(person(who), id, now))) return no("That correction changed meanwhile.");
  return question(rules, days, now, id, c.rule, c.about.invoice, c.about.supplier);
}

function offered(rules: MemoryRules, invoice?: string | null, supplier?: string | null): Scope[] {
  const out: Scope[] = [];
  if (invoice && rules.scopes.includes("invoice")) out.push({ type: "invoice", invoice });
  if (supplier && rules.scopes.includes("supplier")) out.push({ type: "supplier", supplier });
  if (rules.scopes.includes("always")) out.push({ type: "always" });
  return out;
}

/**
 * She picked a scope. The correction is replayed on earlier cases first. If it would have left one of them with nothing
 * to offer, she is shown that and asked again (`acceptEffect`); otherwise it applies from now on.
 */
export async function choose(d: MemoryDeps, who: Identity, id: string, scopeType: Scope["type"], opts: { until?: string; acceptEffect?: boolean } = {}): Promise<Outcome> {
  const rules = d.rules ?? MEMORY_RULES;
  if (who.role !== "owner") return no("Only the owner can confirm a correction.");
  if (rules.status !== "decided") return no("What I may remember hasn't been decided yet.");
  const c = await d.store.get(person(who), id);
  if (!c || c.status !== "pending") return no("There is no correction of yours waiting under that ID.");
  const days = rules.keep_days[CATEGORY[c.rule.kind]];
  if (days === null) return no(`I don't keep corrections about ${CATEGORY[c.rule.kind]}.`);
  const scope = offered(rules, c.about.invoice, c.about.supplier).find((s) => s.type === scopeType);
  if (!scope) return no("That wasn't one of the choices.");
  const now = d.now();
  if (opts.until && !/^\d{4}-\d{2}-\d{2}$/.test(opts.until)) return no("Give the end date as YYYY-MM-DD.");
  const expiresAt = expiry(days, now, opts.until);
  if (Date.parse(expiresAt) <= Date.parse(now)) return no("That end date has passed.");
  const { cases, bills } = await d.past(who.orgId);
  const replay = replayOn({ rule: c.rule, scope }, cases, bills);
  const effect = replay.removed.length ? `On ${replay.cases} earlier case(s) it would have removed ${replay.removed.map((r) => `${r.option} (${r.taskId}, revision ${r.revision})`).join(", ")}.` : `On ${replay.cases} earlier case(s) it would have changed nothing.`;
  if (replay.leftWithNothing.length && !opts.acceptEffect) {
    return { ok: true, kind: "needs-second-yes", id, replay, say: `${effect} That would have left nothing to offer on ${replay.leftWithNothing.map((x) => `${x.taskId} revision ${x.revision}`).join(", ")}. Keep it anyway? Nothing has changed yet.` };
  }
  if (!(await d.store.activate(person(who), id, { scope, confirmedAt: now, expiresAt, replay }))) return no("That correction changed meanwhile.");
  return { ok: true, kind: "kept", id, replay, say: `Kept: ${ruleText(c.rule)}, ${scopeText(scope)}, until ${pakistanDate(expiresAt)}. ${effect} You can delete it at any time.` };
}

/** She deletes one: the row goes, and the next check runs without it. */
export async function forget(d: Pick<MemoryDeps, "store">, who: Identity, id: string): Promise<Outcome> {
  return (await d.store.remove(person(who), id)) ? { ok: true, kind: "forgotten", id, say: "Deleted. The worker no longer uses it." } : { ok: false, say: "You have no correction with that ID." };
}

/** Every correction of hers, with where it came from and when it ends (expired ones are shown as expired). */
export async function listMine(d: Pick<MemoryDeps, "store" | "now">, who: Identity): Promise<(Correction & { state: "waiting" | "active" | "expired"; text: string })[]> {
  const now = d.now();
  return (await d.store.list(person(who))).map((c) => ({ ...c, state: c.status === "pending" ? "waiting" : isActive(c, now) ? "active" : "expired", text: `${ruleText(c.rule)}${c.scope ? `, ${scopeText(c.scope)}` : ""}` }));
}

/** What a duty applies: the corrections of the duty's own owner, active now. Read-only. */
export function correctionsFor(store: CorrectionStore, duties: DutyStore, orgId: string, dutyId: string) {
  return async (now: string): Promise<ActiveCorrection[]> => {
    const duty = await duties.get(orgId, dutyId);
    if (!duty) return [];
    return (await store.list({ orgId, userId: duty.owner })).filter((c): c is ActiveCorrection => isActive(c, now));
  };
}

/** What the duty's owner must confirm again, for the morning brief: her corrections and her alert times that ended. */
export function endedFor(store: CorrectionStore, duties: DutyStore, orgId: string, dutyId: string) {
  return async (now: string): Promise<string | undefined> => {
    const duty = await duties.get(orgId, dutyId);
    if (!duty) return undefined;
    const ended = (await store.list({ orgId, userId: duty.owner })).filter((c) => c.status === "active" && !isActive(c, now));
    const times = await endedAlertTimes(duties, orgId, duty.owner, now);
    const line = ended.length ? `No longer applied, because the time you gave ended: ${ended.map((c) => `${ruleText(c.rule)}, ${scopeText(c.scope!)}`).join("; ")}. Confirm again or delete at /memory.` : undefined;
    return [line, times].filter(Boolean).join("\n") || undefined;
  };
}

async function digest(s: string): Promise<string> {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
}

