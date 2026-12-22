// Step 49: the financial model's core calculations (made-up assumptions).
import { describe, expect, it } from "vitest";
import { capTable, financialModel, scenarios, type Assumptions } from "../../reports/financial-model.ts";

const a = (v: unknown, source: "measured" | "assumed" = "assumed") => ({ value: v as never, source, note: "" });
const base: Assumptions = {
  startMonth: "2027-01",
  startingShops: a(1, "measured"),
  newShopsPerMonth: a(2),
  monthlyChurn: a(0.1),
  pricePkr: a("500.00", "measured"),
  variableCostPerShopPkr: a("100.00"),
  fixedCostsPkr: a({ hosting: "0.00", tools: "1000.00", expert: "1000.00" }),
  startingCashPkr: a("5000.00"),
};

describe("financialModel", () => {
  it("grows shops with churn floored, and adds cash exactly", () => {
    const m = financialModel(base, 3);
    // month 1: 1 shop; month 2: floor(0.9) + 2 = 2; month 3: floor(1.8) + 2 = 3
    expect(m.rows.map((r) => r.shops)).toEqual([1, 2, 3]);
    // net = 400 x shops - 2000: -1600, -1200, -800 -> cash 3400, 2200, 1400
    expect(m.rows.map((r) => r.cash)).toEqual(["3400.00", "2200.00", "1400.00"]);
  });
  it("works out break-even shops, rounding up", () => {
    expect(financialModel(base).breakEvenShops).toBe(5); // 2000 / 400
    expect(financialModel({ ...base, fixedCostsPkr: a({ tools: "2001.00" }) }).breakEvenShops).toBe(6);
  });
  it("has no break-even when each shop loses money", () => {
    expect(financialModel({ ...base, variableCostPerShopPkr: a("600.00") }).breakEvenShops).toBeNull();
  });
  it("names the month the cash runs out", () => {
    expect(financialModel({ ...base, startingCashPkr: a("1000.00") }).runOutMonth).toBe("2027-01");
  });
  it("carries every assumption's label", () => {
    expect(financialModel(base).labels).toMatchObject({ startingShops: "measured", pricePkr: "measured", monthlyChurn: "assumed" });
  });
  it("refuses churn outside 0..1", () => {
    expect(() => financialModel({ ...base, monthlyChurn: a(1.5) })).toThrow(/Churn/);
  });
  it("compares scenarios that change one assumption (fast: 1, 0+5=5, 4+5=9)", () => {
    const r = scenarios(base, [{ name: "slow", change: { newShopsPerMonth: a(0) } }, { name: "fast", change: { newShopsPerMonth: a(5) } }], 3);
    expect(r.map((x) => [x.name, x.endShops])).toEqual([["slow", 0], ["fast", 9]]);
  });
});

describe("capTable", () => {
  it("dilutes owners by the round and the pool", () => {
    const t = capTable({ founder: 70, partner: 30 }, { preMoneyPkr: "8000000.00", raisePkr: "2000000.00", poolPct: 10, investor: "investor" });
    expect(t).toEqual({ founder: 49, partner: 21, "option pool": 10, investor: 20 });
  });
  it("refuses shares that don't add up to 100", () => {
    expect(() => capTable({ founder: 60 }, { preMoneyPkr: "1.00", raisePkr: "1.00", poolPct: 0, investor: "x" })).toThrow(/100/);
  });
});
