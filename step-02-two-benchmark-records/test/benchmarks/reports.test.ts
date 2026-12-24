// Step 2: the scorecard keeps all 21 rows and claims nothing without matched runs; run.md says what the recording says.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { runReport } from "../../scripts/run-report.ts";
import { loadRecording, SUITE } from "../../scripts/reference-day-level0.ts";
import { ModelRecord, ProductRecord } from "../../src/contracts/benchmarks.ts";
import { ROWS, scorecard } from "../../src/benchmarks/scorecard.ts";
import { MAX_OUTPUT_TOKENS, modelRef, workerModels } from "../../src/models/index.ts";

const load = <T>(dir: string, schema: { parse(x: unknown): T }) => {
  const url = new URL(`../../benchmarks/${dir}/`, import.meta.url);
  return readdirSync(url).filter((f) => f.endsWith(".yaml")).sort().map((file) => ({ file, value: schema.parse(parse(readFileSync(new URL(file, url), "utf8"))) }));
};

describe("the scorecard", () => {
  const text = scorecard(load("product", ProductRecord), load("models", ModelRecord), "ledger-desk-worker");
  const rows = text.split("\n").filter((l) => /^\| \d+ \|/.test(l));
  it("has the 21 rows of the definition, in order and by name", () => {
    const defined = readFileSync(new URL("../../../docs/meet-or-beat-scorecard.md", import.meta.url), "utf8").split("\n").filter((l) => /^\| \d+ \|/.test(l)).slice(0, 21).map((l) => l.split("|").slice(1, 3).map((x) => x.trim()));
    expect(ROWS.map((r) => [String(r.n), r.capability])).toEqual(defined);
    expect(rows.map((l) => l.split("|").slice(1, 3).map((x) => x.trim()))).toEqual(defined);
  });
  it("wins nothing while a side is unavailable", () => {
    for (const r of rows) expect(r).toContain("| Not enough evidence |");
    expect(rows.every((r) => r.includes("Unavailable ([2026-12-22]"))).toBe(true);
  });
  it("still has every row with no records at all", () => {
    expect(scorecard([], [], "ledger-desk-worker").split("\n").filter((l) => /^\| \d+ \|/.test(l))).toHaveLength(21);
  });
});

describe("run.md", () => {
  it("has one row per recorded run and names every failure", async () => {
    const rec = loadRecording();
    const text = await runReport(rec);
    const count = SUITE.cases.reduce((n, c) => n + (rec.runs[c.id]?.length ?? 0), 0);
    expect(text.split("\n").filter((l) => l.startsWith("| `l0-"))).toHaveLength(count);
    const broken = structuredClone(rec);
    broken.runs["l0-balance"][0].answer = "Balance 999,999 hai.";
    expect(await runReport(broken)).toMatch(/- `l0-balance`, run 1: /);
  });
});

describe("the worker's model", () => {
  it("never asks for more output than the cap", () => {
    expect(workerModels().getModel("groq", modelRef("openai/gpt-oss-120b").modelId)!.maxTokens).toBe(MAX_OUTPUT_TOKENS);
  });
});
