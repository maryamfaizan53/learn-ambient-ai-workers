// Step 19, drill 3: asks the incumbent the same cases again, for each shop, and compares them with the league's answers.
//   npm run drift -- --duty watch-bills --budget 0.10            the holdout in HOLDOUT_DIR (live: you run it)
//   npm run drift -- --duty watch-bills --budget 0.10 --open     the committed cases, against the qualification's answers
// The budget is for all shops together. A stopped run goes on with the same command, on the same day.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { samplePrincipals } from "../src/identity/principals.ts";
import { incumbentOf } from "../src/league/decisions.ts";
import { driftOf, driftReport } from "../src/league/drift.ts";
import { readHoldout } from "../src/league/holdout.ts";
import { rowOf, type Cases } from "../src/league/league.ts";
import { createMemoryOutboundLog } from "../src/models/outbound-log.ts";
import { adapterConfigFromEnv, ANY_PROVIDER, createPort } from "../src/models/port.ts";
import { collect, type RawRun } from "../src/models/qualify.ts";
import { leagueRun, loadDecisions, loadLeagueRule } from "./league.ts";
import { pauseFor } from "./patient.ts";
import { loadRule, loadSuite } from "./qualify.ts";

const at = (p: string) => new URL(`../${p}`, import.meta.url);
const arg = (f: string) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : undefined; };
type File = { date: string; k?: number; runs: RawRun[] };

async function main() {
  const duty = arg("--duty"), budget = Number(arg("--budget") ?? 0), open = process.argv.includes("--open");
  if (!duty || !(budget > 0)) throw new Error("--duty <name> --budget <USD> [--open]");
  const rule = loadRule().duties[duty], k = loadLeagueRule().runs, ref = incumbentOf(loadDecisions(), duty);
  if (!rule || !ref) throw new Error(`no rule or no route for ${duty}`);
  const held = open ? undefined : readHoldout(process.env.HOLDOUT_DIR, duty, fileURLToPath(at("../")));
  const suite = held?.suite ?? loadSuite(duty);
  const cases: Cases = held?.cases ?? { from: "open", id: createHash("sha256").update(JSON.stringify(suite)).digest("hex").slice(0, 16) };
  const name = `${ref.provider}_${ref.modelId}`.replace(/[^A-Za-z0-9.-]+/g, "_");
  const baseFile = open ? fileURLToPath(at(`evals/recorded/qualification/${ref.provider}__${ref.modelId.replace(/[^A-Za-z0-9.-]+/g, "_").replace(/^_/, "")}__${duty}.json`)) : join(process.env.HOLDOUT_DIR!, "runs", `${duty}__${cases.id}__${name}.json`);
  if (!existsSync(baseFile)) throw new Error(`no baseline answers at ${baseFile}: run ${open ? "npm run qualify" : "npm run league"} for this model first`);
  const base = JSON.parse(readFileSync(baseFile, "utf8")) as File;
  const row = (runs: RawRun[]) => rowOf({ ref, duty, cases, k, review_minutes: null, runs: runs.map(leagueRun) }, suite, rule);
  const was = row(base.runs.filter((r) => r.run <= k)); // as many runs as are asked now

  const date = new Date().toISOString().slice(0, 10);
  const dir = open ? fileURLToPath(at("evals/recorded/drift/")) : join(process.env.HOLDOUT_DIR!, "drift");
  mkdirSync(dir, { recursive: true });
  const port = createPort({ config: adapterConfigFromEnv(process.env), policy: ANY_PROVIDER, log: createMemoryOutboundLog(), routes: {}, isQualified: () => false });
  let spent = 0, stopped: string | undefined;
  const now: { tenant: string; row: ReturnType<typeof row> }[] = [];
  for (const { orgId: tenant } of samplePrincipals()) {
    const file = join(dir, `${date}__${duty}__${cases.id}__${name}__${tenant}.json`);
    const had = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as File).runs : [];
    spent += had.reduce((s, r) => s + r.cost_usd, 0);
    const got = stopped || spent > budget ? { runs: had, stopped: stopped ?? "the spending limit" } : await collect(port, ref, suite, k, { companyId: tenant, pauseMs: pauseFor(ref.provider), done: had, onRun: (r) => { spent += r.cost_usd; return spent > budget ? `the spending limit of $${budget} is reached` : undefined; } });
    stopped = got.stopped;
    writeFileSync(file, `${JSON.stringify({ date, k, runs: got.runs }, null, 1)}\n`);
    now.push({ tenant, row: row(got.runs) });
  }
  const text = driftReport(duty, was, driftOf(suite, was, now), { from: base.date, date });
  mkdirSync(at("benchmarks/models/"), { recursive: true });
  writeFileSync(at(`benchmarks/models/${date}-drift-${duty}${open ? "-open" : ""}.md`), text);
  console.log(`${text}\nSpent $${spent.toFixed(5)}.${stopped ? ` Stopped: ${stopped}. The same command goes on today.` : ""}`);
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
