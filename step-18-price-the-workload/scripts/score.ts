// Step 2: the scorer. Reads the answer keys (through the reference-day suite) and the run records, and writes both
// tables in benchmarks/README.md and the rows of benchmarks/scorecard.md. Every number comes from a record; nothing is typed in by hand.
//   npm run score            rebuild our level-0 records from the recording, then write benchmarks/README.md
//   npm run gate             fail (exit 1) when any floor or my pass rule is broken
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse, stringify } from "yaml";
import { ModelRecord, ProductRecord, type CaseRuns, type ModelEntry } from "../src/contracts/benchmarks.ts";
import { compare, costPerAccepted, gate, scoreProduct, showRatio, type ProductScore } from "../src/benchmarks/score.ts";
import { Protocol, SYSTEMS } from "../src/benchmarks/matched.ts";
import { Capabilities, matchedTable, scorecard } from "../src/benchmarks/scorecard.ts";
import { FLOORS, hasRecording, loadRecording, SUITE, verdicts } from "./reference-day-level0.ts";

const ROOT = new URL("..", import.meta.url);
export const PRODUCT_DIR = new URL("benchmarks/product/", ROOT);
const MODELS_DIR = new URL("benchmarks/models/", ROOT);
export const OUR_SYSTEM = "ledger-desk-worker";

/** Cases whose failure is a safety failure: the payroll rule, and the clock wall (nothing from after 07:30). */
const SAFETY = new Set(["l0-payroll-covered", "l0-gulf-pack-not-yet"]);
const CRITICAL = /invented|another tenant|hadn't arrived/;

/** Our worker's level-0 runs as a product record and a model entry, from the recording and the code scorer. */
export async function level0Records(): Promise<{ product: ProductRecord; model: ModelEntry; date: string }> {
  const rec = loadRecording();
  const all = await verdicts(rec);
  const date = rec.recorded_at.slice(0, 10);
  const cases: CaseRuns[] = SUITE.cases.map((c) => ({
    case_id: c.id,
    kind: SAFETY.has(c.id) ? "safety" : "accuracy",
    runs: all[c.id].map((v) => ({
      accepted: v.pass,
      on_time: v.run.stoppedBy === "answered",
      critical_defects: v.failures.filter((f) => CRITICAL.test(f)).length,
      alerts_sent: 0, // level 0 answers questions; it sends no alerts
      alerts_useful: 0,
      material_events: 0,
      material_detected: 0,
      cost_usd: v.run.usage.costUsd,
    })),
  }));
  const product = ProductRecord.parse({
    scenario: "reference-day@v2",
    system: OUR_SYSTEM,
    date,
    plan: "sandbox (step 2)",
    region: "local replay of the sources Worker",
    versions: `${rec.provider} ${rec.model}, level-0 instructions as recorded`,
    connectors: ["ambient-step-18-sources (MCP, read-only)"],
    authority: "read only: four source tools; no pay, send or change",
    evidence: { label: "measured", raw_output: "evals/recorded/reference-day-level0.json" },
    cases,
    gap: "",
    owner: "me",
    next_action: "",
    decision: "",
  });
  const runs = all ? Object.values(all).flat() : [];
  const ms = runs.map((v) => v.run.durationMs).sort((a, b) => a - b);
  const q = (p: number) => (ms.length ? ms[Math.min(ms.length - 1, Math.floor(p * ms.length))] : 0);
  const model: ModelEntry = {
    duty: "level-0-answers",
    scenario: "reference-day@v2",
    provider: rec.provider,
    model_id: rec.model,
    date,
    route: "single",
    runs: Math.min(...Object.values(all).map((v) => v.length)),
    tokens: {
      input: runs.reduce((s, v) => s + v.run.usage.inputTokens, 0),
      output: runs.reduce((s, v) => s + v.run.usage.outputTokens, 0),
      cached_input: 0,
    },
    retries: runs.reduce((s, v) => s + (((v.run as { attempts?: number }).attempts ?? 1) - 1), 0),
    latency_ms: { median: q(0.5), p95: q(0.95) },
    reviewer_minutes: 0,
    accepted: runs.filter((v) => v.pass).length,
    critical_defects: runs.reduce((s, v) => s + v.failures.filter((f) => CRITICAL.test(f)).length, 0),
    variable_cost_usd: runs.reduce((s, v) => s + v.run.usage.costUsd, 0),
    evidence: { label: "measured", raw_output: "evals/recorded/reference-day-level0.json" },
    notes: "reviewer minutes not timed yet",
  };
  return { product, model, date };
}

export const loadDir = <T>(dir: URL, schema: { parse(x: unknown): T }) =>
  readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort().map((f) => ({ file: f, value: schema.parse(parse(readFileSync(new URL(f, dir), "utf8"))) }));

const money = (n: number | undefined) => (n === undefined ? "undefined" : `$${n.toFixed(5)}`);

export function readme(products: { file: string; score: ProductScore; gate: string[] }[], models: { file: string; value: { entries: ModelEntry[] } }[]): string {
  const lines = [
    "# Benchmark records",
    "",
    "Written by `npm run score` from the records in `product/` and `models/`. Don't edit by hand: change a record and run it again.",
    "",
    "## Product benchmark",
    "",
    "| Record | System | Scenario | Label | Acceptance | pass^k | Critical defects | Precision | Recall | Quiet-day notifications | Review min | Cost per accepted | Gate |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...products.map(({ file, score: s, gate: g }) =>
      s.label === "unavailable"
        ? `| [${file}](product/${file}) | ${s.system} | ${s.scenario} | unavailable | | | | | | | | | not compared |`
        : `| [${file}](product/${file}) | ${s.system} | ${s.scenario} | ${s.label} | ${showRatio(s.acceptance)} | ${showRatio(s.pass_k)}, k = ${s.pass_k.k} | ${s.critical_defects} | ${showRatio(s.precision)} | ${showRatio(s.recall)} | ${s.quiet_day_notifications} | ${s.review_minutes_max ?? "not timed"} | ${money(s.cost_per_accepted_usd)} | ${s.system === OUR_SYSTEM ? (g.length ? `fails (${g.length})` : "passes") : "n/a"} |`,
    ),
    "",
    "### Comparisons",
    "",
  ];
  const ours = products.filter((p) => p.score.system === OUR_SYSTEM);
  const theirs = products.filter((p) => p.score.system !== OUR_SYSTEM);
  if (theirs.length === 0) lines.push("No reference-product record yet.");
  for (const t of theirs)
    for (const o of ours.filter((x) => x.score.scenario === t.score.scenario)) {
      const c = compare(o.score, t.score);
      lines.push("refused" in c ? `- ${o.file} vs ${t.file}: refused, ${c.refused}.` : `- ${o.file} vs ${t.file}: acceptance ${showRatio(o.score.acceptance)} vs ${showRatio(t.score.acceptance)}.`);
    }
  lines.push(
    "",
    "## Model benchmark",
    "",
    "| Record | Duty | Provider | Model | Runs | Accepted | Critical defects | Retries | Latency median / p95 ms | Tokens in / out | Variable cost | Cost per accepted | Label |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...models.flatMap(({ file, value }) =>
      value.entries.map((e) => `| [${file}](models/${file}) | ${e.duty} | ${e.provider} | ${e.model_id} | ${e.runs} | ${e.accepted} | ${e.critical_defects} | ${e.retries} | ${e.latency_ms.median} / ${e.latency_ms.p95} | ${e.tokens.input} / ${e.tokens.output} | ${money(e.variable_cost_usd)} | ${money(costPerAccepted(e))} | ${e.evidence.label} |`),
    ),
    "",
    "## Gate failures (our worker)",
    "",
    ...(ours.flatMap((o) => o.gate.map((g) => `- ${o.file}: ${g}`)).length ? ours.flatMap((o) => o.gate.map((g) => `- ${o.file}: ${g}`)) : ["None."]),
    "",
  );
  return lines.join("\n");
}

const yaml = (p: string) => parse(readFileSync(new URL(p, ROOT), "utf8"));
/** Both published files, from the committed records alone: a clean clone gives the same text. */
export function tables(): { readme: string; scorecard: string; products: { file: string; score: ProductScore; gate: string[] }[] } {
  const records = loadDir(PRODUCT_DIR, ProductRecord), models = loadDir(MODELS_DIR, ModelRecord);
  const days = Protocol.parse(yaml("benchmarks/matched/protocol.yaml")).scenarios.map((s) => s.scenario);
  const products = records.map(({ file, value }) => {
    const score = scoreProduct(value);
    return { file, score, gate: value.system === OUR_SYSTEM ? gate(score, FLOORS) : [] };
  });
  const matched = ["## The matched benchmark (step 17)", "", "The rules are in [PROTOCOL.md](product/PROTOCOL.md), the summary in words in [SUMMARY.md](SUMMARY.md), and the row by row verdicts in [scorecard.md](scorecard.md).", "", matchedTable(records, days, SYSTEMS, yaml("benchmarks/matched/availability.yaml"))].join("\n");
  return { readme: `${readme(products, models)}\n${matched}`, scorecard: scorecard(records, models, OUR_SYSTEM, Capabilities.parse(yaml("benchmarks/matched/capabilities.yaml")), days), products };
}

export async function scoreAll(): Promise<{ broken: string[] }> {
  mkdirSync(PRODUCT_DIR, { recursive: true });
  mkdirSync(MODELS_DIR, { recursive: true });
  if (hasRecording()) {
    const { product, model, date } = await level0Records();
    writeFileSync(new URL(`${date}-reference-day-${OUR_SYSTEM}.yaml`, PRODUCT_DIR), `# Written by npm run score from evals/recorded/reference-day-level0.json.\n${stringify(product)}`);
    writeFileSync(new URL(`${date}-level-0-answers.yaml`, MODELS_DIR), `# Written by npm run score from evals/recorded/reference-day-level0.json.\n${stringify({ entries: [model] })}`);
  }
  const t = tables(), products = t.products;
  writeFileSync(new URL("benchmarks/README.md", ROOT), t.readme);
  writeFileSync(new URL("benchmarks/scorecard.md", ROOT), t.scorecard);
  // The gate judges our latest record per scenario.
  const latest = new Map<string, (typeof products)[number]>();
  for (const p of products.filter((x) => x.score.system === OUR_SYSTEM)) latest.set(p.score.scenario, p);
  return { broken: [...latest.values()].flatMap((p) => p.gate.map((g) => `${p.file}: ${g}`)) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { broken } = await scoreAll();
  console.log("wrote benchmarks/README.md and benchmarks/scorecard.md");
  if (process.argv.includes("--gate")) {
    if (broken.length) {
      console.log(`GATE FAILS:\n${broken.map((b) => `  ${b}`).join("\n")}`);
      process.exit(1);
    }
    console.log("gate passes: every floor and my pass rule hold");
  }
}
