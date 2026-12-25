// Step 44: the typed name tool (founder's "17a"). Dreaming kept finding the same activity: deciding whether a written
// name is an existing customer. This tool does it in code from the shop's own answered history, and calls no model.
//   alias:     the owner confirmed "this spelling is that customer" at least twice, and never said otherwise
//   different: the owner said at least once "this spelling is NOT that customer"
// It only changes which customer the worker PROPOSES. Every entry still waits for the owner's "sahi hai?" yes.
import { matchName, norm, type NameMatch } from "./names.ts";
import type { Experience } from "../learning/learning.ts";

export const NAME_TOOL_VERSION = "name-tool/1";
export const ALIAS_MIN_CONFIRMATIONS = 2;

export type NamePair = { written: string; customer: string }; // both normalized
export type NameRules = { aliases: NamePair[]; different: NamePair[] };
export const NO_RULES: NameRules = { aliases: [], different: [] };

/** Pure: the shop's name rules from its own experience (only "similar" guesses teach anything). */
export function deriveNameRules(experience: Pick<Experience, "id" | "input" | "outcome">[]): NameRules & { from: string[] } {
  const confirmed = new Map<string, number>();
  const refused = new Set<string>();
  const from: string[] = [];
  for (const e of experience) {
    if (e.input.match.kind !== "similar" || !e.input.match.name) continue;
    const key = `${norm(e.input.name)}\u0000${norm(e.input.match.name)}`;
    if (e.outcome === "accepted") confirmed.set(key, (confirmed.get(key) ?? 0) + 1);
    else if (e.outcome === "corrected") refused.add(key);
    else continue;
    from.push(e.id);
  }
  const pair = (k: string): NamePair => { const [written, customer] = k.split("\u0000"); return { written, customer }; };
  const aliases = [...confirmed].filter(([k, n]) => n >= ALIAS_MIN_CONFIRMATIONS && !refused.has(k)).map(([k]) => pair(k));
  const different = [...refused].map(pair);
  const byKey = (a: NamePair, b: NamePair) => (a.written + a.customer).localeCompare(b.written + b.customer);
  return { aliases: aliases.sort(byKey), different: different.sort(byKey), from: from.sort() };
}

/** The tool: the same answer shape as matchName, using the shop's rules first. Deterministic, no model. */
export function matchWithRules(name: string, customers: { id: string; name: string }[], rules: NameRules): NameMatch {
  const n = norm(name);
  const exact = customers.find((c) => norm(c.name) === n);
  if (exact) return { kind: "exact", id: exact.id };
  const alias = rules.aliases.find((a) => a.written === n);
  const aliased = alias && customers.find((c) => norm(c.name) === alias.customer);
  if (aliased) return { kind: "exact", id: aliased.id };
  const notThese = new Set(rules.different.filter((d) => d.written === n).map((d) => d.customer));
  return matchName(name, customers.filter((c) => !notThese.has(norm(c.name))));
}
