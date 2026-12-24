// Step 18: the workload model's arithmetic, its labels, and the committed page against its inputs.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { breakEvenVolume, contribution, month, perAccepted, shopsToCover, type Inputs } from "../../reports/workload.ts";
import { MONITORING } from "../../src/allowance/plan.ts";
import { report } from "../../scripts/workload.ts";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const day = (o: object) => ({ events: 0, sort: 0, draft: 0, brief: 1, email: 0, monitoring: 1, tasks: 0, alerts: 0, ...o });
const I: Inputs = {
  busy: day({ sort: 4, draft: 2, email: 3, monitoring: 3, tasks: 1 }), quiet: day({ sort: 1, email: 1 }), busyDays: 2, quietDays: 20,
  tokens: { sort: { in: 1000, out: 0 }, draft: { in: 1000, out: 0 }, brief: { in: 1000, out: 0 } }, usdIn: 1, usdOut: 1, retries: 1,
  runtimeUsd: 0.01, founderMinutes: 6, founderRatePkr: "100.00", ownerMinutes: 6, ownerRatePkr: "100.00", usdToPkr: "100",
};
describe("the workload model", () => {
  it("adds up by hand", () => {
    // 28 sorts, 4 drafts and 22 briefs at $0.001 are $0.054, Rs 5.40; runtime Rs 1; six minutes at Rs 100 are Rs 10.
    expect(month(I, 1)).toMatchObject({ requests: 54, email: 26, monitoring: 26, modelPkr: "5.40", runtimePkr: "1.00", founderPkr: "10.00", costPkr: "16.40" });
    // Three times the mail, the same 22 briefs.
    expect(month(I, 3)).toMatchObject({ requests: 118, briefs: 22, monitoring: 34, costPkr: "24.80" });
  });
  it("stops sorting at the allowance, and never what is urgent", () => {
    const held = month(I, 10, { email: 50, monitoring: 100 });
    expect(held.email).toBe(50);
    expect(held.monitoring).toBe(62);
    expect(held.requests).toBeLessThan(month(I, 10).requests);
    expect(held.requests).toBeGreaterThanOrEqual(40 + 22); // every draft and every brief
  });
  it("prices one accepted task with the owner's minutes, and gives none for a duty that opened nothing", () => {
    expect(perAccepted(I, month(I, 1)).bills).toMatchObject({ count: 2, modelPkr: "1.60", ownerPkr: "10.00" });
    expect(perAccepted({ ...I, busyDays: 0 }, month({ ...I, busyDays: 0 }, 1)).bills).toBeNull();
  });
  it("finds the volume that uses up a price, and says never when nothing is left", () => {
    expect(contribution("20.00", month(I, 1))).toBe("3.60");
    const v = breakEvenVolume(I, "50.00")!;
    expect(Math.abs(Number(contribution("50.00", month(I, v))))).toBeLessThan(0.05);
    expect(breakEvenVolume(I, "5.00")).toBeNull();
    expect(shopsToCover(I, "16.40", 5)).toBeNull();
    expect(shopsToCover(I, "116.40", 5)).toBe(5);
  });
  it("labels every input, and the page is what the inputs give", () => {
    const w = parse(read("benchmarks/workload.yaml"));
    for (const [part, group] of Object.entries(w)) for (const [k, v] of Object.entries(group as object)) {
      if (Array.isArray(v)) continue;
      expect(["measured", "documented", "counted", "decided", "estimate"], `${part}.${k}`).toContain(v.label);
      expect(v.from, `${part}.${k}`).toBeTruthy();
    }
    expect(w.money.prices_pkr).toHaveLength(5);
    expect(w.money.prices_pkr).toContain(MONITORING.pricePkr);
    expect(read("benchmarks/workload.md")).toBe(report(JSON.parse(read("benchmarks/workload-counts.json"))));
  });
  it("PRICE.md calls every comparison with the products an estimate, and claims no compute", () => {
    const p = read("PRICE.md");
    expect(p).toContain("This comparison is an estimate");
    expect(p).toContain("neither vendor publishes how much compute a plan gets");
  });
});
