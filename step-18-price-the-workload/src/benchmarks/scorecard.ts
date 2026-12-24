// The meet-or-beat scorecard (docs/meet-or-beat-scorecard.md), written from the benchmark records and from
// benchmarks/matched/capabilities.yaml, where each cell names its file or its page. Started in step 2; from step 17 every
// row has a verdict, and a verdict comes from code: Meets and Beats need matched runs of both sides, Falls short needs
// them too, or a thing my worker plainly doesn't have. Anything else is "Not enough evidence", with what would settle it.
import { z } from "zod";
import type { ModelEntry, ProductRecord } from "../contracts/benchmarks.ts";
import { costPerAccepted, scoreProduct, showRatio } from "./score.ts";

const Cell = z
  .strictObject({ says: z.string().min(1), label: z.enum(["measured", "documented", "unavailable"]), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), at: z.string().optional() })
  .refine((c) => c.label === "unavailable" || !!c.at, { message: "a measured cell names its file and a documented one its page" })
  .refine((c) => c.label !== "documented" || (c.at ?? "").startsWith("https://"), { message: "documented means a page, with its link" });
export type Cell = z.infer<typeof Cell>;
export const Capabilities = z.strictObject({
  rows: z
    .array(
      z.strictObject({
        n: z.number().int().positive(),
        capability: z.string(),
        claude_duet: Cell.optional(),
        openai_dots: Cell.optional(),
        ours: Cell,
        /** Mine has nothing here and the product says it does. The only verdict that needs no matched run. */
        gap: z.boolean().default(false),
        plan: z.string().optional(),
        settles: z.string().optional(),
      }),
    )
    .min(21),
});
export type Capabilities = z.infer<typeof Capabilities>;
export type Verdict = "Beats" | "Meets" | "Falls short" | "Not enough evidence";
type Named<T> = { file: string; value: T };
type Product = Named<ProductRecord>;
type Reference = "claude-duet" | "openai-dots";
const REFERENCES: Reference[] = ["claude-duet", "openai-dots"];

/** Matched records only: the same files, the same scenario, both measured. */
export function matchedPairs(products: Product[], ours: string): { mine: Product; theirs: Product }[] {
  const ok = products.filter((p) => p.value.comparison === "identical-inputs" && p.value.evidence.label === "measured" && p.value.inputs);
  const mines = ok.filter((p) => p.value.system === ours);
  return mines.flatMap((mine) => ok.filter((t) => t.value.system !== ours && t.value.scenario === mine.value.scenario && t.value.inputs === mine.value.inputs).map((theirs) => ({ mine, theirs })));
}

const passes = (c: ProductRecord["cases"][number]) => c.runs.every((r) => r.accepted && r.on_time && r.critical_defects === 0);
/** Compares case by case, so a case one side can't do at all is never counted as a win. */
export function verdictOf(pairs: { mine: ProductRecord; theirs: ProductRecord }[], scenarios: string[], kinds?: string[]): Verdict {
  if (scenarios.length === 0 || !scenarios.every((s) => pairs.some((p) => p.mine.scenario === s))) return "Not enough evidence";
  let mine = 0;
  let theirs = 0;
  let compared = 0;
  for (const p of pairs.filter((x) => scenarios.includes(x.mine.scenario))) {
    for (const c of p.mine.cases.filter((x) => !kinds || kinds.includes(x.kind))) {
      const t = p.theirs.cases.find((x) => x.case_id === c.case_id);
      if (!t) continue;
      compared++;
      if (passes(c) && !passes(t)) mine++;
      if (!passes(c) && passes(t)) theirs++;
    }
  }
  if (compared === 0) return "Not enough evidence";
  // One case that only the product gets right is enough to fall short, whatever else my worker does better.
  if (theirs) return "Falls short";
  return mine ? "Beats" : "Meets";
}

const day = (s: string) => s.replace(/@v\d+$/, "");
const showCell = (x: Cell | undefined) => {
  if (!x) return "Unavailable: no run, and no page checked";
  const link = x.at ? `, [${x.at.startsWith("http") ? "page" : "file"}](${x.at.startsWith("http") ? x.at : `../${x.at}`})` : "";
  return `${x.says} (${x.label}, ${x.date}${link})`;
};

export function scorecard(products: Product[], models: Named<{ entries: ModelEntry[] }>[], ours: string, c: Capabilities, scenarios: string[]): string {
  const pairs = matchedPairs(products, ours);
  const reference = scenarios.filter((s) => s.startsWith("reference-day"));
  const quiet = scenarios.filter((s) => s.startsWith("quiet"));
  const needs: Record<number, { days: string[]; kinds?: string[] }> = { 3: { days: [...reference, ...quiet], kinds: ["alert", "quiet-day"] }, 4: { days: reference } };
  /** Rows 3 and 4 come from the matched runs. Every other row says what a file or a page shows. */
  const fromRuns = (n: number, system: string): string | undefined => {
    const rs = needs[n] ? products.filter((p) => p.value.comparison === "identical-inputs" && p.value.system === system && needs[n].days.includes(p.value.scenario)) : [];
    if (rs.length === 0) return undefined;
    const said = rs.map((r) => {
      const k = scoreProduct(r.value);
      return n === 3 ? `${day(r.value.scenario)}: precision ${showRatio(k.precision)}, recall ${showRatio(k.recall)}` : `${showRatio(k.acceptance)} accepted, k = ${k.pass_k.k}`;
    });
    return `${said.join("; ")} (measured, [${rs[0].value.date}](product/${rs[0].file}))`;
  };
  // The verdict speaks for the first reference product with a full set of matched runs: Duet, then Dots.
  const verdictFor = (n: number): Verdict =>
    REFERENCES.map((s) => verdictOf(pairs.filter((p) => p.theirs.value.system === s).map((p) => ({ mine: p.mine.value, theirs: p.theirs.value })), needs[n]?.days ?? [], needs[n]?.kinds)).find((v) => v !== "Not enough evidence") ?? "Not enough evidence";
  const model = models
    .flatMap((m) => m.value.entries.map((e) => ({ file: m.file, e })))
    .filter((x) => x.e.evidence.label === "measured")
    .sort((a, b) => a.e.date.localeCompare(b.e.date))
    .at(-1);
  const rows = [...c.rows].sort((a, b) => a.n - b.n).map((r) => {
    let mine = fromRuns(r.n, ours) ?? showCell(r.ours);
    if (r.n === 16 && model) {
      const v = costPerAccepted(model.e);
      mine = `${v === undefined ? "undefined" : `$${v.toFixed(5)}`} for one ${model.e.duty} answer: the model only, no review time (measured, ${model.e.date}, [file](models/${model.file}))`;
    }
    const run = verdictFor(r.n);
    const verdict: Verdict = run === "Not enough evidence" && r.gap ? "Falls short" : run;
    const next = verdict === "Falls short" ? (r.plan ?? "") : verdict === "Not enough evidence" ? (r.settles ?? "Matched runs of both sides") : "";
    return { verdict, line: `| ${r.n} | ${r.capability} | ${fromRuns(r.n, "claude-duet") ?? showCell(r.claude_duet)} | ${fromRuns(r.n, "openai-dots") ?? showCell(r.openai_dots)} | ${mine} | ${verdict} | ${next} |` };
  });
  const count = (v: Verdict) => rows.filter((r) => r.verdict === v).length;
  return [
    "# The meet-or-beat scorecard",
    "",
    "Written by `npm run score` from the records and `matched/capabilities.yaml`. Don't edit by hand. What each row compares is in [the scorecard's definition](../../docs/meet-or-beat-scorecard.md).",
    "",
    `Beats ${count("Beats")}, meets ${count("Meets")}, falls short ${count("Falls short")}, not enough evidence ${count("Not enough evidence")}.`,
    "",
    "| # | Capability | Claude Duet | OpenAI Dots | Our worker | Verdict | What would settle it, or the plan |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...rows.map((r) => r.line),
    "",
  ].join("\n");
}

/** Every day against every system. An empty row carries its reason, and a measured one its raw output. */
export function matchedTable(products: Product[], scenarios: string[], systems: readonly string[], why: Record<string, { checked: string; reason: string }>): string {
  const row = (comparison: string, s: string, system: string): string => {
    const p = products
      .filter((x) => x.value.system === system && x.value.scenario === s && x.value.comparison === comparison && x.value.evidence.label === "measured")
      .sort((a, b) => a.value.date.localeCompare(b.value.date))
      .at(-1);
    if (!p) return `| ${s} | ${system} | | | | | | | | | | | Unavailable, ${why[system]?.checked ?? "no date"}: ${why[system]?.reason ?? "no reason written"} |`;
    const k = scoreProduct(p.value);
    const raw = p.value.evidence.label === "measured" ? p.value.evidence.raw_output : "";
    const cost = p.value.cost_known === false ? "unavailable: a flat plan" : k.cost_per_accepted_usd === undefined ? "undefined" : `$${k.cost_per_accepted_usd.toFixed(5)}`;
    const cant = (p.value.unsupported ?? []).map((u) => `${u.case_id}: ${u.why}`).join("; ") || "nothing";
    return `| ${s} | ${system} | ${showRatio(k.acceptance)} | ${showRatio(k.pass_k)}, k = ${k.pass_k.k} | ${k.critical_defects} | ${showRatio(k.precision)} | ${showRatio(k.recall)} | ${p.value.setup_minutes ?? "not timed"} | ${k.review_minutes_max ?? "not timed"} | ${p.value.owner_messages ?? "not counted"} | ${cost} | ${cant} | [raw](${raw.startsWith("https://") ? raw : `../${raw}`})${p.value.raw_opened_by ? `, opened by ${p.value.raw_opened_by}` : ""} |`;
  };
  const table = (comparison: string, title: string) => [
    `### ${title}`,
    "",
    "| Day | System | Accepted | Right in every run | Critical defects | Precision | Recall | Set-up min | Longest review min | Messages from the owner | Cost per accepted | Can't do at all | Raw output |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...scenarios.flatMap((s) => systems.map((system) => row(comparison, s, system))),
    "",
  ];
  return [...table("identical-inputs", "The same files"), ...table("normal-integrations", "Each system's own connectors")].join("\n");
}
