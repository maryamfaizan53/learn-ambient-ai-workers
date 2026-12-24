// Step 16: the league. Every route answers the same cases, k times, and the table shows them all, the failed ones too.
//   npm run league -- --duty watch-bills --route workers-ai:@cf/openai/gpt-oss-120b --budget 0.05      one route's answers (live)
//   npm run league -- --duty watch-bills --table                                                       the table and what my rule says
// The cases are the holdout in HOLDOUT_DIR, outside the repo, fetched by CI. With --open the committed cases are used: a
// rehearsal, which can never promote. Raw answers to holdout cases stay beside the holdout, because they would give the
// cases away; only the scores come into the repo. A stopped run goes on with the same command.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse, stringify } from "yaml";
import { ModelRecord, type ModelEntry } from "../src/contracts/benchmarks.ts";
import { Decisions, incumbentOf, testingStopped } from "../src/league/decisions.ts";
import { readHoldout } from "../src/league/holdout.ts";
import { decide, LeagueRule, rowOf, table, type Cases, type LeagueRun } from "../src/league/league.ts";
import { catalogEntry, Provider } from "../src/models/catalog.ts";
import { createMemoryOutboundLog } from "../src/models/outbound-log.ts";
import { adapterConfigFromEnv, ANY_PROVIDER, createPort, type ModelRef } from "../src/models/port.ts";
import { collect, type QualSuite, type RawRun } from "../src/models/qualify.ts";
import { createHash } from "node:crypto";
import { pauseFor } from "./patient.ts";
import { loadRule, loadSuite } from "./qualify.ts";

const ROOT = new URL("..", import.meta.url);
const REPO = fileURLToPath(new URL("../..", import.meta.url));
const at = (p: string) => new URL(p, ROOT);
export const loadLeagueRule = () => LeagueRule.parse(parse(readFileSync(at("evals/league/rule.yaml"), "utf8")));
export const loadDecisions = () => Decisions.parse(parse(readFileSync(at("evals/league/decisions.yaml"), "utf8")));

/** Tokens the provider didn't report are unknown, not zero: an answer can't cost nothing. */
export const leagueRun = (r: RawRun): LeagueRun => {
  const unknown = ("refused" in r.answer ? /^timeout/.test(r.answer.refused) : true) && !(r.tokens_in > 0 && r.tokens_out > 0);
  return { case_id: r.case_id, run: r.run, answer: r.answer, tokens_in: unknown ? null : r.tokens_in, tokens_out: unknown ? null : r.tokens_out, cost_usd: unknown ? null : r.cost_usd, ms: r.ms ?? 0 };
};
type File = { ref: ModelRef; duty: string; cases: Cases; k: number; date: string; review_minutes: number | null; runs: RawRun[] };

const arg = (f: string) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : undefined; };

async function main() {
  const duty = arg("--duty");
  if (!duty) throw new Error("--duty <name>");
  const rule = loadLeagueRule(), qual = loadRule(), decisions = loadDecisions();
  if (rule.status !== "decided") throw new Error("write the promotion rule first (evals/league/rule.yaml)");
  if (!qual.duties[duty]) throw new Error(`no pass rule for ${duty} in evals/qualification/rule.yaml`);
  const open = process.argv.includes("--open");
  const held = open ? undefined : readHoldout(process.env.HOLDOUT_DIR, duty, REPO);
  const suite: QualSuite = held?.suite ?? loadSuite(duty);
  const cases: Cases = held?.cases ?? { from: "open", id: createHash("sha256").update(JSON.stringify(suite)).digest("hex").slice(0, 16) };
  const dir = open ? fileURLToPath(at("evals/recorded/league/")) : join(process.env.HOLDOUT_DIR!, "runs");
  mkdirSync(dir, { recursive: true });
  const nameOf = (ref: ModelRef) => `${duty}__${cases.id}__${`${ref.provider}_${ref.modelId}`.replace(/[^A-Za-z0-9.-]+/g, "_")}.json`;

  if (arg("--route")) {
    const said = arg("--route")!;
    const ref: ModelRef = { provider: Provider.parse(said.slice(0, said.indexOf(":"))), modelId: said.slice(said.indexOf(":") + 1) };
    if (testingStopped(decisions, duty, ref)) throw new Error(`${said} made a critical error in live use on ${duty}: its testing is stopped until you open it in evals/league/decisions.yaml`);
    const entry = catalogEntry(ref.provider, ref.modelId);
    if (!entry) throw new Error(`${said} is not in the catalog`);
    const budget = Number(arg("--budget") ?? 0), k = Number(arg("--k") ?? rule.runs);
    if (!(budget > 0)) throw new Error("give a spending limit for this run: --budget <USD>");
    if (k < rule.runs) throw new Error(`my rule needs at least ${rule.runs} runs of each case`);
    const file = join(dir, nameOf(ref));
    const had = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as File) : undefined;
    if (had && had.k !== k) throw new Error(`${file} was recorded with k ${had.k}`);
    let spent = (had?.runs ?? []).reduce((s, r) => s + r.cost_usd, 0);
    console.log(`${suite.cases.length} cases x ${k} runs, ${had?.runs.length ?? 0} already recorded; limit $${budget}`);
    const port = createPort({ config: adapterConfigFromEnv(process.env), policy: ANY_PROVIDER, log: createMemoryOutboundLog(), routes: {}, isQualified: () => false });
    // The order of the cases and the runs is the same for every route.
    const got = await collect(port, ref, suite, k, { companyId: "league", pauseMs: pauseFor(ref.provider), done: had?.runs, onRun: (r) => {
      spent += r.cost_usd;
      return spent > budget ? `the spending limit of $${budget} is reached` : undefined;
    } });
    const minutes = arg("--review-minutes") ? Number(arg("--review-minutes")) : (had?.review_minutes ?? null);
    writeFileSync(file, `${JSON.stringify({ ref, duty, cases, k, date: new Date().toISOString().slice(0, 10), review_minutes: minutes, runs: got.runs } satisfies File, null, 1)}\n`);
    console.log(`${got.runs.length} of ${suite.cases.length * k} answers kept, $${spent.toFixed(5)}${got.stopped ? `. Stopped: ${got.stopped}. The same command goes on` : ""}`);
    return;
  }

  const files = readdirSync(dir).filter((f) => f.startsWith(`${duty}__${cases.id}__`)).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as File);
  const inc = incumbentOf(decisions, duty);
  const rows = files.map((f) => ({ f, row: rowOf({ ...f, runs: f.runs.map(leagueRun) }, suite, qual.duties[duty]) }));
  const incumbent = rows.find((r) => inc && r.f.ref.provider === inc.provider && r.f.ref.modelId === inc.modelId)?.row;
  if (!incumbent) throw new Error(`the incumbent (${inc ? `${inc.provider}:${inc.modelId}` : "none"}) has no answers to these cases yet: run it with --route first`);
  const date = new Date().toISOString().slice(0, 10), base = `${date}-league-${duty}${open ? "-open" : ""}`;
  const text = `# League: ${duty}, ${date}\n\nCases: ${open ? "**open** (a rehearsal: it can't promote)" : "the holdout"}, \`${cases.id}\`, ${suite.cases.length} cases, ${suite.cases.filter((c) => c.safety).length} critical. Rule: evals/league/rule.yaml.\n\n${table(rows.map((r) => r.row), incumbent, rule)}`;
  mkdirSync(at("benchmarks/models/"), { recursive: true });
  writeFileSync(at(`benchmarks/models/${base}.md`), text);
  const entries: ModelEntry[] = rows.map(({ f, row }) => {
    const known = f.runs.map(leagueRun);
    const sum = (k: "tokens_in" | "tokens_out") => known.reduce((s, r) => s + (r[k] ?? 0), 0);
    return {
      duty, scenario: `${open ? "open" : "holdout"}-${duty}@v${suite.version}`, provider: f.ref.provider, model_id: f.ref.modelId, date: f.date, route: "single", runs: f.k,
      tokens: { input: sum("tokens_in"), output: sum("tokens_out"), cached_input: 0 }, retries: 0, latency_ms: row.ms, reviewer_minutes: row.reviewMinutes ?? 0,
      accepted: row.accepted, critical_defects: row.invented.length, variable_cost_usd: row.costUsd ?? known.reduce((s, r) => s + (r.cost_usd ?? 0), 0),
      evidence: { label: "measured", raw_output: `benchmarks/models/${base}.md` },
      notes: [`pass^k ${row.passK} of ${row.caseCount}, k ${row.k}`, row.reviewMinutes === null ? "reviewer minutes not timed" : "", ...row.gaps.map((g) => `evidence gap: ${g}`), ...row.floors.slice(0, 3)].filter(Boolean).join("; "),
    };
  });
  writeFileSync(at(`benchmarks/models/${base}.yaml`), `# Written by npm run league, every route, failed ones included.\n${stringify(ModelRecord.parse({ entries }))}`);
  console.log(text);
  for (const { row } of rows) if (row !== incumbent && decide(rule, incumbent, row).decision === "promote")
    console.log(`My rule would promote ${row.route}. The decision is yours: add it to evals/league/decisions.yaml and change evals/routes.yaml, both in one commit of their own.`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
