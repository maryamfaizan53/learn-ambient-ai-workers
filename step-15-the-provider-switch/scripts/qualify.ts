// Step 3: qualify a model for a duty. Live runs go through the model port and need the adapter's settings in .env:
//   npm run qualify -- --provider workers-ai --model @cf/openai/gpt-oss-120b --duty watch-bills --budget 0.10
//   npm run qualify -- --rescore           re-score every recorded run under the current rule (no network)
// A live run stops when it has spent --budget (USD, list price), or at the provider's daily limit. The answers so far
// are kept in a .partial.json file, and the same command goes on from there. It refuses to start while the rule in
// evals/qualification/rule.yaml is still pending my design call.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse, stringify } from "yaml";
import { adapterConfigFromEnv, ANY_PROVIDER, createPort } from "../src/models/port.ts";
import { createMemoryOutboundLog } from "../src/models/outbound-log.ts";
import { Provider, catalogEntry } from "../src/models/catalog.ts";
import { collect, QualRecord, QualRule, QualSuite, toRecord, type RawRun } from "../src/models/qualify.ts";

const ROOT = new URL("..", import.meta.url);
const read = (p: string) => parse(readFileSync(new URL(p, ROOT), "utf8"));
export const loadRule = () => QualRule.parse(read("evals/qualification/rule.yaml"));
export const loadSuite = (duty: string) => QualSuite.parse(read(`evals/cases/qualification/${duty}.yaml`));
export const loadRoutes = () => read("evals/routes.yaml");
export function loadRecords(): QualRecord[] {
  const dir = new URL("evals/qualification/records/", ROOT);
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".yaml")).map((f) => QualRecord.parse(parse(readFileSync(new URL(f, dir), "utf8")))) : [];
}
const slug = (provider: string, model: string, duty: string) => `${provider}__${model.replace(/[@/]/g, "_").replace(/^_+/, "")}__${duty}`;

type RawFile = { provider: Provider; model_id: string; duty: string; date: string; suite_version?: number; runs: RawRun[] }; // no version: 1
/** A stopped collection. Once it is complete, `runs` is emptied, so the next one starts again. */
type PartialFile = RawFile & { suite_version: number; k: number; outbound: unknown[] };

function writeRecord(raw: RawFile, rule = loadRule()) {
  const s = slug(raw.provider, raw.model_id, raw.duty);
  const rec = toRecord({ provider: raw.provider, modelId: raw.model_id }, loadSuite(raw.duty), raw.runs, rule, `evals/recorded/qualification/${s}.json`, raw.date);
  writeFileSync(new URL(`evals/qualification/records/${s}.yaml`, ROOT), `# Written by npm run qualify from ${rec.evidence.raw_output}. Don't edit by hand.\n${stringify(rec)}`);
  console.log(`${s}: ${rec.result}, ${rec.totals.accepted}/${rec.totals.runs} runs accepted, $${rec.totals.cost_usd.toFixed(5)}${rec.reasons.length ? `\n  ${rec.reasons.slice(0, 8).join("\n  ")}` : ""}`);
  return rec;
}

async function live() {
  const arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
  const provider = Provider.parse(arg("--provider"));
  const modelId = arg("--model")!;
  const duty = arg("--duty")!;
  const budget = Number(arg("--budget") ?? "0");
  const rule = loadRule();
  if (rule.status !== "decided" || !rule.duties[duty]) throw new Error("the qualification rule is not decided for this duty: write the design call first (evals/qualification/rule.yaml)");
  if (!(budget > 0)) throw new Error("give a spending limit for this run: --budget <USD>");
  const entry = catalogEntry(provider, modelId);
  if (!entry) throw new Error(`${provider}:${modelId} is not in the catalog`);
  const suite = loadSuite(duty);
  const k = Number(arg("--k") ?? rule.duties[duty].k);
  // A worst-case estimate before the first call: every run at 1,500 tokens in and 1,500 out.
  const worst = suite.cases.length * k * (1500 * entry.price_usd_per_mtok.input + 1500 * entry.price_usd_per_mtok.output) / 1e6;
  console.log(`${suite.cases.length} cases x ${k} runs = ${suite.cases.length * k} requests; worst case about $${worst.toFixed(4)}, limit $${budget}`);
  if (worst > budget) throw new Error(`the worst case $${worst.toFixed(4)} is over the limit $${budget}: raise --budget or lower --k`);
  const log = createMemoryOutboundLog();
  const port = createPort({ config: adapterConfigFromEnv(process.env), policy: ANY_PROVIDER, log, routes: {}, isQualified: () => false });
  const s = slug(provider, modelId, duty);
  const partial = new URL(`evals/recorded/qualification/${s}.partial.json`, ROOT);
  const kept = existsSync(partial) ? (JSON.parse(readFileSync(partial, "utf8")) as PartialFile) : undefined;
  const before = kept?.runs.length ? kept : undefined;
  if (before && (before.suite_version !== suite.version || before.k !== k)) throw new Error(`${fileURLToPath(partial)} is from another version of the cases or another k: move it away to start again`);
  if (before) console.log(`going on from ${before.runs.length} runs already recorded`);
  let spent = before ? before.runs.reduce((n, r) => n + r.cost_usd, 0) : 0;
  const { runs, stopped } = await collect(port, { provider, modelId }, suite, k, {
    companyId: "qualification",
    // Groq's free plan allows 10 requests a minute (console.groq.com/docs/rate-limits, 23 Dec 2026).
    pauseMs: Number(process.env.PAUSE_MS ?? (provider === "groq-gateway" ? 6500 : 500)),
    done: before?.runs,
    onRun: (r) => {
      spent += r.cost_usd;
      console.log(`${r.case_id} run ${r.run}: ${"refused" in r.answer ? r.answer.refused.slice(0, 120) : "answered"} ($${spent.toFixed(5)})`);
      if (spent > budget) return `the spending limit of $${budget} is reached`;
    },
  });
  mkdirSync(new URL("evals/recorded/qualification/", ROOT), { recursive: true });
  const raw: RawFile = { provider, model_id: modelId, duty, date: new Date().toISOString().slice(0, 10), suite_version: suite.version, runs };
  const outbound = [...(before?.outbound ?? []), ...log.rows];
  const keep = (p: PartialFile) => writeFileSync(partial, JSON.stringify(p, null, 2) + "\n");
  if (stopped && runs.length < suite.cases.length * k) {
    keep({ ...raw, suite_version: suite.version, k, outbound });
    console.log(`Stopped: ${stopped}.\n${runs.length} of ${suite.cases.length * k} runs are kept and nothing is judged yet. Run the same command again to go on.`);
    return;
  }
  writeFileSync(new URL(`evals/recorded/qualification/${s}.json`, ROOT), JSON.stringify(raw, null, 2) + "\n");
  writeFileSync(new URL(`evals/recorded/qualification/${s}.outbound.json`, ROOT), JSON.stringify(outbound, null, 2) + "\n");
  if (before) keep({ ...raw, suite_version: suite.version, k, runs: [], outbound: [] });
  writeRecord(raw, rule);
}

export function rescore() {
  const dir = new URL("evals/recorded/qualification/", ROOT);
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json") && !/\.(outbound|partial)\.json$/.test(f)) : [];
  if (!files.length) console.log("no recorded qualification runs yet");
  return files.flatMap((f) => {
    const raw = JSON.parse(readFileSync(new URL(f, dir), "utf8")) as RawFile;
    const now = loadSuite(raw.duty).version;
    if ((raw.suite_version ?? 1) === now) return [writeRecord(raw)];
    console.log(`${f}: answers to version ${raw.suite_version ?? 1} of the cases, now ${now}. Its record stays as it is until the model is asked again.`);
    return [];
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes("--rescore")) rescore();
  else await live();
}
