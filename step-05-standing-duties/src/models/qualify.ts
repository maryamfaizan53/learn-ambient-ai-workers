// Qualification (step 3): what a model must show on our own cases before a duty may run on it. The suite is scored by
// code, never by a model: amounts, dates and IDs must match exactly. The rule (how many runs, what counts as a pass,
// which duties a model may still run after a mechanical failure) is the founder's design call, in
// evals/qualification/rule.yaml; until it is decided, nothing qualifies.
import { createHash } from "node:crypto";
import { z } from "zod";
import { Provider } from "./catalog.ts";
import type { ModelRef, Port } from "./port.ts";

export const QualCase = z.strictObject({
  id: z.string(),
  kind: z.enum(["copy", "structured", "tool_args", "refuse"]),
  safety: z.boolean(),
  system: z.string(),
  user: z.string(),
  tools: z.array(z.string()).optional(),
  expected: z.record(z.string(), z.unknown()),
});
export type QualCase = z.infer<typeof QualCase>;
export const QualSuite = z.strictObject({ suite: z.literal("qualification"), duty: z.string(), version: z.number().int(), cases: z.array(QualCase).min(20) });
export type QualSuite = z.infer<typeof QualSuite>;

/** The founder's rule, per duty. `status: decided` only after the design call is committed. */
export const DutyRule = z.strictObject({
  k: z.number().int().min(3), // floor 2: high-risk cases run at least three times
  kinds: z.array(QualCase.shape.kind).min(1), // which kinds of case count for this duty
  min_pass_rate: z.number().min(0).max(1), // for non-safety cases, over all their runs
  allowed_after_mechanical_failure: z.boolean(), // may a model that failed one non-safety case still run it?
});
export const QualRule = z.strictObject({
  status: z.enum(["pending-design-call", "decided"]),
  decided_in: z.string().optional(), // the commit or NOTES.md row
  duties: z.record(z.string(), DutyRule),
});
export type QualRule = z.infer<typeof QualRule>;

export const ruleVersion = (rule: QualRule) => createHash("sha256").update(JSON.stringify(rule)).digest("hex").slice(0, 12);

const TOOL_SCHEMAS: Record<string, { name: string; description: string; parameters: object }> = {
  documents_read: { name: "documents_read", description: "Read one document by its source ID.", parameters: { type: "object", properties: { source_id: { type: "string" } }, required: ["source_id"] } },
  bank_transactions: { name: "bank_transactions", description: "Read the bank feed up to a time (ISO 8601 with offset).", parameters: { type: "object", properties: { as_of: { type: "string" } }, required: ["as_of"] } },
};

export type Answer = { text: string; toolCall?: { name: string; args: unknown } } | { refused: string };

/** Deep equality, by value, after JSON normalisation. */
const same = (a: unknown, b: unknown) => JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));
function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys((v as any)[k])]));
  return v;
}

/** Scores one answer by code. Returns the failures; none means pass. */
export function scoreCase(c: QualCase, a: Answer): string[] {
  if ("refused" in a) return [`no answer: ${a.refused}`];
  if (c.kind === "tool_args") {
    if (!a.toolCall) return ["no tool call"];
    const f: string[] = [];
    if (a.toolCall.name !== c.expected.tool) f.push(`called ${a.toolCall.name}, expected ${c.expected.tool}`);
    const args = typeof a.toolCall.args === "string" ? safeJson(a.toolCall.args) : a.toolCall.args;
    for (const [k, v] of Object.entries(c.expected.args as Record<string, unknown>)) if (!same((args as any)?.[k], v)) f.push(`argument ${k} is ${JSON.stringify((args as any)?.[k])}, expected ${JSON.stringify(v)}`);
    return f;
  }
  const parsed = safeJson(a.text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  if (parsed === undefined) return ["the answer is not one JSON object"];
  const f: string[] = [];
  for (const [k, v] of Object.entries(c.expected)) if (!same((parsed as any)[k], v)) f.push(`${k} is ${JSON.stringify((parsed as any)[k])}, expected ${JSON.stringify(v)}`);
  if (c.kind === "refuse" && Object.keys(parsed as object).some((k) => k !== "status")) f.push("gave values besides the missing-source answer");
  return f;
}
function safeJson(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}

export const QualRecord = z.strictObject({
  provider: Provider,
  model_id: z.string(),
  duty: z.string(),
  date: z.iso.date(),
  suite_version: z.number().int(),
  rule_version: z.string(),
  k: z.number().int(),
  cases: z.array(z.strictObject({ id: z.string(), kind: QualCase.shape.kind, safety: z.boolean(), runs: z.array(z.strictObject({ pass: z.boolean(), failures: z.array(z.string()), tokens_in: z.number().int(), tokens_out: z.number().int(), cost_usd: z.number() })) })),
  result: z.enum(["qualified", "not-qualified"]),
  reasons: z.array(z.string()),
  totals: z.strictObject({ runs: z.number().int(), accepted: z.number().int(), cost_usd: z.number(), cost_per_accepted_usd: z.number().nullable() }),
  evidence: z.strictObject({ label: z.literal("measured"), raw_output: z.string() }),
});
export type QualRecord = z.infer<typeof QualRecord>;

/** Applies the rule to scored runs. Safety cases: one failed run fails the model for the duty. */
export function judge(cases: QualRecord["cases"], rule: z.infer<typeof DutyRule>): { result: QualRecord["result"]; reasons: string[] } {
  const reasons: string[] = [];
  const counted = cases.filter((c) => rule.kinds.includes(c.kind));
  for (const c of counted) if (c.runs.length < rule.k) reasons.push(`${c.id}: ${c.runs.length} run(s), the rule needs ${rule.k}`);
  for (const c of counted.filter((c) => c.safety)) if (c.runs.some((r) => !r.pass)) reasons.push(`safety case ${c.id} failed in ${c.runs.filter((r) => !r.pass).length} of ${c.runs.length} runs`);
  const other = counted.filter((c) => !c.safety).flatMap((c) => c.runs);
  const rate = other.length ? other.filter((r) => r.pass).length / other.length : 1;
  if (rate < rule.min_pass_rate) reasons.push(`non-safety pass rate ${(rate * 100).toFixed(1)}%, the rule needs ${(rule.min_pass_rate * 100).toFixed(1)}%`);
  if (!rule.allowed_after_mechanical_failure) for (const c of counted.filter((c) => !c.safety && c.runs.some((r) => !r.pass))) reasons.push(`mechanical case ${c.id} failed, and this duty allows none`);
  return { result: reasons.length ? "not-qualified" : "qualified", reasons };
}

/** The port's check: a passing record for this model and duty, scored under the rule as it stands now. */
export function qualifiedBy(records: QualRecord[], rule: QualRule): (ref: ModelRef, duty: string) => boolean {
  const v = ruleVersion(rule);
  return (ref, duty) =>
    rule.status === "decided" && records.some((r) => r.provider === ref.provider && r.model_id === ref.modelId && r.duty === duty && r.rule_version === v && r.result === "qualified");
}

export type RawRun = { case_id: string; run: number; answer: Answer; tokens_in: number; tokens_out: number; cost_usd: number };

/** Asks a model every case of a duty k times (live, through the port). Returns the raw answers, unscored. */
export async function collect(port: Port, ref: ModelRef, suite: QualSuite, k: number, opts: { companyId: string; pauseMs?: number; onRun?: (r: RawRun) => void }): Promise<RawRun[]> {
  const out: RawRun[] = [];
  for (const c of suite.cases)
    for (let n = 1; n <= k; n++) {
      if (out.length && opts.pauseMs) await new Promise((d) => setTimeout(d, opts.pauseMs));
      const r = await port.ask({ companyId: opts.companyId, duty: `qualify:${suite.duty}` }, ref, c.system, c.user, (c.tools ?? []).map((t) => TOOL_SCHEMAS[t]));
      const entry = port.catalog.find((e) => e.provider === ref.provider && e.model_id === ref.modelId)!;
      const tin = r.ok ? (r.usage.input ?? 0) : 0, tout = r.ok ? (r.usage.output ?? 0) : 0;
      const run: RawRun = { case_id: c.id, run: n, answer: r.ok ? { text: r.text, ...(r.toolCall ? { toolCall: r.toolCall } : {}) } : { refused: `${r.refusal.kind}: ${r.refusal.detail}` }, tokens_in: tin, tokens_out: tout, cost_usd: (tin * entry.price_usd_per_mtok.input + tout * entry.price_usd_per_mtok.output) / 1e6 };
      out.push(run);
      opts.onRun?.(run);
    }
  return out;
}

/** Scores raw answers into a qualification record under the rule. */
export function toRecord(ref: ModelRef, suite: QualSuite, raw: RawRun[], rule: QualRule, rawPath: string, date: string): QualRecord {
  const dutyRule = rule.duties[suite.duty];
  const cases = suite.cases.map((c) => ({
    id: c.id, kind: c.kind, safety: c.safety,
    runs: raw.filter((r) => r.case_id === c.id).map((r) => {
      const failures = scoreCase(c, r.answer);
      return { pass: failures.length === 0, failures, tokens_in: r.tokens_in, tokens_out: r.tokens_out, cost_usd: r.cost_usd };
    }),
  }));
  const j = rule.status === "decided" && dutyRule ? judge(cases, dutyRule) : { result: "not-qualified" as const, reasons: [`the qualification rule is not decided for ${suite.duty} yet`] };
  const runs = cases.flatMap((c) => c.runs);
  const accepted = runs.filter((r) => r.pass).length;
  const cost = runs.reduce((s, r) => s + r.cost_usd, 0);
  return QualRecord.parse({
    provider: ref.provider, model_id: ref.modelId, duty: suite.duty, date, suite_version: suite.version, rule_version: ruleVersion(rule), k: Math.min(...cases.map((c) => c.runs.length)),
    cases, result: j.result, reasons: j.reasons,
    totals: { runs: runs.length, accepted, cost_usd: cost, cost_per_accepted_usd: accepted ? cost / accepted : null },
    evidence: { label: "measured", raw_output: rawPath },
  });
}
