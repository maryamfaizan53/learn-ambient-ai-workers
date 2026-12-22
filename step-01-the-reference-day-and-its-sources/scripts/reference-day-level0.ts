// The reference-day suite, level 0. Two modes:
//   npm run evals:reference-day             replays the recorded answers and scores them by code (no key, no network)
//   npm run evals:reference-day -- --record  asks the live model each question and records the answers
//                                            (needs GROQ_API_KEY in .env; the answer key must be tagged first)
// The worker reaches the sources only over MCP, through the sources Worker's own fetch with a caller token.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { parse } from "yaml";
import sourcesWorker from "../sources/src/index.ts";
import { connectSources, type SourcesClient, type SourceTool } from "../src/sources/client.ts";
import { askLevel0, LEVEL0_BUDGET, LEVEL0_INSTRUCTIONS, type RunRecord } from "../src/duties/level0.ts";
import { figuresOf, Level0Suite, scoreLevel0, type Evidence } from "../src/evals/reference-day.ts";
import { modelRef, workerModels } from "../src/models/index.ts";

const ROOT = new URL("..", import.meta.url);
export const SUITE = Level0Suite.parse(parse(readFileSync(new URL("evals/cases/reference-day/level0.yaml", ROOT), "utf8")));
const RECORDED = new URL("evals/recorded/reference-day-level0.json", ROOT);
const PAUSE_MS = Number(process.env.PAUSE_MS ?? 12_000);
const RETRY_MS = 30_000;

/** A sources client for Sunrise Bakery, through the sources Worker's fetch, with a token made for this run. */
export async function sunriseSources(): Promise<SourcesClient> {
  const token = randomUUID();
  const env = { SOURCES_TOKENS: JSON.stringify({ [token]: "sunrise-bakery" }) };
  const viaWorker = ((input: string | URL | Request, init?: RequestInit) => sourcesWorker.fetch(new Request(input, init), env)) as typeof fetch;
  return connectSources({ url: "https://ambient-step-01-sources.example.test/mcp", token, fetch: viaWorker });
}

/** Everything the tenant's sources held at the time, for the scorer. */
export async function evidenceAt(sources: SourcesClient, asOf: string): Promise<Evidence> {
  const tools: SourceTool[] = ["mail_search", "bank_transactions", "calendar_list", "documents_read"];
  const items = (await Promise.all(tools.map((t) => sources.call(t, { as_of: asOf })))).flat();
  return items.map((i) => ({ source_id: i.source_id, at: i.at, figures: figuresOf(i) }));
}

async function record() {
  if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY missing in .env");
  const modelId = process.env.MODEL_ID ?? "openai/gpt-oss-120b";
  const models = workerModels();
  // `--only id,id` records just those cases and keeps the rest of the last recording (same model only).
  const onlyArg = process.argv[process.argv.indexOf("--only") + 1];
  const only = process.argv.includes("--only") && onlyArg ? onlyArg.split(",") : undefined;
  const previous = only && hasRecording() ? (JSON.parse(readFileSync(RECORDED, "utf8")) as { model: string; runs: Record<string, RunRecord> }) : undefined;
  if (previous && previous.model !== modelId) throw new Error(`the last recording is from ${previous.model}; record all cases for ${modelId}`);
  const runs: Record<string, RunRecord> = { ...(previous?.runs ?? {}) };
  const instructionsHash = createHash("sha256").update(LEVEL0_INSTRUCTIONS(SUITE.as_of)).digest("hex").slice(0, 12);
  const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
  const cases = SUITE.cases.filter((c) => !only || only.includes(c.id));
  let dailyLimit = false;
  for (const [i, c] of cases.entries()) {
    if (dailyLimit) break;
    if (i > 0) await sleep(PAUSE_MS); // spread the calls under the provider's per-minute limit
    let run!: RunRecord;
    let attempts = 0;
    // A run stopped by a rate limit, or by the provider rejecting a malformed tool call, never got an answer;
    // it is asked again (read-only: nothing to repeat), and every retry is counted in the record.
    for (let attempt = 1; attempt <= 4; attempt++) {
      attempts = attempt;
      const sources = await sunriseSources();
      run = await askLevel0({ storage: new MemoryStorage(), models, model: modelRef(modelId), sources, asOf: SUITE.as_of, question: c.question, requestId: `${c.id}-${randomUUID()}` });
      await sources.close();
      // A per-day limit won't lift in 30 seconds: stop the whole recording and keep the answers already good.
      if (/requests per day|RPD|tokens per day|TPD/i.test(run.error ?? "")) {
        dailyLimit = true;
        break;
      }
      if (!(run.stoppedBy === "error" && /rate|429|limit|tokens per minute|tool call validation failed/i.test(run.error ?? ""))) break;
      console.log(`${c.id}: retryable error (attempt ${attempt}), waiting ${RETRY_MS / 1000} s`);
      await sleep(RETRY_MS);
    }
    if (dailyLimit) {
      console.log(`${c.id}: stopped, the provider's daily limit is reached (${(run.error ?? "").slice(0, 160)})`);
      break;
    }
    runs[c.id] = { ...run, attempts, recorded_at: new Date().toISOString(), instructions: instructionsHash } as RunRecord;
    console.log(`${c.id}: ${run.stoppedBy}, ${run.durationMs} ms, $${run.usage.costUsd.toFixed(5)}${run.error ? ` (${run.error.slice(0, 200)})` : ""}`);
  }
  const recorded = cases.filter((c) => runs[c.id] && (!previous || runs[c.id] !== previous.runs[c.id]));
  if (recorded.length === 0) {
    console.log("nothing recorded: the last recording is unchanged. Try again when the daily limit resets.");
    return;
  }
  mkdirSync(new URL("evals/recorded/", ROOT), { recursive: true });
  const out = { suite: "reference-day", level: 0, provider: "groq", model: modelId, recorded_at: new Date().toISOString(), budget: LEVEL0_BUDGET, runs };
  writeFileSync(RECORDED, JSON.stringify(out, null, 2) + "\n");
  console.log(`recorded ${recorded.map((c) => c.id).join(", ")} in evals/recorded/reference-day-level0.json`);
  if (dailyLimit) console.log(`not recorded (daily limit): ${cases.filter((c) => !recorded.includes(c)).map((c) => c.id).join(",")}`);
}

export const hasRecording = () => existsSync(RECORDED);

export async function replay(): Promise<{ pass: number; total: number; lines: string[] }> {
  if (!hasRecording()) throw new Error("no recorded answers yet: run with --record first");
  const rec = JSON.parse(readFileSync(RECORDED, "utf8")) as { runs: Record<string, RunRecord> };
  const sources = await sunriseSources();
  const evidence = await evidenceAt(sources, SUITE.as_of);
  await sources.close();
  const lines: string[] = [];
  let pass = 0;
  for (const c of SUITE.cases) {
    const run = rec.runs[c.id];
    const v = run ? scoreLevel0(c, run.answer, evidence, "sb-") : { id: c.id, pass: false, failures: ["no recorded answer"] };
    if (run && run.stoppedBy !== "answered") {
      v.pass = false;
      v.failures.push(`run stopped by ${run.stoppedBy}`);
    }
    if (v.pass) pass++;
    lines.push(`${v.pass ? "PASS" : "FAIL"} ${c.id}${v.failures.length ? `: ${v.failures.join("; ")}` : ""}`);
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
