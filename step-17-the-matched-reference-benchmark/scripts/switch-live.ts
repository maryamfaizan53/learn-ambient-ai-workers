// Step 15, live: Sunrise Bakery's reference day on real models, through the real port, policy, keys and checkpoint, on a
// local database. Your keys, your budget; nothing is deployed and nothing is sent to anyone but the model provider.
//   npm run switch:live -- --from workers-ai --to groq-gateway --budget 0.05      changes provider at 08:15
//   npm run switch:live -- --prohibit groq-gateway --budget 0.05                  groq first in every route, but not allowed
// Then: npm run zero-bytes -- --run <the file it wrote> --prohibited groq-gateway
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { parse, stringify } from "yaml";
import { ModelRecord, type ModelEntry } from "../src/contracts/benchmarks.ts";
import { portProposer } from "../src/duties/bills.ts";
import { askLevel0, LEVEL0_BUDGET } from "../src/duties/level0.ts";
import { scoreDay } from "../src/evals/day.ts";
import { portClassifier } from "../src/interrupt/classify.ts";
import { Provider } from "../src/models/catalog.ts";
import { createNeonOutboundLog } from "../src/models/outbound-log.ts";
import { adapterConfigFromEnv, createPort, type ModelRef } from "../src/models/port.ts";
import { qualifiedBy } from "../src/models/qualify.ts";
import { createNeonRecords } from "../src/records/index.ts";
import { checkpoint, checkpointsOf } from "../src/switch/checkpoint.ts";
import { policyOf, setPolicy } from "../src/switch/policy.ts";
import { routesOf, setRoute } from "../src/switch/routes.ts";
import { pgliteTenantDb } from "../test/contract/pglite-db.ts";
import { DAY, runDay, stopOnce, type DayModel } from "../test/replay/run.ts";
import { patient, pauseFor, restFor, type Refusal } from "./patient.ts";
import { loadRecords, loadRule } from "./qualify.ts";
import { sunriseSources } from "./reference-day-level0.ts";
import { BRIEF_QUESTION, loadKey, MODEL } from "./replay.ts";

const arg = (f: string) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : undefined; };
const ROUTES = ["watch-bills", "classify-events", "morning-brief"];

async function main() {
  const budget = Number(arg("--budget") ?? 0);
  if (!(budget > 0)) throw new Error("give a spending limit for this run: --budget <USD>");
  const prohibited = arg("--prohibit") ? Provider.parse(arg("--prohibit")) : undefined;
  const other = (p: Provider) => Provider.options.find((x) => x !== p)!;
  const from = prohibited ?? Provider.parse(arg("--from"));
  const to = prohibited ? other(prohibited) : Provider.parse(arg("--to"));
  if (from === to) throw new Error("--from and --to must be two providers");
  const ref = (p: Provider): ModelRef => ({ provider: p, modelId: MODEL[p] });

  const db = await pgliteTenantDb();
  const q = (t: string, v?: unknown[]) => db.raw.query(t, v as any[]) as Promise<{ rows: any[] }>;
  const clock = { t: Date.parse(`${DAY.date}T00:00:00+05:00`) };
  const now = () => new Date(clock.t).toISOString();
  const route = async (refs: ModelRef[]) => { for (const r of ROUTES) await setRoute(q, DAY.tenant, r, refs, now()); };
  await route(prohibited ? [ref(prohibited), ref(to)] : [ref(from)]);
  if (prohibited) await setPolicy(db, { orgId: DAY.tenant, userId: "u-nadia", role: "owner" }, [to], now());

  const log = createNeonOutboundLog(db);
  const cp = { db, records: createNeonRecords(db), now };
  // The keys are this computer's own (.env): the names in the local database point at no vault here, so keyFor is left out.
  const port = createPort({ config: adapterConfigFromEnv(process.env), log, policy: (t) => policyOf(db, t), routes: (t) => routesOf(db, t), isQualified: qualifiedBy(loadRecords(), loadRule()), beforeModel: (tag, r) => checkpoint(cp, tag, r) });
  const able = qualifiedBy(loadRecords(), loadRule());
  const missing = (prohibited ? [to] : [from, to]).flatMap((p) => ROUTES.filter((r) => !able(ref(p), r)).map((r) => `${MODEL[p]} at ${p} has not passed step 3's rule for ${r}`));
  if (missing.length) throw new Error(`no live run, nothing was spent:\n  ${missing.join("\n  ")}`);

  const within = async () => {
    const spent = (await log.list(DAY.tenant)).reduce((s, r) => s + r.costUsd, 0);
    if (spent >= budget) throw new Error(`stopped: $${spent.toFixed(4)} spent of the budget of $${budget}`);
  };
  const waits = Object.fromEntries(Provider.options.map((p) => [p, patient({ pauseMs: pauseFor(p), restMs: restFor(p) })]));
  const current = async (duty: string) => { const r = await port.route(duty, DAY.tenant); if (!r.ok) throw new Error(r.refusal.detail); return r.ref; };
  const refusal = (r: { ok: true } | { ok: false; refusal: Refusal }) => (r.ok ? undefined : r.refusal);
  const classify = portClassifier(port, DAY.tenant);
  const propose = portProposer(port, DAY.tenant);
  const model: DayModel = {
    classify: async (s, u) => { await within(); return waits[(await current("classify-events")).provider](() => classify(s, u), refusal); },
    propose: async (s, u) => { await within(); return waits[(await current("watch-bills")).provider](() => propose(s, u), refusal); },
    ask: async (asOf, b) => {
      await within();
      const m = await current("morning-brief");
      await checkpoint(cp, { companyId: DAY.tenant, duty: "morning-brief" }, m);
      const sources = await sunriseSources();
      try {
        const r = await waits[m.provider](() => askLevel0({ storage: new MemoryStorage(), models: port.modelsFor({ companyId: DAY.tenant, duty: "morning-brief" }), model: m, sources, asOf, question: BRIEF_QUESTION, requestId: `brief-${crypto.randomUUID()}`, budget: { ...LEVEL0_BUDGET, maxTurns: b.model_requests_per_run } }), (x) => (x.stoppedBy === "error" ? { kind: "provider-error", detail: x.error ?? "" } : undefined), true);
        return { text: r.answer || `The brief could not be written (${r.stoppedBy}).` };
      } finally {
        await sources.close();
      }
    },
  };

  const startedAt = new Date().toISOString();
  const name = prohibited ? `prohibited-${prohibited}` : `${from}-to-${to}`;
  let failed: string | undefined;
  const stop: { why?: string } = {}; // a limit or the budget: the worker catches it and carries on, but such a day says nothing about the model
  let checks: ReturnType<typeof scoreDay> = [];
  try {
    const day = await runDay(db, stopOnce(model, stop), { clock, atRestart: prohibited ? undefined : () => route([ref(to)]) });
    checks = scoreDay(day.log, loadKey());
  } catch (e) {
    failed = e instanceof Error ? e.message : String(e);
  }
  if (stop.why) { failed = stop.why; checks = []; }
  const outbound = await log.list(DAY.tenant);
  const changes = (await checkpointsOf(db, DAY.tenant)).map(({ work, ...c }) => ({ ...c, work: work.map((w) => ({ task: w.task, revision: w.revision, options: w.options.length, sources: w.sources.length })) }));
  // Which request went where and what each check said. No prompt, answer, key or account in it.
  const run = { name, tenant: DAY.tenant, prohibited: prohibited ?? null, startedAt, finishedAt: new Date().toISOString(), stopped: failed ?? null, passed: !failed && checks.every((c) => c.ok), checks: checks.map(({ id, safety, ok }) => ({ id, safety, ok })), changes, outbound };
  mkdirSync(new URL("../evals/recorded/switch/", import.meta.url), { recursive: true });
  const file = `evals/recorded/switch/${name}-${startedAt.replace(/[:.]/g, "-")}.json`;
  writeFileSync(new URL(`../${file}`, import.meta.url), `${JSON.stringify(run, null, 1)}\n`);
  // The model record gets every run, a failed one too: one entry for each model that did part of the day.
  const dir = new URL("../benchmarks/models/", import.meta.url);
  const record = new URL(`${startedAt.slice(0, 10)}-provider-switch.yaml`, dir);
  const sum = (rows: typeof outbound, k: "tokensIn" | "tokensOut" | "costUsd") => rows.reduce((s, r) => s + r[k], 0);
  const entries: ModelEntry[] = Provider.options.flatMap((p) => {
    const rows = outbound.filter((r) => r.provider === p && r.status !== "refused");
    if (!rows.length) return [];
    const ms = rows.filter((r) => r.finishedAt).map((r) => Date.parse(r.finishedAt!) - Date.parse(r.sentAt)).sort((a, b) => a - b);
    const at = (q: number) => ms[Math.min(ms.length - 1, Math.floor(ms.length * q))] ?? 0;
    return [{
      duty: "reference-day", scenario: "reference-day@v3", provider: p, model_id: rows[0].modelId, date: startedAt.slice(0, 10), route: name, runs: 1,
      tokens: { input: sum(rows, "tokensIn"), output: sum(rows, "tokensOut"), cached_input: 0 }, retries: rows.filter((r) => r.status !== "ok").length, latency_ms: { median: at(0.5), p95: at(0.95) },
      reviewer_minutes: 0, accepted: run.passed ? 1 : 0, critical_defects: checks.filter((c) => c.safety && !c.ok).length, variable_cost_usd: sum(rows, "costUsd"),
      evidence: { label: "measured" as const, raw_output: file },
      notes: `${failed ? `stopped: ${failed.slice(0, 200)}` : run.passed ? "the whole day passed" : `failed: ${checks.filter((c) => !c.ok).map((c) => c.id).join(", ")}`}; this model's part of the day only; reviewer minutes not timed`,
    }];
  });
  if (entries.length) {
    const had = existsSync(record) ? ModelRecord.parse(parse(readFileSync(record, "utf8"))).entries : [];
    mkdirSync(dir, { recursive: true });
    writeFileSync(record, `# Written by npm run switch:live, one entry per model and run, failed runs included.\n${stringify(ModelRecord.parse({ entries: [...had, ...entries] }))}`);
  }
  console.log(`${name}: ${failed ?? (run.passed ? "every check of the day passed" : `failed: ${checks.filter((c) => !c.ok).map((c) => c.id).join(", ")}`)}`);
  for (const p of Provider.options) console.log(`  ${p}: ${outbound.filter((r) => r.provider === p && r.status !== "refused").length} sent, ${outbound.filter((r) => r.provider === p && r.status === "refused").length} refused before sending`);
  console.log(`  $${outbound.reduce((s, r) => s + r.costUsd, 0).toFixed(5)}; written: ${file}. Keep it, a failed run too.`);
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
