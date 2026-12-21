// Step 48: the weekly pipeline report (made-up leads).
import { describe, expect, it } from "vitest";
import { pipelineReport, type Lead } from "../../reports/pipeline.ts";

const leads: Lead[] = [
  { label: "shop 1", segment: "kiryana", channel: "referral", stage: "paying", minutes: 30 },
  { label: "shop 2", segment: "kiryana", channel: "referral", stage: "pilot", minutes: 30 },
  { label: "shop 3", segment: "kiryana", channel: "referral", stage: "paying", minutes: 60 },
  { label: "shop 4", segment: "pharmacy", channel: "visit", stage: "contacted", minutes: 45, cashPkr: "200.00" },
];

describe("pipelineReport", () => {
  it("counts leads by segment and stage", () => {
    const r = pipelineReport({ week: "2026-W51", leads, founderRatePerHourPkr: "400.00" });
    expect(r.bySegment).toEqual([
      { segment: "kiryana", total: 3, contacted: 0, replied: 0, demo: 0, pilot: 1, paying: 2, lost: 0 },
      { segment: "pharmacy", total: 1, contacted: 1, replied: 0, demo: 0, pilot: 0, paying: 0, lost: 0 },
    ]);
  });
  it("works out CAC per channel from minutes and cash, exactly", () => {
    const r = pipelineReport({ week: "2026-W51", leads, founderRatePerHourPkr: "400.00" });
    // referral: 120 min x Rs 400/h = Rs 800, 2 won -> Rs 400 each
    expect(r.cacByChannel).toEqual([
      { channel: "referral", leads: 3, won: 2, minutes: 120, costPkr: "800.00", cacPkr: "400.00" },
      { channel: "visit", leads: 1, won: 0, minutes: 45, costPkr: "500.00", cacPkr: null },
    ]);
  });
  it("refuses a lead labelled with a name", () => {
    expect(() => pipelineReport({ week: "2026-W51", leads: [{ ...leads[0], label: "Bilal Store" }], founderRatePerHourPkr: "400.00" })).toThrow(/shop n/);
  });
  it("refuses a bad week", () => {
    expect(() => pipelineReport({ week: "2026-51", leads, founderRatePerHourPkr: "400.00" })).toThrow(/week/);
  });
});
