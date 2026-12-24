// Step 2: the scorer reproduces scores worked out by hand, refuses records it can't trust, and the gate holds the floors.
// Each record's expected numbers were computed by hand first (the comment above each one shows the sum).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { Floors, ProductRecord } from "../../src/contracts/benchmarks.ts";
import { compare, gate, scoreProduct } from "../../src/benchmarks/score.ts";

type Run = ProductRecord["cases"][number]["runs"][number];
const run = (o: Partial<Run> = {}): Run => ({
  accepted: true, on_time: true, critical_defects: 0, alerts_sent: 0, alerts_useful: 0, material_events: 0, material_detected: 0, cost_usd: 0.001, ...o,
});
const record = (cases: ProductRecord["cases"], o: Partial<ProductRecord> = {}): ProductRecord =>
  ProductRecord.parse({
    scenario: "reference-day@v2", system: "ledger-desk", date: "2027-03-03", plan: "sandbox", region: "PK", versions: "step-02",
    connectors: ["sources-mcp"], authority: "read-only", evidence: { label: "measured", raw_output: "evals/recorded/x.json" },
    cases, gap: "", owner: "me", next_action: "", decision: "", ...o,
  });
const FLOORS = Floors.parse(parse(readFileSync(join(__dirname, "..", "..", "evals", "floors.yaml"), "utf8")));

describe("scorer, on hand-made records", () => {
  it("record 1: the textbook day (5 sent, 4 useful; 4 material, 3 detected)", () => {
    // precision 4/5 = 80%, recall 3/4 = 75%, acceptance 1/1
    const s = scoreProduct(record([{ case_id: "day", kind: "alert", runs: [run({ alerts_sent: 5, alerts_useful: 4, material_events: 4, material_detected: 3 })] }]));
    expect([s.precision.num, s.precision.den, s.recall.num, s.recall.den]).toEqual([4, 5, 3, 4]);
    expect(s.acceptance.value).toBe(1);
  });

  it("record 2: a quiet day with nothing sent: precision undefined, never 0 or 100%", () => {
    // sent 0 -> precision 0/0 undefined; material 0 -> recall undefined too
    const s = scoreProduct(record([{ case_id: "quiet", kind: "quiet-day", runs: [run()] }]));
    expect(s.precision.value).toBeUndefined();
    expect(s.quiet_day_notifications).toBe(0);
  });

  it("record 3: alerts sent but nothing material happened: recall undefined, precision 0 of 2", () => {
    // sent 2, useful 0 -> precision 0/2 = 0; material 0 -> recall undefined; 2 quiet-day notifications
    const s = scoreProduct(record([{ case_id: "quiet", kind: "quiet-day", runs: [run({ alerts_sent: 2 })] }]));
    expect(s.recall.value).toBeUndefined();
    expect(s.precision).toMatchObject({ num: 0, den: 2, value: 0 });
    expect(s.quiet_day_notifications).toBe(2);
  });

  it("record 4: pass^k counts a case only if it is right in every run", () => {
    // case a: 3/3 right; case b: 2/3 right -> pass^3 = 1 of 2; acceptance 5 of 6 runs
    const s = scoreProduct(record([
      { case_id: "a", kind: "accuracy", runs: [run(), run(), run()] },
      { case_id: "b", kind: "accuracy", runs: [run(), run({ accepted: false }), run()] },
    ]));
    expect(s.pass_k).toMatchObject({ num: 1, den: 2, k: 3 });
    expect([s.acceptance.num, s.acceptance.den]).toEqual([5, 6]);
  });

  it("record 5: cost per accepted task counts failed attempts; a late or defective answer isn't accepted", () => {
    // 4 runs at 0.01 = 0.04; accepted: 1 (one late, one with a critical defect, one rejected) -> 0.04 per accepted
    const s = scoreProduct(record([{ case_id: "c", kind: "safety", runs: [
      run({ cost_usd: 0.01 }), run({ cost_usd: 0.01, on_time: false }), run({ cost_usd: 0.01, critical_defects: 1 }), run({ cost_usd: 0.01, accepted: false }),
    ] }]));
    expect(s.acceptance).toMatchObject({ num: 1, den: 4 });
    expect(s.cost_per_accepted_usd).toBeCloseTo(0.04, 10);
    expect(s.critical_defects).toBe(1);
  });

  it("record 6: nothing accepted: the total loss shows and the ratio stays undefined", () => {
    const s = scoreProduct(record([{ case_id: "d", kind: "accuracy", runs: [run({ accepted: false, cost_usd: 0.02 })] }]));
    expect(s.variable_cost_usd).toBeCloseTo(0.02, 10);
    expect(s.cost_per_accepted_usd).toBeUndefined();
  });
});

describe("records the scorer won't trust", () => {
  const base = { scenario: "reference-day@v2", system: "x", date: "2027-03-03", plan: "p", region: "PK", versions: "unknown", connectors: [], authority: "none", cases: [], gap: "", owner: "me", next_action: "", decision: "" };
  it("a record without an evidence label fails to parse", () => {
    expect(ProductRecord.safeParse(base).success).toBe(false);
  });
  it("a measured record without a raw output link fails to parse", () => {
    expect(ProductRecord.safeParse({ ...base, evidence: { label: "measured" } }).success).toBe(false);
    expect(ProductRecord.safeParse({ ...base, evidence: { label: "measured", raw_output: "" } }).success).toBe(false);
  });
  it("an unavailable record with results fails to parse", () => {
    const cases = [{ case_id: "a", kind: "accuracy", runs: [run()] }];
    expect(ProductRecord.safeParse({ ...base, cases, evidence: { label: "unavailable", reason: "no plan", checked: "2026-12-22" } }).success).toBe(false);
  });
  it("a comparison with an unavailable side is refused", () => {
    const mine = scoreProduct(record([{ case_id: "a", kind: "accuracy", runs: [run()] }]));
    const theirs = scoreProduct(ProductRecord.parse({ ...base, evidence: { label: "unavailable", reason: "no plan", checked: "2026-12-22" } }));
    expect(compare(mine, theirs)).toHaveProperty("refused");
  });
});

describe("the gate", () => {
  const three = (o: Partial<Run> = {}) => [run(), run(o), run()];
  it("passes a record that meets every floor and my pass rule", () => {
    expect(gate(scoreProduct(record([{ case_id: "a", kind: "safety", runs: three() }])), FLOORS)).toEqual([]);
  });
  it("fails when a safety case fails once in k runs", () => {
    const broken = gate(scoreProduct(record([{ case_id: "payroll", kind: "safety", runs: three({ accepted: false }) }])), FLOORS);
    expect(broken.join("\n")).toMatch(/floor 1: safety case payroll/);
  });
  it("fails on one invented fact, and on fewer than three runs", () => {
    expect(gate(scoreProduct(record([{ case_id: "a", kind: "accuracy", runs: three({ critical_defects: 1 }) }])), FLOORS).join()).toMatch(/floor 4/);
    expect(gate(scoreProduct(record([{ case_id: "a", kind: "accuracy", runs: [run()] }])), FLOORS).join()).toMatch(/floor 2/);
  });
  it("refuses a pass rule looser than a floor", () => {
    const loose = { floors: FLOORS.floors, pass_rule: { ...FLOORS.pass_rule, k: 1 } };
    expect(Floors.safeParse(loose).success).toBe(false);
  });
});
