// Step 36: the monthly contribution statement, from usage rows. Written before the code (seen failing first).
import { describe, expect, it } from "vitest";
import { contribution } from "../../reports/contribution.ts";

const rows = [
  { companyId: "shop-a", kind: "entry", worker: "udhaar", costUsd: 0.002, runtimeUsd: 0.001, createdAt: "2026-12-14T10:00:00Z" },
  { companyId: "shop-a", kind: "entry", worker: "udhaar", costUsd: 0.002, runtimeUsd: 0.001, createdAt: "2026-12-15T10:00:00Z" },
  { companyId: "shop-b", kind: "close", worker: "close", costUsd: 0.01, runtimeUsd: 0.004, createdAt: "2026-12-15T11:00:00Z" },
  { companyId: "shop-a", kind: "entry", worker: "udhaar", costUsd: 9, runtimeUsd: 9, createdAt: "2026-11-30T23:59:59Z" }, // other month
];

describe("contribution statement", () => {
  const s = contribution({
    month: "2026-12", rows,
    revenue: { "shop-a": "500.00", "shop-b": "0.00" },
    reviewMinutes: { "shop-a": 30, "shop-b": 10 },
    reviewerCostPerHour: "300.00", usdToPkr: "280", platformCostPkr: "100.00",
  });
  it("counts only the month's rows, per shop, in PKR with two decimals", () => {
    const a = s.customers.find((c) => c.companyId === "shop-a")!;
    expect(a.modelCost).toBe("1.12"); // 0.004 USD * 280
    expect(a.runtime).toBe("0.56");
    expect(a.review).toBe("150.00");
    expect(a.contributionI).toBe("348.32");
  });
  it("splits platform cost by share of jobs for Contribution II", () => {
    const a = s.customers.find((c) => c.companyId === "shop-a")!;
    const b = s.customers.find((c) => c.companyId === "shop-b")!;
    expect(a.platformShare).toBe("66.67");
    expect(b.platformShare).toBe("33.33");
    expect(a.contributionII).toBe("281.65");
  });
  it("shows a negative contribution honestly when there is no revenue", () => {
    const b = s.customers.find((c) => c.companyId === "shop-b")!;
    expect(b.contributionI.startsWith("-")).toBe(true);
  });
  it("totals per worker", () => {
    expect(s.workers.map((w) => w.worker).sort()).toEqual(["close", "udhaar"]);
  });
  it("refuses a month that is not YYYY-MM", () => {
    expect(() => contribution({ month: "Dec", rows, revenue: {}, reviewMinutes: {}, reviewerCostPerHour: "0", usdToPkr: "280", platformCostPkr: "0" })).toThrow();
  });
});
