// Step 42: the weekly brief. Made-up shops and numbers only.
import { describe, expect, it } from "vitest";
import { lastWeekStart, weeklyBrief, type BriefRow } from "../../src/ops/weekly-brief.ts";

const row = (companyId: string, day: string, outcome: string | null = "accepted", durationMs = 20_000): BriefRow =>
  ({ companyId, kind: "entry", outcome, costUsd: 0.001, durationMs, createdAt: `${day}T06:00:00Z` });

describe("weekly brief", () => {
  it("counts this week against last week, with no names, and warns when shops stop", () => {
    const rows = [
      row("org-a", "2026-12-08"), row("org-b", "2026-12-09"), row("org-c", "2026-12-10", "corrected"),
      row("org-a", "2026-12-15"), row("org-a", "2026-12-16", "corrected", 90_000), row("org-b", "2026-12-17"),
    ];
    const b = weeklyBrief({ weekStart: "2026-12-15", rows, payments: [{ amount: "500.00", paidAt: "2026-12-15T20:50:00Z" }], funnel: { contacted: 2 } });
    expect(b.thisWeek).toMatchObject({ activeShops: 2, entries: 3, payments: 1, paid: "500.00" });
    expect(b.thisWeek.firstHaan).toBeCloseTo(2 / 3);
    expect(b.text).toMatch(/Active shops: 2 \(-1 vs last week\)/);
    expect(b.text).toMatch(/Replies within 1 minute: 67% of 3 timed/);
    expect(b.text).toMatch(/contacted 2, demo 0/);
    expect(b.text).toMatch(/Watch: fewer active shops/);
    expect(b.text).not.toMatch(/org-/);
  });
  it("the Monday 8 AM run covers the 7 days just ended", () => {
    expect(lastWeekStart(new Date("2026-12-21T03:00:00Z"))).toBe("2026-12-14"); // Mon 21 Dec, 8 AM Karachi
  });
});
