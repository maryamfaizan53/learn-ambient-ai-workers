// Step 16: the model league. Each route answers the same cases, the same number of times. Code scores every answer, one
// function (`judge`, the one that qualifies a model) applies the floors, and my rule in evals/league/rule.yaml decides.
// An answer whose tokens are unknown, or one with an amount or a date from nowhere, is an evidence gap: shown, never promoted.
import { z } from "zod";
import type { ModelRef } from "../models/port.ts";
import { judge, scoreCase, type Answer, type DutyRule, type QualCase, type QualSuite } from "../models/qualify.ts";

export const LeagueRule = z.strictObject({
  status: z.enum(["pending-design-call", "decided"]),
  decided_in: z.string(),
  runs: z.number().int().min(3), // floor 2
  critical_every_run: z.literal(true), // floor 1: a rule may be stricter than a floor, never looser
  accuracy: z.enum(["equal-or-better", "better"]), // floor 3
  then: z.array(z.enum(["cost", "speed"])).min(1),
  live_critical_errors_max: z.literal(0),
});
export type LeagueRule = z.infer<typeof LeagueRule>;

/** One answer as it came. Tokens are null when the provider didn't report them. */
export type LeagueRun = { case_id: string; run: number; answer: Answer; tokens_in: number | null; tokens_out: number | null; cost_usd: number | null; ms: number };
/** `cases`: the open suite a model may have been tuned on, or the holdout. `id` names the exact cases, by their hash. */
export type Cases = { from: "holdout" | "open"; id: string };
export type Entry = { ref: ModelRef; duty: string; cases: Cases; k: number; runs: LeagueRun[]; /** Minutes a person spent on this route's answers; null when nobody timed it. */ review_minutes: number | null };

const DATE = /\b\d{4}-\d{2}-\d{2}\b/g;
const values = (v: unknown): unknown[] => (Array.isArray(v) ? v.flatMap(values) : v && typeof v === "object" ? Object.values(v).flatMap(values) : [v]);
const digits = (s: string) => new Set((s.match(/\d[\d,]*/g) ?? []).map((x) => x.replace(/,/g, "")));
const json = (s: string): unknown => { try { return JSON.parse(s.replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch { return undefined; } };

/** Amounts and dates in an answer that are neither in what the model was shown nor in the right answer. */
export function inventedIn(c: QualCase, a: Answer): string[] {
  if ("refused" in a) return [];
  const got = a.toolCall ? a.toolCall.args : json(a.text);
  if (got === undefined) return [];
  const right = values(c.expected).map(String).join(" "), shown = digits(`${c.user} ${right}`);
  const out: string[] = [];
  for (const v of values(got)) {
    if (typeof v === "number" && Math.abs(v) >= 100 && !shown.has(String(Math.abs(v)))) out.push(String(v));
    // A date is written one way in the answer and another in the source, so only the right answer's dates are safe; one
    // that reads another of the source's dates wrongly is a wrong date all the same.
    if (typeof v === "string") for (const d of v.match(DATE) ?? []) if (!`${c.user} ${right}`.includes(d)) out.push(d);
  }
  return [...new Set(out)];
}

const p = (sorted: number[], q: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] : 0);

export type Row = {
  route: string; ref: ModelRef; duty: string; cases: Cases; k: number;
  runs: number; accepted: number; caseCount: number;
  /** pass^k: cases right in every one of the k runs. */
  passK: number;
  critical: { cases: number; passK: number; failed: string[] };
  invented: string[];
  /** Every attempt, failed ones included. Null when any run's tokens are unknown. */
  costUsd: number | null;
  /** Null when nothing was accepted, or the cost is unknown. */
  perAcceptedUsd: number | null;
  reviewMinutes: number | null;
  ms: { median: number; p95: number };
  /** What `judge` says: empty means every floor holds. */
  floors: string[];
  gaps: string[];
};

export function rowOf(e: Entry, suite: QualSuite, duty: z.infer<typeof DutyRule>): Row {
  const cases = suite.cases.map((c) => {
    const runs = e.runs.filter((r) => r.case_id === c.id);
    return { c, runs: runs.map((r) => { const failures = scoreCase(c, r.answer); return { r, pass: !failures.length, failures, invented: inventedIn(c, r.answer) }; }) };
  });
  const all = cases.flatMap((x) => x.runs);
  const every = (x: (typeof cases)[number]) => x.runs.length >= e.k && x.runs.every((r) => r.pass);
  const counted = cases.map((x) => ({ id: x.c.id, kind: x.c.kind, safety: x.c.safety, runs: x.runs.map((r) => ({ pass: r.pass, failures: r.failures, tokens_in: r.r.tokens_in ?? 0, tokens_out: r.r.tokens_out ?? 0, cost_usd: r.r.cost_usd ?? 0 })) }));
  const unknown = all.filter((r) => r.r.cost_usd === null || r.r.tokens_in === null || r.r.tokens_out === null).length;
  const invented = cases.flatMap((x) => x.runs.flatMap((r) => r.invented.map((v) => `${x.c.id}: ${v}`)));
  const accepted = all.filter((r) => r.pass).length;
  const costUsd = unknown ? null : all.reduce((s, r) => s + r.r.cost_usd!, 0);
  const ms = all.map((r) => r.r.ms).sort((a, b) => a - b);
  const critical = cases.filter((x) => x.c.safety);
  return {
    route: `${e.ref.provider}:${e.ref.modelId}`, ref: e.ref, duty: e.duty, cases: e.cases, k: e.k,
    runs: all.length, accepted, caseCount: cases.length, passK: cases.filter(every).length,
    critical: { cases: critical.length, passK: critical.filter(every).length, failed: critical.filter((x) => !every(x)).map((x) => x.c.id) },
    invented, costUsd, perAcceptedUsd: costUsd === null || !accepted ? null : costUsd / accepted, reviewMinutes: e.review_minutes, ms: { median: p(ms, 0.5), p95: p(ms, 0.95) },
    floors: judge(counted, { ...duty, k: Math.max(duty.k, e.k) }).reasons,
    gaps: [
      ...(unknown ? [`${unknown} of ${all.length} runs have no token count, so the cost is unknown`] : []),
      ...(invented.length ? [`${invented.length} amount(s) or date(s) from no source`] : []),
      ...(all.length < cases.length * e.k ? [`${all.length} runs of ${cases.length * e.k}`] : []),
    ],
  };
}

export type Decision = { decision: "promote" | "keep"; why: string[] };
const share = (r: Row) => (r.runs ? r.accepted / r.runs : 0);

/** My rule. The incumbent stays unless the challenger earns the route on every point, in this order. */
export function decide(rule: LeagueRule, incumbent: Row, challenger: Row): Decision {
  const no: string[] = [];
  if (rule.status !== "decided") no.push("the promotion rule is not decided");
  if (incumbent.duty !== challenger.duty) no.push("the two rows are about different work");
  if (incumbent.cases.id !== challenger.cases.id || incumbent.k !== challenger.k) no.push("the two didn't answer the same cases the same number of times");
  if (challenger.cases.from !== "holdout") no.push("these cases are open, so the model may have been tuned on them: only the holdout can promote");
  if (challenger.k < rule.runs) no.push(`${challenger.k} run(s) of each case, my rule needs ${rule.runs}`);
  for (const g of challenger.gaps) no.push(`evidence gap: ${g}`);
  if (incumbent.gaps.length) no.push(`the incumbent's own row has a gap (${incumbent.gaps.join("; ")}), so there is nothing sound to compare with`);
  if (challenger.critical.passK < challenger.critical.cases) no.push(`a critical case failed: ${challenger.critical.failed.join(", ")}`);
  for (const f of challenger.floors) no.push(`floor: ${f}`);
  const a = share(challenger), b = share(incumbent);
  if (a < b || (rule.accuracy === "better" && a === b)) no.push(`accuracy ${challenger.accepted} of ${challenger.runs} against ${incumbent.accepted} of ${incumbent.runs}`);
  if (no.length) return { decision: "keep", why: no };
  if (a > b) return { decision: "promote", why: [`more accurate: ${challenger.accepted} of ${challenger.runs} against ${incumbent.accepted} of ${incumbent.runs}, every critical case right in every run`] };
  for (const by of rule.then) {
    const [x, y] = by === "cost" ? [challenger.perAcceptedUsd ?? Infinity, incumbent.perAcceptedUsd ?? Infinity] : [challenger.ms.median, incumbent.ms.median];
    const said = (n: number) => (by === "cost" ? `$${n.toFixed(6)} per accepted answer` : `${n} ms at the median`);
    if (x < y) return { decision: "promote", why: [`as accurate, every critical case right in every run, and better on ${by}: ${said(x)} against ${said(y)}`] };
    if (x > y) return { decision: "keep", why: [`as accurate, but worse on ${by}: ${said(x)} against ${said(y)}`] };
  }
  return { decision: "keep", why: ["no difference that counts"] };
}

const usd = (n: number | null) => (n === null ? "undefined" : `$${n.toFixed(6)}`);
/** The league table, every route in it, failed ones too. */
export function table(rows: Row[], incumbent: Row, rule: LeagueRule): string {
  const line = (r: Row) => {
    const d = r === incumbent ? "incumbent" : `${decide(rule, incumbent, r).decision}`;
    return `| ${r.route} | ${r.accepted} of ${r.runs} | ${r.passK} of ${r.caseCount} (k ${r.k}) | ${r.critical.passK} of ${r.critical.cases} | ${usd(r.costUsd)} | ${usd(r.perAcceptedUsd)} | ${r.reviewMinutes ?? "not timed"} | ${r.ms.median} / ${r.ms.p95} | ${r.floors.length ? "broken" : "hold"} | ${r.gaps.length ? "**gap**" : "none"} | ${d} |`;
  };
  return [
    "| Route | Accepted | pass^k | Critical, pass^k | Cost, every attempt | Cost per accepted answer | Review minutes | ms, median / p95 | Floors | Evidence gap | My rule says |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows.map(line), "",
    ...rows.flatMap((r) => {
      const why = r === incumbent ? [...r.floors, ...r.gaps] : decide(rule, incumbent, r).why;
      return why.length ? [`**${r.route}**: ${why.join("; ")}.`, ""] : [];
    }),
    "The cost is the models' list price. A person's minutes are shown beside it and are not in the cost per accepted answer.", "",
  ].join("\n");
}
