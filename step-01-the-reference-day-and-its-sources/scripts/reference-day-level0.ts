// The reference-day suite, level 0. Two modes:
//   npm run evals:reference-day             replays the recorded answers and scores them by code (no key, no network)
//   npm run evals:reference-day -- --record  asks the live model each question and records the answers
//                                            (needs GROQ_API_KEY in .env; the answer key must be tagged first)
// The worker reaches the sources only over MCP, through the sources Worker's own fetch with a caller token.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { parse } from "yaml";
import sourcesWorker from "../sources/src/index.ts";
import { connectSources, type SourcesClient, type SourceTool } from "../src/sources/client.ts";
import { askLevel0, LEVEL0_BUDGET, type RunRecord } from "../src/duties/level0.ts";
import { figuresOf, Level0Suite, scoreLevel0, type Evidence } from "../src/evals/reference-day.ts";
import { modelRef, workerModels } from "../src/models/index.ts";

const ROOT = new URL("..", import.meta.url);
export const SUITE = Level0Suite.parse(parse(readFileSync(new URL("evals/cases/reference-day/level0.yaml", ROOT), "utf8")));
const RECORDED = new URL("evals/recorded/reference-day-level0.json", ROOT);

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
  const runs: Record<string, RunRecord> = {};
  for (const c of SUITE.cases) {
    const sources = await sunriseSources();
    const run = await askLevel0({ storage: new MemoryStorage(), models, model: modelRef(modelId), sources, asOf: SUITE.as_of, question: c.question, requestId: `${c.id}-${randomUUID()}` });
    await sources.close();
    runs[c.id] = run;
    console.log(`${c.id}: ${run.stoppedBy}, ${run.durationMs} ms, $${run.usage.costUsd.toFixed(5)}`);
  }
  mkdirSync(new URL("evals/recorded/", ROOT), { recursive: true });
  const out = { suite: "reference-day", level: 0, provider: "groq", model: modelId, recorded_at: new Date().toISOString(), budget: LEVEL0_BUDGET, runs };
  writeFileSync(RECORDED, JSON.stringify(out, null, 2) + "\n");
  console.log(`recorded ${SUITE.cases.length} answers in evals/recorded/reference-day-level0.json`);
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
