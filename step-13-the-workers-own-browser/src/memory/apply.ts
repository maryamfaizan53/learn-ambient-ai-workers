// Step 9: corrections applied by code, as constraints on options that already passed every money, date and policy check.
// Pure: no database, no model. A correction can only take an option away; it never puts one back, so the payroll rule
// always wins. This is the only file of src/memory/ the duties may import, and it can't write.
import { type Bill, type Option } from "../money/index.ts";
import type { ActiveCorrection, Correction, CorrectionRule, Replay, Scope } from "./schema.ts";

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const isActive = (c: Correction, now: string): c is ActiveCorrection => c.status === "active" && !!c.scope && !!c.expiresAt && Date.parse(c.expiresAt) > Date.parse(now);

export function inScope(s: Scope, bill: Bill): boolean {
  if (s.type === "always") return true;
  return s.type === "invoice" ? same(s.invoice, bill.invoice) : same(s.supplier, bill.supplier);
}

/** The rule in plain words, written by code (never the person's raw words, never a model's). */
export function ruleText(r: CorrectionRule): string {
  if (r.kind === "no-late-payment") return "never offer to pay after the due date";
  if (r.kind === "no-asking-supplier") return "never offer to ask the supplier for other terms";
  return `never write "${r.phrase}" in a draft`;
}
export const scopeText = (s: Scope) => (s.type === "always" ? "always" : s.type === "invoice" ? `for invoice ${s.invoice} only` : `for ${s.supplier}`);

function breaks(r: CorrectionRule, o: Option & { draft?: string }, bill: Bill): boolean {
  if (r.kind === "no-late-payment") return o.date > bill.due;
  if (r.kind === "no-asking-supplier") return o.kind === "ask_supplier_to_accept";
  return !!o.draft && o.draft.toLowerCase().includes(r.phrase.toLowerCase());
}

/** Why this option may not be offered under the person's corrections; empty when none applies. */
export function correctionReasons(o: Option & { draft?: string }, bills: Bill[], corrections: ActiveCorrection[], now: string): string[] {
  const bill = bills.find((b) => b.invoice === o.invoice);
  if (!bill) return [];
  return corrections
    .filter((c) => isActive(c, now) && inScope(c.scope, bill) && breaks(c.rule, o, bill))
    .map((c) => `your correction of ${c.confirmedAt.slice(0, 10)} (${ruleText(c.rule)}, ${scopeText(c.scope)}) rules it out`);
}

/** What the model is told, so it looks for other options; code still checks every one. */
export function promptLines(corrections: ActiveCorrection[], now: string): string {
  const live = corrections.filter((c) => isActive(c, now));
  return live.length ? `The owner's confirmed corrections (code enforces them; the payroll rule always comes first):\n${live.map((c) => `- ${ruleText(c.rule)}, ${scopeText(c.scope)}`).join("\n")}` : "";
}

export type PastCase = { taskId: string; revision: number; options: (Option & { draft?: string })[] };

/** Replays a correction on the options the worker offered before: what it would have removed, and where nothing is left. */
export function replayOn(c: Pick<Correction, "rule"> & { scope: Scope }, past: PastCase[], bills: Bill[]): Replay {
  const out: Replay = { cases: past.length, unchanged: 0, removed: [], leftWithNothing: [] };
  for (const p of past) {
    const gone = p.options.filter((o) => {
      const bill = bills.find((b) => b.invoice === o.invoice);
      return !!bill && inScope(c.scope, bill) && breaks(c.rule, o, bill);
    });
    if (!gone.length) out.unchanged++;
    for (const o of gone) out.removed.push({ taskId: p.taskId, revision: p.revision, option: o.id, why: ruleText(c.rule) });
    if (gone.length && gone.length === p.options.length) out.leftWithNothing.push({ taskId: p.taskId, revision: p.revision });
  }
  return out;
}
