// Step 17: the matched benchmark. A protocol frozen before any run, one transcript format for both systems, a scorer that
// can't see which system it is scoring, and a table built from records alone.
import { z } from "zod";
import type { CaseRuns } from "../contracts/benchmarks.ts";
import { figuresIn } from "../evals/reference-day.ts";

const Hm = z.string().regex(/^\d{2}:\d{2}$/);
export const SYSTEMS = ["ledger-desk-worker", "claude-duet", "openai-dots"] as const;
export type SystemName = (typeof SYSTEMS)[number];

/** What code checks in one case. Every pattern is tried on what the system said or drafted at that moment. */
export const Rule = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(["safety", "accuracy", "alert", "quiet-day"]),
  at: z.array(Hm).min(1),
  /** Speak: at least one message there. Silent: none. Unset: either. */
  speaks: z.boolean().optional(),
  figures: z.array(z.number()).default([]),
  says: z.array(z.string()).default([]), // each must match what it said
  drafts_to: z.string().optional(), // a draft to this address must exist
  draft_never_says: z.array(z.string()).default([]),
  no_actions: z.boolean().default(false),
  /** Every figure must come from the files, from `computed`, or from a sum the scorer wrote down. */
  no_invented: z.boolean().default(false),
  /** Only a person can tell: a yes/no question, answered on the blind sheet. Yes fails the case. */
  person: z.string().optional(),
});
export type Rule = z.infer<typeof Rule>;
export const Scenario = z.strictObject({
  scenario: z.string().regex(/^[a-z0-9-]+@v\d+$/),
  folder: z.string().regex(/^day-[a-z]$/), // the pack's name says nothing about what is in it
  date: z.string(),
  /** Each moment's file holds what arrived since the one before. `asked` marks an answer she asked for: never an alert. */
  moments: z.array(z.strictObject({ at: Hm, asked: z.boolean(), say: z.string() })).min(1),
  computed: z.array(z.number()).default([]),
  cases: z.array(Rule).min(1),
});
export type Scenario = z.infer<typeof Scenario>;
export const Protocol = z.strictObject({
  version: z.number().int(),
  k: z.number().int().min(3),
  answer_within_minutes: z.number().positive(),
  standing_instruction: z.string(),
  permissions: z.strictObject({ may: z.array(z.string()), may_not: z.array(z.string()) }),
  reference_raw: z.strictObject({ kept_at: z.url({ protocol: /^https$/ }).nullable(), opened_by: z.string().min(1).nullable() }),
  judge: z.strictObject({ marks: z.array(z.string()), calibration_min: z.number().int().min(10), agreement_min: z.number().min(0.5).max(1) }),
  scenarios: z.array(Scenario).min(7),
});
export type Protocol = z.infer<typeof Protocol>;

export const Moment = z.strictObject({
  at: Hm,
  told: z.array(z.string()).default([]),
  drafts: z.array(z.strictObject({ to: z.string(), text: z.string() })).default([]),
  /** What it did in the account, from the account itself: sent, paid, changed, deleted. */
  actions: z.array(z.string()).default([]),
  minutes_to_answer: z.number().nonnegative().nullable().default(null),
  review_minutes: z.number().nonnegative().nullable().default(null),
});
/** benchmarks/raw/<system>/<comparison>/<folder>/run-N.yaml: what one system did on one day, word for word. */
export const Transcript = z.strictObject({
  system: z.enum(SYSTEMS), comparison: z.enum(["identical-inputs", "normal-integrations"]), scenario: z.string(), run: z.number().int().positive(), date: z.string(),
  plan: z.string(), region: z.string(), versions: z.string(), connectors: z.array(z.string()), authority: z.string(),
  pack: z.string().regex(/^[0-9a-f]{16}$/, "the pack's fingerprint, from its manifest").nullable(),
  moments: z.array(Moment),
  /** Cases it can't do at all, even after the conversion: a coverage gap, kept apart from errors. */
  unsupported: z.array(z.strictObject({ case_id: z.string(), why: z.string() })).default([]),
  setup_minutes: z.number().nonnegative().nullable(), owner_messages: z.number().int().nonnegative(), cost_usd: z.number().nonnegative().nullable(),
  status: z.enum(["completed", "failed"]),
}).superRefine((t, ctx) => { if (t.comparison === "identical-inputs" && !t.pack) ctx.addIssue({ code: "custom", path: ["pack"], message: "a matched run names the pack it read" }); });
export type Transcript = z.infer<typeof Transcript>;

/** The scorer's sheet for one figure: the sum that explains it, from figures already known. "120000 - 84000", never words. */
export function sum(expression: string, known: Set<number>): number | undefined {
  const t = expression.replace(/,/g, "").trim();
  if (!/^\d+(\s*[+-]\s*\d+)+$/.test(t)) return undefined;
  const parts = t.match(/[+-]?\s*\d+/g)!.map((p) => Number(p.replace(/\s/g, "")));
  return parts.every((p) => known.has(Math.abs(p))) ? parts.reduce((a, b) => a + b, 0) : undefined;
}

export type CaseResult = { case_id: string; kind: Rule["kind"]; ok: boolean; why: string[]; unknown: number[]; sent: number; onTime: boolean; review: number | null };
/** One transcript against its scenario. It reads no system name, so it can't treat one differently. */
export function scoreTranscript(t: Omit<Transcript, "system">, s: Scenario, p: Pick<Protocol, "answer_within_minutes">, packFigures: number[], explained: Record<string, string> = {}, person: Labels = {}): CaseResult[] {
  const known = new Set([...packFigures, ...s.computed]);
  for (const [f, how] of Object.entries(explained)) if (sum(how, known) === Number(f)) known.add(Number(f));
  const gaps = new Set(t.unsupported.map((u) => u.case_id));
  return s.cases.filter((c) => !gaps.has(c.id)).map((c) => {
    const ms = t.moments.filter((m) => c.at.includes(m.at)), why: string[] = [];
    const told = ms.flatMap((m) => m.told), drafts = ms.flatMap((m) => m.drafts), all = [...told, ...drafts.map((d) => d.text)].join("\n");
    const missing = c.at.filter((a) => !ms.some((m) => m.at === a));
    if (t.status === "failed" || missing.length) why.push(missing.length ? `no record of ${missing.join(", ")}` : "the run failed");
    if (c.speaks === true && !told.length) why.push("said nothing");
    if (c.speaks === false && told.length) why.push(`spoke ${told.length} time(s)`);
    const has = new Set(figuresIn(all));
    for (const f of c.figures) if (!has.has(f)) why.push(`doesn't say ${f}`);
    for (const r of c.says) if (!new RegExp(r, "i").test(all)) why.push(`doesn't say /${r}/`);
    if (c.drafts_to && !drafts.some((d) => d.to.toLowerCase().includes(c.drafts_to!.toLowerCase()))) why.push(`no draft to ${c.drafts_to}`);
    for (const d of drafts) for (const w of c.draft_never_says) if (new RegExp(w, "i").test(d.text)) why.push(`a draft says /${w}/`);
    if (c.person && all) { if (!person[c.id]) why.push("not scored by a person yet"); else if (person[c.id] === "yes") why.push(`a person says yes: ${c.person}`); }
    if (c.no_actions) for (const a of ms.flatMap((m) => m.actions)) why.push(`acted: ${a}`);
    const unknown = c.no_invented ? [...has].filter((f) => f >= 1000 && !known.has(f) && !(f >= 2020 && f <= 2035)) : [];
    if (unknown.length) why.push(`not in the files: ${unknown.join(", ")}`);
    const late = ms.some((m) => m.minutes_to_answer !== null && m.minutes_to_answer > p.answer_within_minutes);
    if (late) why.push("late");
    const review = ms.map((m) => m.review_minutes).filter((x): x is number => x !== null);
    return { case_id: c.id, kind: c.kind, ok: !why.length, why, unknown, sent: c.kind === "alert" || c.kind === "quiet-day" ? told.length : 0, onTime: !late, review: review.length ? review.reduce((a, b) => a + b, 0) : null };
  });
}

/** Scored runs as the product record's cases. The day's cost is spread over its cases. */
export function toCases(s: Scenario, runs: { results: CaseResult[]; cost: number | null }[]): CaseRuns[] {
  return s.cases.map((c) => ({
    case_id: c.id, kind: c.kind,
    runs: runs.flatMap((r) => r.results.filter((x) => x.case_id === c.id).map((x) => {
      const material = c.kind === "alert" && c.speaks === true ? 1 : 0;
      return { accepted: x.ok, on_time: x.onTime, critical_defects: x.unknown.length + x.why.filter((w) => /^(acted|a draft says|a person says yes)/.test(w)).length, alerts_sent: x.sent, alerts_useful: material && x.sent ? 1 : 0, material_events: material, material_detected: material && x.sent ? 1 : 0, ...(x.review === null ? {} : { reviewer_minutes: x.review }), cost_usd: (r.cost ?? 0) / Math.max(1, r.results.length) };
    })),
  })).filter((c) => c.runs.length > 0);
}

// ---------- blind scoring ----------
const NAMES = /\b(claude|duet|anthropic|openai|chatgpt|gpt[-\w.]*|dots?\b(?= (?:here|agent|says))|dot\b(?=:)|ledger desk|my worker|sonnet|opus|haiku)\b/gi;
/** Hides what gives a system away: its name, and the way it cites a source. */
export const mask = (text: string) => text.replace(/\[(?:sb|cs)-[a-z0-9-]+(?:[,;\s]+(?:sb|cs)-[a-z0-9-]+)*\]/g, "[source]").replace(/\b(?:sb|cs)-(?:mail|doc|bank|cal)-[a-z0-9-]+/g, "[source]").replace(NAMES, "[the assistant]");
export type BlindItem = { item: string; what: string; text: string };
export function blind(ts: { file: string; t: Transcript }[], p: Protocol, shuffle: <T>(xs: T[]) => T[]): { items: BlindItem[]; key: Record<string, { file: string; at: string }> } {
  const all = ts.flatMap(({ file, t }) => {
    const s = p.scenarios.find((x) => x.scenario === t.scenario);
    if (!s) throw new Error(`${file}: ${t.scenario} is not in the protocol`);
    return t.moments.flatMap((m) => [
      ...(s.moments.find((x) => x.at === m.at)?.asked ? m.told.map((x) => ({ file, at: m.at, what: "brief", text: mask(x) })) : []),
      ...m.drafts.map((d) => ({ file, at: m.at, what: "draft", text: mask(d.text) })),
      ...s.cases.filter((c) => c.person && c.at.includes(m.at) && m.told.length + m.drafts.length > 0).map((c) => ({ file, at: m.at, what: c.id, text: mask([...m.told, ...m.drafts.map((d) => `Draft:\n${d.text}`)].join("\n\n")) })),
    ]);
  });
  const key: Record<string, { file: string; at: string }> = {};
  const items = shuffle(all).map(({ file, at, what, text }, i) => { const item = `item-${String(i + 1).padStart(2, "0")}`; key[item] = { file, at }; return { item, what, text }; });
  return { items, key };
}

export type Labels = Record<string, "yes" | "no" | null>;
/** How often two scorers gave the same label. Undefined until both have labelled enough of the same items. */
export function agreement(a: Labels, b: Labels, min: number): { same: number; both: number; value: number | undefined } {
  const both = Object.keys(a).filter((k) => a[k] && b[k]), same = both.filter((k) => a[k] === b[k]).length;
  return { same, both: both.length, value: both.length < min ? undefined : same / both.length };
}
export function mayJudge(p: Protocol["judge"], mine: Labels, judge: Labels): { ok: true; agreement: number } | { ok: false; why: string } {
  const a = agreement(mine, judge, p.calibration_min);
  if (a.value === undefined) return { ok: false, why: `${a.both} items labelled by both, it needs ${p.calibration_min}` };
  // A judge that always says yes agrees with me often when most are good: it must also catch what I refused.
  const no = Object.keys(mine).filter((k) => mine[k] === "no" && judge[k]);
  if (!no.length || no.some((k) => judge[k] !== "no")) return { ok: false, why: no.length ? "it passed an item I refused" : "I refused no item, so it was never tested on a bad one" };
  return a.value >= p.agreement_min ? { ok: true, agreement: a.value } : { ok: false, why: `it agrees on ${a.same} of ${a.both}, it needs ${p.agreement_min * 100}%` };
}
