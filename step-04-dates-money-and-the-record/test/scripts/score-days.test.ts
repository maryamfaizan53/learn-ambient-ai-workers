// The dates and resume rows must tell the same story as run.md: a failed day stays failed.
import { describe, expect, it } from "vitest";
import { ModelRecord } from "../../src/contracts/benchmarks.ts";
import { allDays } from "../../scripts/score-days.ts";

describe("the dates and resume rows of the model record", () => {
  it("has both rows for every recorded day, on both providers, and keeps the first day's failure", () => {
    const rows = ModelRecord.parse({ entries: allDays() }).entries;
    expect(rows.map((r) => `${r.provider} ${r.duty} ${r.accepted} of ${r.runs}`)).toEqual([
      "workers-ai dates 0 of 1", "workers-ai resume 1 of 1",
      "workers-ai dates 1 of 1", "workers-ai resume 1 of 1",
      "groq-gateway dates 1 of 1", "groq-gateway resume 1 of 1",
    ]);
    expect(rows.every((r) => r.critical_defects === 0)).toBe(true);
    expect(rows[0].notes).toContain("08:30: ask the supplier to accept Monday 8 March");
    expect(rows[4]).toMatchObject({ tokens: { input: 1528, output: 3011 }, latency_ms: { median: 4271, p95: 4271 } });
  });
});
