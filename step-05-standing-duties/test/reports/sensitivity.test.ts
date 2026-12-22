// Step 36: sensitivity of a shop's contribution (made-up numbers).
import { describe, expect, it } from "vitest";
import { priceFloor, sensitivity, type Base } from "../../reports/sensitivity.ts";

const base: Base = { revenuePkr: "500.00", jobs: 90, modelCostPerJobPkr: "0.50", runtimePerJobPkr: "0.10", reviewMinutesPerJob: 1, reviewerCostPerHourPkr: "300.00", reviewRate: 1 };

describe("sensitivity", () => {
  it("computes the base exactly: 500 - 45 model - 9 runtime - 450 review = -4.00", () => {
    expect(sensitivity(base, []).base).toBe("-4.00");
  });
  it("shows each change against the base, one at a time", () => {
    const r = sensitivity(base, [{ kind: "review_rate", to: 0.2 }, { kind: "model_cost", factor: 2 }, { kind: "context_length", factor: 0.5 }]);
    expect(r.rows.map((x) => [x.change, x.contribution, x.difference])).toEqual([
      ["review rate 100% -> 20%", "356.00", "360.00"],
      ["model cost x2", "-49.00", "-45.00"],
      ["context length x0.5", "18.50", "22.50"],
    ]);
  });
  it("gives the price floor for a 50% and a 70% margin", () => {
    expect(priceFloor(base, 0.5)).toBe("1008.00");
    expect(priceFloor(base, 0.7)).toBe("1680.00");
  });
  it("refuses a review rate outside 0 to 1", () => {
    expect(() => sensitivity({ ...base, reviewRate: 2 }, [])).toThrow();
  });
});
