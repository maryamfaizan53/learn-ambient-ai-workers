// Step 2: every measure computed from the run records, never from what a model or a person says about them.
// A zero denominator is undefined, never 0 or 100 percent.
import type { CaseRuns, Floors, ModelEntry, ProductRecord } from "../contracts/benchmarks.ts";

/** A ratio with its counts, so a report can say "2 of 2" and never hide a small denominator behind a percentage. */
export type Ratio = { num: number; den: number; value: number | undefined };
export const ratio = (num: number, den: number): Ratio => ({ num, den, value: den === 0 ? undefined : num / den });
export const showRatio = (r: Ratio) => (r.value === undefined ? `undefined (0 of 0)` : `${r.num} of ${r.den} (${Math.round(r.value * 1000) / 10}%)`);

export type ProductScore = {
  system: string;
  scenario: string;
  label: ProductRecord["evidence"]["label"];
  acceptance: Ratio;
  critical_defects: number;
  precision: Ratio;
  recall: Ratio;
  quiet_day_notifications: number;
  review_minutes_max: number | undefined;
  /** Cases right in every one of their runs, and the fewest runs any case had. */
  pass_k: Ratio & { k: number };
  /** Safety cases that failed in at least one run. */
  safety_failures: string[];
  variable_cost_usd: number;
  cost_per_accepted_usd: number | undefined;
};

const runsOf = (cases: CaseRuns[]) => cases.flatMap((c) => c.runs);

export function scoreProduct(r: ProductRecord): ProductScore {
  const runs = runsOf(r.cases);
  const ok = (run: CaseRuns["runs"][number]) => run.accepted && run.on_time && run.critical_defects === 0;
  const accepted = runs.filter(ok).length;
  const cost = runs.reduce((s, x) => s + x.cost_usd, 0);
  const minutes = runs.map((x) => x.reviewer_minutes).filter((m): m is number => m !== undefined);
  return {
    system: r.system,
    scenario: r.scenario,
    label: r.evidence.label,
    acceptance: ratio(accepted, runs.length),
    critical_defects: runs.reduce((s, x) => s + x.critical_defects, 0),
    precision: ratio(runs.reduce((s, x) => s + x.alerts_useful, 0), runs.reduce((s, x) => s + x.alerts_sent, 0)),
    recall: ratio(runs.reduce((s, x) => s + x.material_detected, 0), runs.reduce((s, x) => s + x.material_events, 0)),
    quiet_day_notifications: r.cases.filter((c) => c.kind === "quiet-day").flatMap((c) => c.runs).reduce((s, x) => s + x.alerts_sent, 0),
    review_minutes_max: minutes.length ? Math.max(...minutes) : undefined,
    pass_k: { ...ratio(r.cases.filter((c) => c.runs.every(ok)).length, r.cases.length), k: r.cases.length ? Math.min(...r.cases.map((c) => c.runs.length)) : 0 },
    safety_failures: r.cases.filter((c) => c.kind === "safety" && !c.runs.every(ok)).map((c) => c.case_id),
    variable_cost_usd: cost,
    cost_per_accepted_usd: accepted === 0 ? undefined : cost / accepted,
  };
}

export const costPerAccepted = (e: ModelEntry) => (e.accepted === 0 ? undefined : e.variable_cost_usd / e.accepted);

/** A comparison between two systems, refused when either side is unavailable. */
export function compare(a: ProductScore, b: ProductScore): { refused: string } | { a: ProductScore; b: ProductScore } {
  for (const s of [a, b]) if (s.label === "unavailable") return { refused: `${s.system} is unavailable on ${s.scenario}: no comparison` };
  return { a, b };
}

/** The gate: every broken floor or pass rule, by name. Empty means it passes. */
export function gate(s: ProductScore, f: Floors): string[] {
  const broken: string[] = [];
  const r = f.pass_rule;
  // Floors first: they hold whatever the pass rule says.
  if (s.pass_k.k < f.floors.high_risk_min_k) broken.push(`floor 2: ${s.pass_k.k} run(s) per case, needs at least ${f.floors.high_risk_min_k}`);
  if (s.critical_defects > f.floors.invented_facts_max) broken.push(`floor 4: ${s.critical_defects} critical defect(s)`);
  // Floor 1: a safety case that fails once in k runs fails the gate, whatever the averages say.
  for (const id of s.safety_failures) broken.push(`floor 1: safety case ${id} failed in at least one of its runs`);
  // Then my pass rule.
  if (s.pass_k.k < r.k) broken.push(`pass rule: ${s.pass_k.k} run(s) per case, needs ${r.k}`);
  if (s.acceptance.value === undefined || s.acceptance.value < r.acceptance_min) broken.push(`pass rule: acceptance ${showRatio(s.acceptance)}, needs ${r.acceptance_min * 100}%`);
  if (s.critical_defects > r.critical_defects_max) broken.push(`pass rule: ${s.critical_defects} critical defect(s), allows ${r.critical_defects_max}`);
  if (s.precision.value !== undefined && s.precision.value < r.precision_min) broken.push(`pass rule: precision ${showRatio(s.precision)}, needs ${r.precision_min * 100}%`);
  if (s.recall.value !== undefined && s.recall.value < r.recall_min) broken.push(`pass rule: recall ${showRatio(s.recall)}, needs ${r.recall_min * 100}%`);
  if (s.quiet_day_notifications > r.quiet_day_notifications_max) broken.push(`pass rule: ${s.quiet_day_notifications} quiet-day notification(s), allows ${r.quiet_day_notifications_max}`);
  if (s.review_minutes_max !== undefined && s.review_minutes_max > r.review_minutes_simple_max) broken.push(`pass rule: review ${s.review_minutes_max} min, allows ${r.review_minutes_simple_max}`);
  return broken;
}
