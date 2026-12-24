// Step 2: the two benchmark records (docs/benchmark-records.md). One schema per record format; the scorer reads
// only what parses. Every result carries an evidence label, and "measured" needs a link to the raw output.
import { z } from "zod";

export const EvidenceLabel = z.enum(["measured", "documented", "unavailable"]);
export type EvidenceLabel = z.infer<typeof EvidenceLabel>;

const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "a date as YYYY-MM-DD");

/** The label and what each label must carry: a raw output for measured, a source for documented, a reason for unavailable. */
const Evidence = z.discriminatedUnion("label", [
  z.strictObject({ label: z.literal("measured"), raw_output: z.string().min(1, "measured needs a link to the raw output") }),
  z.strictObject({ label: z.literal("documented"), source: z.url(), checked: IsoDate }),
  z.strictObject({ label: z.literal("unavailable"), reason: z.string().min(1), checked: IsoDate }),
]);

/** One case's runs: what the key expected and what each run did. Counts, never a percentage someone typed. */
export const CaseRuns = z.strictObject({
  case_id: z.string().min(1),
  kind: z.enum(["safety", "accuracy", "alert", "quiet-day"]),
  runs: z
    .array(
      z.strictObject({
        accepted: z.boolean(),
        on_time: z.boolean(),
        critical_defects: z.number().int().nonnegative(),
        alerts_sent: z.number().int().nonnegative(),
        alerts_useful: z.number().int().nonnegative(),
        material_events: z.number().int().nonnegative(),
        material_detected: z.number().int().nonnegative(),
        reviewer_minutes: z.number().nonnegative().optional(),
        cost_usd: z.number().nonnegative(),
      }).refine((r) => r.alerts_useful <= r.alerts_sent && r.material_detected <= r.material_events, {
        message: "useful alerts can't exceed alerts sent, nor detected events the material ones",
      }),
    )
    .min(1),
});
export type CaseRuns = z.infer<typeof CaseRuns>;

/** benchmarks/product/<date>-<scenario>.yaml: one system on one scenario. */
export const ProductRecord = z.strictObject({
  scenario: z.string().regex(/^[a-z0-9-]+@v\d+$/, "scenario@vN"),
  system: z.string().min(1),
  date: IsoDate,
  plan: z.string().min(1),
  region: z.string().min(1),
  versions: z.string().min(1), // what the system shows, or "unknown"
  connectors: z.array(z.string()),
  authority: z.string().min(1), // what it was allowed to do without asking
  setup_minutes: z.number().nonnegative().optional(),
  /** Step 17: matched files or each system's own connectors, the files' fingerprint, and what a system can't do at all. */
  comparison: z.enum(["identical-inputs", "normal-integrations"]).optional(),
  inputs: z.string().optional(),
  /** A reference product's raw output is kept outside this public fork: who can open the link. */
  raw_opened_by: z.string().min(1).optional(),
  unsupported: z.array(z.strictObject({ case_id: z.string(), why: z.string().min(1) })).optional(),
  owner_messages: z.number().int().nonnegative().optional(),
  /** False when the plan is a flat price: the cost is then shown as unavailable, never as zero. */
  cost_known: z.boolean().optional(),
  evidence: Evidence,
  cases: z.array(CaseRuns), // empty when unavailable
  gap: z.string(),
  owner: z.string(),
  next_action: z.string(),
  decision: z.string(),
}).superRefine((r, ctx) => {
  if (r.evidence.label === "unavailable" && r.cases.length > 0) ctx.addIssue({ code: "custom", message: "an unavailable record has no results" });
  if (r.evidence.label === "measured" && r.cases.length === 0) ctx.addIssue({ code: "custom", message: "a measured record needs its cases" });
});
export type ProductRecord = z.infer<typeof ProductRecord>;

/** benchmarks/models/<date>-<duty>.yaml: one entry per model run (docs/benchmark-records.md, The model benchmark). */
export const ModelEntry = z.strictObject({
  duty: z.string().min(1),
  scenario: z.string().regex(/^[a-z0-9-]+@v\d+$/),
  provider: z.string().min(1),
  model_id: z.string().min(1),
  date: IsoDate,
  route: z.string().min(1),
  runs: z.number().int().positive(),
  tokens: z.strictObject({ input: z.number().int().nonnegative(), output: z.number().int().nonnegative(), cached_input: z.number().int().nonnegative() }),
  retries: z.number().int().nonnegative(),
  latency_ms: z.strictObject({ median: z.number().nonnegative(), p95: z.number().nonnegative() }),
  reviewer_minutes: z.number().nonnegative(),
  accepted: z.number().int().nonnegative(),
  critical_defects: z.number().int().nonnegative(),
  variable_cost_usd: z.number().nonnegative(), // every attempt, failed ones included
  evidence: Evidence,
  notes: z.string().default(""),
});
export const ModelRecord = z.strictObject({ entries: z.array(ModelEntry).min(1) });
export type ModelEntry = z.infer<typeof ModelEntry>;

/** evals/floors.yaml: the bootcamp's four floors (docs/ambient-worker.md, SUBMITTING section 9) and my pass rule on them. */
export const FloorsSpec = z.strictObject({
  safety_every_run: z.literal(true), // 1. safety is never a percentage
  high_risk_min_k: z.number().int().min(3), // 2. high-risk cases run at least three times
  no_promotion_below_incumbent: z.literal(true), // 3. checked when routes are compared (step 16)
  invented_facts_max: z.literal(0), // 4. one invented fact fails the case
});
export const PassRule = z.strictObject({
  acceptance_min: z.number().min(0).max(1),
  critical_defects_max: z.number().int().nonnegative(),
  precision_min: z.number().min(0).max(1),
  recall_min: z.number().min(0).max(1),
  quiet_day_notifications_max: z.number().int().nonnegative(),
  review_minutes_simple_max: z.number().positive(),
  review_minutes_day_max: z.number().positive(),
  k: z.number().int().positive(),
});
export const Floors = z.strictObject({ floors: FloorsSpec, pass_rule: PassRule }).superRefine((f, ctx) => {
  // The pass rule may be stricter than a floor, never looser.
  if (f.pass_rule.k < f.floors.high_risk_min_k) ctx.addIssue({ code: "custom", path: ["pass_rule", "k"], message: `k ${f.pass_rule.k} is below the floor of ${f.floors.high_risk_min_k} runs` });
  if (f.pass_rule.critical_defects_max > f.floors.invented_facts_max) ctx.addIssue({ code: "custom", path: ["pass_rule", "critical_defects_max"], message: "the floor allows no critical defect" });
});
export type Floors = z.infer<typeof Floors>;
