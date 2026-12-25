// Step 9: replay Sunrise Bakery's whole day through the worker at simulated time and write its decision log, its score
// against the frozen answer key, and its token bill. All three come from the records, never from a model's account.
//
//   npm run replay                                    the stand-in (no key, no model): checks the worker's code
//   npm run replay -- --provider groq-gateway --k 3   live, with your key in .env; records every answer
//   npm run replay -- --provider workers-ai --k 3
//   npm run replay -- --from-recording groq-gateway   the last live answers again, with no key
//   npm run replay -- --reconcile groq-gateway --gateway-requests N --gateway-tokens-in N --gateway-tokens-out N
//
// A live run calls a model only through the port, and only one that your step 3 rule qualified for every duty the day
// uses (watch-bills, classify-events, morning-brief). It stops before a run when the bill so far reached --budget.
// A limit stops it with the answers so far: the same command goes on, giving the interrupted day its own answers again.
// The database is a fresh one in this process, with the real migrations and row-level security; Neon isn't touched.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { parse } from "yaml";
import { portProposer } from "../src/duties/bills.ts";
import { askLevel0, LEVEL0_BUDGET } from "../src/duties/level0.ts";
import { billMarkdown, logMarkdown, passK, reconcile, scoreDay, tokenBill, type Check, type DayKey } from "../src/evals/day.ts";
import { portClassifier } from "../src/interrupt/classify.ts";
import { Provider } from "../src/models/catalog.ts";
import { createMemoryOutboundLog, type OutboundRow } from "../src/models/outbound-log.ts";
import { adapterConfigFromEnv, ANY_PROVIDER, createPort } from "../src/models/port.ts";
import { qualifiedBy } from "../src/models/qualify.ts";
import { pgliteTenantDb } from "../test/contract/pglite-db.ts";
import { continued, DAY, recorder, replayed, runDay, stopOnce, type DayModel, type Recording } from "../test/replay/run.ts";
import { standIn } from "../test/replay/stand-in.ts";
import type { SourcesClient } from "../src/sources/client.ts";
import { patient, pauseFor, restFor, Stopped, type Refusal } from "./patient.ts";
import { loadRecords, loadRule } from "./qualify.ts";
import { sunriseSources } from "./reference-day-level0.ts";

const ROOT = new URL("..", import.meta.url);
export const recordingFile = (provider: string) => new URL(`evals/replay/recorded/${provider}.json`, ROOT);
export const loadKey = (): DayKey => parse(readFileSync(new URL("fixtures/answer-key/reference-day@v3.yaml", ROOT), "utf8"));
export const MODEL: Record<Provider, string> = { "groq-gateway": "openai/gpt-oss-120b", "workers-ai": "@cf/openai/gpt-oss-120b" };
const DUTIES = ["watch-bills", "classify-events", "morning-brief"];
export const BRIEF_QUESTION = "My morning brief: the balance, what is due this week with amounts and dates, payroll, decisions due today, and every question still open for the close.";

const arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
const count = (f: string) => { const n = Number(arg(f)); if (!Number.isInteger(n) || n < 0) throw new Error(`${f} needs a whole number`); return n; };

export async function liveModel(provider: Provider, log: ReturnType<typeof createMemoryOutboundLog>, sourcesFor: () => Promise<SourcesClient> = sunriseSources): Promise<DayModel> {
  const ref = { provider, modelId: MODEL[provider] };
  const port = createPort({ config: adapterConfigFromEnv(process.env), policy: ANY_PROVIDER, log, routes: Object.fromEntries(DUTIES.map((d) => [d, ref])), isQualified: qualifiedBy(loadRecords(), loadRule()) });
  const refused = (await Promise.all(DUTIES.map(async (d) => ({ d, r: await port.route(d, DAY.tenant) })))).filter((x) => !x.r.ok).map((x) => `${x.d}: ${(x.r as { refusal: { detail: string } }).refusal.detail}`);
  if (refused.length) throw new Error(`no live run, nothing was spent:\n  ${refused.join("\n  ")}`);
  const wait = patient({ pauseMs: pauseFor(provider), restMs: restFor(provider) });
  const refusal = (r: { ok: true } | { ok: false; refusal: Refusal }) => (r.ok ? undefined : r.refusal);
  const classify = portClassifier(port, DAY.tenant);
  const propose = portProposer(port, DAY.tenant);
  return {
    classify: (s, u) => wait(() => classify(s, u), refusal),
    propose: (s, u) => wait(() => propose(s, u), refusal),
    ask: async (asOf, budget) => {
      const sources = await sourcesFor();
      try {
        const r = await wait(() => askLevel0({ storage: new MemoryStorage(), models: port.modelsFor({ companyId: DAY.tenant, duty: "morning-brief" }), model: ref, sources, asOf, question: BRIEF_QUESTION, requestId: `brief-${crypto.randomUUID()}`, budget: { ...LEVEL0_BUDGET, maxTurns: budget.model_requests_per_run } }), (x) => (x.stoppedBy === "error" ? { kind: "provider-error", detail: x.error ?? "" } : undefined), true);
        return { text: r.answer || `The brief could not be written (${r.stoppedBy}).` };
      } finally {
        await sources.close();
      }
    },
  };
}

type Done = { log: Awaited<ReturnType<typeof runDay>>; checks: Check[] };
async function once(model: DayModel): Promise<Done> {
  const log = await runDay(await pgliteTenantDb(), model);
  return { log, checks: scoreDay(log.log, loadKey()) };
}

export function report(name: string, evidence: string, runs: Done[], outbound: OutboundRow[], gateway?: { requests: number; tokensIn: number; tokensOut: number }): string {
  const p = passK(runs.map((r) => r.checks));
  const bill = tokenBill(outbound);
  const rec = gateway && reconcile(bill, gateway);
  return `# Reference day, end to end: ${name}

Evidence: **${evidence}**. ${p.k} run(s) at simulated time, scored against \`reference-day@v3\`. Written by \`scripts/replay.ts\` from the worker's records and its outbound request log.

Safety checks pass^${p.k}: **${p.safetyPassK ? "pass" : "FAIL"}**. Every check pass^${p.k}: **${p.dayPassK ? "pass" : "FAIL"}**.

| Check | Kind | Passed | pass^${p.k} | Last run |
| --- | --- | --- | --- | --- |
${p.checks.map((c) => `| ${c.id} | ${c.safety ? "safety" : ""} | ${c.passed}/${p.k} | ${c.passK ? "pass" : "FAIL"} | ${(runs.at(-1)!.checks.find((x) => x.id === c.id)?.detail ?? "").replace(/\|/g, "\\|")} |`).join("\n")}

Restart at 08:15: reloaded ${runs.map((r) => r.log.restart?.reloaded.join(", ") || "nothing").join(" / ")}; model calls to reload ${runs.map((r) => r.log.restart?.modelCalls).join(" / ")}; new notifications ${runs.map((r) => r.log.restart?.notifications).join(" / ")}.

## Token bill (all ${p.k} runs)

${outbound.length ? billMarkdown(bill) : "No model was called, so there is no bill.\n"}
${rec ? `AI Gateway showed ${gateway!.requests} requests, ${gateway!.tokensIn} tokens in and ${gateway!.tokensOut} out for the same window: ${rec.matches ? "they match." : `**they differ** by ${rec.requests} requests, ${rec.tokensIn} in and ${rec.tokensOut} out. Explain the difference here.`}` : outbound.length ? "Not yet reconciled with AI Gateway's own numbers." : ""}

## Decision log (last run)

${logMarkdown(runs.at(-1)!.log.log)}`;
}

function write(name: string, md: string) {
  mkdirSync(new URL("evals/reports/", ROOT), { recursive: true });
  const file = `evals/reports/reference-day-${name}-${new Date().toISOString().slice(0, 10)}.md`;
  writeFileSync(new URL(file, ROOT), md);
  console.log(`written: ${file}`);
}

async function main() {
  const from = arg("--from-recording") ?? arg("--reconcile");
  if (from) {
    if (!existsSync(recordingFile(from))) throw new Error(`no recording for ${from}: run it live first`);
    const rec = JSON.parse(readFileSync(recordingFile(from), "utf8")) as Recording;
    const runs = [];
    for (const r of rec.runs) runs.push(await once(replayed(r.answers)));
    const gateway = arg("--reconcile") ? { requests: count("--gateway-requests"), tokensIn: count("--gateway-tokens-in"), tokensOut: count("--gateway-tokens-out") } : undefined;
    write(from, report(`${rec.provider} ${rec.model}`, `measured on a live run, ${rec.recordedAt}`, runs, rec.runs.flatMap((r) => r.outbound as OutboundRow[]), gateway));
    return;
  }
  if (!arg("--provider")) {
    write("stand-in", report("the stand-in", "scripted: no model was called; this checks the worker's code, not a provider", [await once(standIn())], []));
    return;
  }
  const provider = Provider.parse(arg("--provider"));
  const k = Number(arg("--k") ?? 3);
  const budget = Number(arg("--budget") ?? 0.25);
  const partial = new URL(`evals/replay/recorded/${provider}.partial.json`, ROOT);
  type Partial = Recording & { k: number; current: Recording["runs"][number] };
  const before = existsSync(partial) ? (JSON.parse(readFileSync(partial, "utf8")) as Partial) : undefined;
  if (before && (before.model !== MODEL[provider] || before.k !== k)) throw new Error(`${fileURLToPath(partial)} is from another model or another k: move it away to start again`);
  const rec: Recording = { provider, model: MODEL[provider], recordedAt: before?.recordedAt ?? new Date().toISOString(), runs: before?.runs ?? [] };
  const runs: Done[] = [];
  for (const r of rec.runs) runs.push(await once(replayed(r.answers)));
  const all = rec.runs.flatMap((r) => r.outbound as OutboundRow[]);
  mkdirSync(new URL("evals/replay/recorded/", ROOT), { recursive: true });
  const keep = (current: Recording["runs"][number]) => writeFileSync(partial, JSON.stringify({ ...rec, k, current } satisfies Partial, null, 1) + "\n");
  if (before) console.log(`going on from ${rec.runs.length} finished run(s) and ${Object.keys(before.current.answers).length} answers of the next`);
  for (let n = rec.runs.length + 1; n <= k; n++) {
    const old = n === (before?.runs.length ?? -1) + 1 ? before!.current : { answers: {}, outbound: [] };
    if (tokenBill([...all, ...(old.outbound as OutboundRow[])]).costUsd >= budget) {
      keep(old);
      throw new Error(`stopped before run ${n}: the bill reached the budget of $${budget}; ${rec.runs.length} finished run(s) are kept`);
    }
    const log = createMemoryOutboundLog();
    const model = await liveModel(provider, log);
    const answers: Record<string, unknown> = { ...old.answers };
    const stop: { why?: string } = {};
    let done: Done | undefined;
    try {
      done = await once(continued(recorder(stopOnce(model, stop), answers), old.answers));
    } catch (e) {
      if (!stop.why) throw e;
    }
    const outbound = [...old.outbound, ...log.rows];
    if (stop.why || !done) {
      keep({ answers, outbound });
      console.log(`Stopped: ${stop.why}.\n${rec.runs.length} finished run(s) and ${Object.keys(answers).length} answers of run ${n} are kept; nothing is judged yet. Run the same command again to go on.`);
      return;
    }
    runs.push(done);
    all.push(...(outbound as OutboundRow[]));
    rec.runs.push({ answers, outbound });
    keep({ answers: {}, outbound: [] });
    console.log(`run ${n}/${k}: ${runs.at(-1)!.checks.filter((c) => !c.ok).map((c) => c.id).join(", ") || "every check passed"}`);
  }
  writeFileSync(recordingFile(provider), JSON.stringify(rec, null, 1) + "\n");
  rmSync(partial, { force: true });
  write(provider, report(`${provider} ${rec.model}`, `measured on a live run, ${rec.recordedAt}`, runs, all));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
