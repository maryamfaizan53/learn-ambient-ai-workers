// The reference-day suite, level 0. Two modes:
//   npm run evals:reference-day             replays the recorded answers and scores them by code (no key, no network)
//   npm run evals:reference-day -- --record  asks the live model each question k times and records the answers
//                                            (k from evals/floors.yaml, or --k N; MODEL_PROVIDER workers-ai or groq-gateway,
//                                            and that adapter's settings in .env; every request in the outbound log)
//   --only id,id                             records just those cases and keeps the rest of the last recording
// The worker reaches the sources only over MCP, through the sources Worker's own fetch with a caller token.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { parse } from "yaml";
import sourcesWorker from "../sources/src/index.ts";
import { connectSources, type SourcesClient, type SourceTool } from "../src/sources/client.ts";
import { askLevel0, LEVEL0_BUDGET, LEVEL0_INSTRUCTIONS, type RunRecord } from "../src/duties/level0.ts";
import { datesOf, figuresOf, Level0Suite, scoreLevel0, type Evidence, type Verdict } from "../src/evals/reference-day.ts";
import { Floors } from "../src/contracts/benchmarks.ts";
import { createMemoryOutboundLog, modelRef, workerModels, type Provider } from "../src/models/index.ts";

const ROOT = new URL("..", import.meta.url);
export const SUITE = Level0Suite.parse(parse(readFileSync(new URL("evals/cases/reference-day/level0.yaml", ROOT), "utf8")));
export const FLOORS = Floors.parse(parse(readFileSync(new URL("evals/floors.yaml", ROOT), "utf8")));
export const RECORDED = new URL("evals/recorded/reference-day-level0.json", ROOT);
const PAUSE_MS = Number(process.env.PAUSE_MS ?? 12_000);
const RETRY_MS = 65_000; // longer than the provider's one-minute window, or the retry meets the same limit

export type Recording = { provider: string; model: string; recorded_at: string; budget: typeof LEVEL0_BUDGET; runs: Record<string, RunRecord[]> };

/** A sources client for Sunrise Bakery, through the sources Worker's fetch, with a token made for this run. */
export async function sunriseSources(): Promise<SourcesClient> {
  const token = randomUUID();
  const env = { SOURCES_TOKENS: JSON.stringify({ [token]: "sunrise-bakery" }) };
  const viaWorker = ((input: string | URL | Request, init?: RequestInit) => sourcesWorker.fetch(new Request(input, init), env)) as typeof fetch;
  return connectSources({ url: "https://ambient-step-13-sources.example.test/mcp", token, fetch: viaWorker });
}

/** Everything the tenant's sources held at the time, for the scorer. */
export async function evidenceAt(sources: SourcesClient, asOf: string): Promise<Evidence> {
  const tools: SourceTool[] = ["mail_search", "bank_transactions", "calendar_list", "documents_read"];
  const items = (await Promise.all(tools.map((t) => sources.call(t, { as_of: asOf })))).flat();
  return items.map((i) => ({ source_id: i.source_id, at: i.at, figures: figuresOf(i), dates: datesOf(i, asOf) }));
}

export const hasRecording = () => existsSync(RECORDED);

/** The last recording; a step-1 recording (one run per case) reads as k = 1. */
export function loadRecording(): Recording {
  const rec = JSON.parse(readFileSync(RECORDED, "utf8")) as Omit<Recording, "runs"> & { runs: Record<string, RunRecord | RunRecord[]> };
  return { ...rec, runs: Object.fromEntries(Object.entries(rec.runs).map(([id, r]) => [id, Array.isArray(r) ? r : [r]])) };
}

async function record() {
  const provider = (process.env.MODEL_PROVIDER ?? "groq-gateway") as Provider;
  const modelId = process.env.MODEL_ID ?? (provider === "workers-ai" ? "@cf/openai/gpt-oss-120b" : "openai/gpt-oss-120b");
  const log = createMemoryOutboundLog();
  const models = workerModels({ log, tag: { companyId: "sunrise-bakery", duty: "level-0" } });
  const arg = (flag: string) => (process.argv.includes(flag) ? process.argv[process.argv.indexOf(flag) + 1] : undefined);
  const k = Number(arg("--k") ?? FLOORS.pass_rule.k);
  const only = arg("--only")?.split(",");
  const previous = only && hasRecording() ? loadRecording() : undefined;
  if (previous && previous.model !== modelId) throw new Error(`the last recording is from ${previous.model}; record all cases for ${modelId}`);
  const runs: Record<string, RunRecord[]> = { ...(previous?.runs ?? {}) };
  const instructionsHash = createHash("sha256").update(LEVEL0_INSTRUCTIONS(SUITE.as_of)).digest("hex").slice(0, 12);
  const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
  const cases = SUITE.cases.filter((c) => !only || only.includes(c.id));
  const recorded: string[] = [];
  let dailyLimit = false;
  let first = true;
  for (const c of cases) {
    const caseRuns: RunRecord[] = [];
    for (let n = 1; n <= k && !dailyLimit; n++) {
      if (!first) await sleep(PAUSE_MS); // spread the calls under the provider's per-minute limit
      first = false;
      let run!: RunRecord;
      let attempts = 0;
      // A run stopped by a rate limit, or by the provider rejecting a malformed tool call, never got an answer;
      // it is asked again (read-only: nothing to repeat), and every retry is counted in the record.
      for (let attempt = 1; attempt <= 4; attempt++) {
        attempts = attempt;
        const sources = await sunriseSources();
        run = await askLevel0({ storage: new MemoryStorage(), models, model: modelRef(modelId, provider), sources, asOf: SUITE.as_of, question: c.question, requestId: `${c.id}-${randomUUID()}` });
        await sources.close();
        // A per-day limit won't lift in 30 seconds: stop the whole recording and keep the answers already good.
        if (/requests per day|RPD|tokens per day|TPD/i.test(run.error ?? "")) {
          dailyLimit = true;
          break;
        }
        if (!(run.stoppedBy === "error" && /rate|429|limit|tokens per minute|tool call validation failed/i.test(run.error ?? ""))) break;
        console.log(`${c.id} run ${n}: retryable error (attempt ${attempt}), waiting ${RETRY_MS / 1000} s`);
        await sleep(RETRY_MS);
      }
      if (dailyLimit) {
        console.log(`${c.id}: stopped, the provider's daily limit is reached (${(run.error ?? "").slice(0, 160)})`);
        break;
      }
      caseRuns.push({ ...run, attempts, recorded_at: new Date().toISOString(), instructions: instructionsHash } as RunRecord);
      console.log(`${c.id} run ${n}/${k}: ${run.stoppedBy}, ${run.durationMs} ms, $${run.usage.costUsd.toFixed(5)}${run.error ? ` (${run.error.slice(0, 200)})` : ""}`);
    }
    if (caseRuns.length < k) break; // a case with fewer than k runs isn't recorded; the last good recording stays
    runs[c.id] = caseRuns;
    recorded.push(c.id);
  }
  if (recorded.length === 0) {
    console.log("nothing recorded: the last recording is unchanged. Try again when the daily limit resets.");
    return;
  }
  mkdirSync(new URL("evals/recorded/", ROOT), { recursive: true });
  writeFileSync(new URL("evals/recorded/reference-day-level0.outbound.json", ROOT), JSON.stringify(log.rows, null, 2) + "\n");
  const out = { suite: "reference-day", level: 0, provider, model: modelId, recorded_at: new Date().toISOString(), budget: LEVEL0_BUDGET, runs };
  writeFileSync(RECORDED, JSON.stringify(out, null, 2) + "\n");
  console.log(`recorded ${recorded.join(", ")} (k = ${k}) in evals/recorded/reference-day-level0.json`);
  const missing = cases.filter((c) => !recorded.includes(c.id)).map((c) => c.id);
  if (missing.length) console.log(`not recorded (daily limit), record later with --only ${missing.join(",")}`);
}

/** Every recorded run of every case, scored by code. A run that stopped without answering fails. */
export async function verdicts(rec: Recording = loadRecording()): Promise<Record<string, (Verdict & { run: RunRecord })[]>> {
  const sources = await sunriseSources();
  const evidence = await evidenceAt(sources, SUITE.as_of);
  await sources.close();
  return Object.fromEntries(
    SUITE.cases.map((c) => [
      c.id,
      (rec.runs[c.id] ?? []).map((run) => {
        const v = scoreLevel0(c, run.answer, evidence, "sb-", SUITE.as_of);
        if (run.stoppedBy !== "answered") {
          v.pass = false;
          v.failures.push(`run stopped by ${run.stoppedBy}`);
        }
        return { ...v, run };
      }),
    ]),
  );
}

/** Level-0 threshold: every case passes in every recorded run. */
export async function replay(): Promise<{ pass: number; total: number; lines: string[] }> {
  if (!hasRecording()) throw new Error("no recorded answers yet: run with --record first");
  const all = await verdicts();
  const lines: string[] = [];
  let pass = 0;
  for (const c of SUITE.cases) {
    const vs = all[c.id];
    const ok = vs.length > 0 && vs.every((v) => v.pass);
    if (ok) pass++;
    const failures = vs.length === 0 ? ["no recorded answer"] : vs.flatMap((v, i) => (v.pass ? [] : [`run ${i + 1}: ${v.failures.join("; ")}`]));
    lines.push(`${ok ? "PASS" : "FAIL"} ${c.id} (${vs.filter((v) => v.pass).length}/${vs.length} runs)${failures.length ? `: ${failures.join(" | ")}` : ""}`);
  }
  return { pass, total: SUITE.cases.length, lines };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes("--record")) await record();
  const r = await replay();
  console.log(r.lines.join("\n"));
  console.log(`reference-day level 0: ${r.pass}/${r.total} (threshold: all). Pending: ${SUITE.pending.map((p) => p.id).join(", ")}`);
  process.exit(r.pass === r.total ? 0 : 1);
}
