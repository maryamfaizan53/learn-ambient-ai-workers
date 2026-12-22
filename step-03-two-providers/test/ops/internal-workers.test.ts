// Step 46: the company's own workers (founder's "19a"), their role contracts and escalations. Recorded counts only.
import { describe, it, expect } from "vitest";
import { dailyCount, INTERNAL_TENANT, INTERNAL_WORKERS, mayDo, monthlyFinance, worker } from "../../src/ops/internal-workers.ts";

const NOW = new Date("2026-12-20T19:30:00Z");
const day = (over: Partial<Parameters<typeof dailyCount>[1][number]>) => ({ companyId: "org_b", proposed: 3, posted: 3, waitingOver24h: 0, unknown: 0, lastEntryAt: "2026-12-20T10:00:00Z", ...over });

describe("the registry and role contracts", () => {
  it("two active workers of the internal tenant, each with escalation paths to a person and a time", () => {
    expect(INTERNAL_WORKERS.map((w) => [w.id, w.tenant, w.status])).toEqual([["daily-count", INTERNAL_TENANT, "active"], ["monthly-finance", INTERNAL_TENANT, "active"]]);
    for (const w of INTERNAL_WORKERS) for (const e of Object.values(w.mustEscalate)) expect(e.withinHours).toBeGreaterThan(0);
  });
  it("an action outside the contract is refused: the daily count may not read payments", () => {
    expect(mayDo(worker("daily-count"), "read_payments")).toBe(false);
    expect(mayDo(worker("monthly-finance"), "read_payments")).toBe(true);
  });
});

describe("daily count", () => {
  it("a quiet day with nothing stuck needs nobody", () => {
    const r = dailyCount("2026-12-20", [day({})], NOW);
    expect(r.escalations).toEqual([]);
    expect(r.text).toContain("Nothing needs a person.");
  });
  it("escalates an unknown outcome to the founder within 2 hours, a day-old waiting entry within 24", () => {
    const r = dailyCount("2026-12-20", [day({ unknown: 1, waitingOver24h: 2 })], NOW);
    expect(r.escalations.map((e) => [e.to, e.withinHours])).toEqual([["founder", 2], ["founder", 24]]);
  });
  it("a shop quiet for 3 days goes to the founding partner, who knows the owner", () => {
    const r = dailyCount("2026-12-20", [day({ proposed: 0, posted: 0, lastEntryAt: "2026-12-16T10:00:00Z" })], NOW);
    expect(r.escalations).toEqual([{ to: "founding_partner", withinHours: 48, reason: "shop 1: no entry for 3 days or more" }]);
  });
  it("never names a shop: ids are replaced by 'shop n' in a fixed order", () => {
    const r = dailyCount("2026-12-20", [day({ companyId: "org_zz" }), day({ companyId: "org_aa", unknown: 1 })], NOW);
    expect(r.text).not.toContain("org_");
    expect(r.escalations[0].reason).toMatch(/^shop 1:/);
  });
});

describe("monthly finance", () => {
  it("adds money exactly and converts cost with the founder's rate", () => {
    const r = monthlyFinance("2026-12", [{ companyId: "a", paid: "500.00", costUsd: 0.5, entries: 40, plan: "paid" }, { companyId: "b", paid: "0.00", costUsd: 0.1, entries: 5, plan: "pilot" }], 280);
    expect(r.totals).toEqual({ paid: "500.00", costPkr: "168.00", margin: "332.00" });
    expect(r.escalations).toEqual([]);
  });
  it("escalates a paying shop that costs more than it pays, and a shop working with no plan", () => {
    const r = monthlyFinance("2026-12", [{ companyId: "a", paid: "100.00", costUsd: 1, entries: 90, plan: "paid" }, { companyId: "b", paid: "0.00", costUsd: 0, entries: 3, plan: "none" }], 280);
    expect(r.escalations.map((e) => e.reason)).toEqual(["shop 1 cost more than it paid this month", "shop 2 sent 3 entries with no paid or pilot plan"]);
  });
  it("refuses to run without the founder's dollar rate (never guessed)", () => {
    expect(() => monthlyFinance("2026-12", [], 0)).toThrow(/USD_TO_PKR/);
  });
});
