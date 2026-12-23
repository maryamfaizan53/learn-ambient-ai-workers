// Step 35: the founder's two service levels.
import { describe, expect, it } from "vitest";
import { alerts, listLevel, replyLevel } from "../../src/ops/service-levels.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { createNeonUsageLog } from "../../src/usage/usage.ts";

describe("service levels", () => {
  it("reply within 1 minute: counts only timed entry jobs", () => {
    const r = replyLevel([
      { kind: "entry", durationMs: 4_000 }, { kind: "entry", durationMs: 59_999 }, { kind: "entry", durationMs: 75_000 },
      { kind: "answer", durationMs: 90_000 }, { kind: "entry" },
    ]);
    expect(r).toMatchObject({ measured: 3, withinTarget: 2, met: false });
  });
  it("the night list is on time until 12:45 AM Karachi after its day", () => {
    const l = listLevel([{ day: "2026-12-16", queuedAt: "2026-12-16T19:31:00Z" }, { day: "2026-12-16", queuedAt: "2026-12-16T19:50:00Z" }]);
    expect(l).toMatchObject({ measured: 2, onTime: 1, met: false });
  });
  it("no data is not a breach, and a breach names only the level", () => {
    expect(replyLevel([]).met).toBeNull();
    expect(alerts(replyLevel([{ kind: "entry", durationMs: 120_000 }]), listLevel([]))).toEqual(["Replies: only 0% within 1 minute (target 95%)"]);
  });
  it("usage rows keep each job's duration", async () => {
    const log = createNeonUsageLog(await pgliteTenantDb());
    const ctx = { companyId: "shop-a", userId: "owner-a" };
    await log.record(ctx, { jobId: "m1", correlationId: "c1", kind: "entry", model: null, tokensIn: 0, tokensOut: 0, costUsd: 0, durationMs: 3_200 });
    expect((await log.list(ctx))[0].durationMs).toBe(3_200);
  });
});
