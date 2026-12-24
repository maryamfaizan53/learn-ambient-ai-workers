// Step 25: usage rows and the weekly report, on made-up companies.
import { describe, expect, it } from "vitest";
import { createNeonUsageLog, usageDelta } from "../../src/usage/usage.ts";
import { weeklyReport } from "../../src/usage/report.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

const A = { companyId: "shop-a", userId: "owner-a" };
const B = { companyId: "shop-b", userId: "owner-b" };
const row = (jobId: string, kind: "entry" | "answer" | "question" = "entry") => ({ jobId, correlationId: `c-${jobId}`, kind, model: kind === "answer" ? null : "openai/gpt-oss-120b", tokensIn: 500, tokensOut: 100, costUsd: 0.0003 });

describe("usage rows (Postgres, forced RLS)", () => {
  it("one row per job; a retried job is not counted twice; a company reads only its own rows", async () => {
    const db = await pgliteTenantDb();
    const log = createNeonUsageLog(db);
    expect(await log.record(A, row("w1"))).toBe("recorded");
    expect(await log.record(A, row("w1"))).toBe("duplicate");
    await log.record(B, row("w9"));
    const mine = await log.list(A);
    expect(mine.map((r) => r.jobId)).toEqual(["w1"]);
    expect(mine[0].correlationId).toBe("c-w1");
    expect((await log.list(B)).map((r) => r.jobId)).toEqual(["w9"]);
  });
  it("the outcome is set later, only in the company's own rows", async () => {
    const db = await pgliteTenantDb();
    const log = createNeonUsageLog(db);
    await log.record(A, row("w1"));
    await log.record(B, row("w1"));
    await log.setOutcome(A, "w1", "accepted");
    expect((await log.list(A))[0].outcome).toBe("accepted");
    expect((await log.list(B))[0].outcome).toBeNull();
  });
  it("a job's tokens are the worker's totals after minus before", () => {
    expect(usageDelta({ input: 1000, output: 200, cost: 0.001 }, { input: 1508, output: 306, cost: 0.001317 })).toEqual({ tokensIn: 508, tokensOut: 106, costUsd: expect.closeTo(0.000317, 9) });
  });
});

describe("weekly report", () => {
  it("counts active shops, activation, cohort retention, cost per job and accepted without correction", () => {
    const shops = [{ companyId: "s1", signedUpAt: "2026-12-14T08:00:00Z" }, { companyId: "s2", signedUpAt: "2026-12-14T08:00:00Z" }];
    const e = (companyId: string, day: number, outcome: string | null = "accepted") => ({ companyId, kind: "entry", outcome, costUsd: 0.0003, createdAt: new Date(Date.UTC(2026, 11, 14 + day, 9)).toISOString() });
    const rows = [e("s1", 0), e("s1", 1), e("s1", 2), e("s1", 3), e("s1", 4), e("s2", 0, "discarded"), e("s1", 8), e("s2", 9)];
    const r = weeklyReport(rows, shops);
    expect(r.activation).toEqual({ activated: 1, of: 2 });
    expect(r.weeks).toEqual([{ week: "2026-12-14", activeCompanies: 1, jobs: 6 }, { week: "2026-12-21", activeCompanies: 2, jobs: 2 }]);
    expect(r.retention[0].activeShare).toEqual({ "2026-12-14": 0.5, "2026-12-21": 1 });
    expect(r.costPerJobUsd).toBeCloseTo(0.0003, 9);
    expect(r.acceptedWithoutCorrection).toBeCloseTo(7 / 8, 9);
  });
});
