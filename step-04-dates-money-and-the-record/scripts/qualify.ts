// Step 3: qualify a model for a duty. Live runs go through the model port and need the adapter's settings in .env:
//   npm run qualify -- --provider workers-ai --model @cf/openai/gpt-oss-120b --duty watch-bills --budget 0.10
//   npm run qualify -- --rescore           re-score every recorded run under the current rule (no network)
// A live run stops before it would spend more than --budget (USD, list price). It refuses to start while the rule
// in evals/qualification/rule.yaml is still pending my design call.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse, stringify } from "yaml";
import { adapterConfigFromEnv, createPort } from "../src/models/port.ts";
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

type RawFile = { provider: Provider; model_id: string; duty: string; date: string; runs: RawRun[] };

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
  const port = createPort({ config: adapterConfigFromEnv(process.env), log, routes: {}, isQualified: () => false });
  let spent = 0;
  const runs = await collect(port, { provider, modelId }, suite, k, {
    companyId: "qualification",
    pauseMs: Number(process.env.PAUSE_MS ?? (provider === "groq-gateway" ? 2500 : 500)),
    onRun: (r) => {
      spent += r.cost_usd;
      console.log(`${r.case_id} run ${r.run}: ${"refused" in r.answer ? r.answer.refused.slice(0, 120) : "answered"} ($${spent.toFixed(5)})`);
      if (spent > budget) throw new Error(`spending limit $${budget} reached; the runs so far are not recorded`);
    },
  });
  const s = slug(provider, modelId, duty);
  mkdirSync(new URL("evals/recorded/qualification/", ROOT), { recursive: true });
  const raw: RawFile = { provider, model_id: modelId, duty, date: new Date().toISOString().slice(0, 10), runs };
  writeFileSync(new URL(`evals/recorded/qualification/${s}.json`, ROOT), JSON.stringify(raw, null, 2) + "\n");
  writeFileSync(new URL(`evals/recorded/qualification/${s}.outbound.json`, ROOT), JSON.stringify(log.rows, null, 2) + "\n");
  writeRecord(raw, rule);
}

export function rescore() {
  const dir = new URL("evals/recorded/qualification/", ROOT);
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json") && !f.endsWith(".outbound.json")) : [];
  if (!files.length) console.log("no recorded qualification runs yet");
  return files.map((f) => writeRecord(JSON.parse(readFileSync(new URL(f, dir), "utf8")) as RawFile));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes("--rescore")) rescore();
  else await live();
}
