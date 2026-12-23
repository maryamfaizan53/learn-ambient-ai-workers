import { describe, expect, it } from "vitest";
import { createMemoryFeedbackStore, createNeonFeedbackStore, looksPersonal, type FeedbackStore } from "../../src/feedback/feedback.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

const A = { companyId: "shop-a", userId: "owner-a" };
const B = { companyId: "shop-b", userId: "owner-b" };

describe("looksPersonal", () => {
  it.each(["call 0300 1234567", "+92 300-123-4567", "mail me at a@b.pk", "CNIC 42101-1234567-1"])("flags %s", (t) => expect(looksPersonal(t)).toBe(true));
  it.each(["Grocer A ko sahi hai? samajh nahi aya", "the close link expired after 3 days", "Rs 1500 wrong"])("allows %s", (t) => expect(looksPersonal(t)).toBe(false));
});

for (const [name, make] of [["memory", async () => createMemoryFeedbackStore()], ["neon (on PGlite)", async () => createNeonFeedbackStore(await pgliteTenantDb())]] as const) {
  describe(`feedback intake: ${name}`, () => {
    let s: FeedbackStore;
    it("records a structured item and lists it for the same shop only", async () => {
      s = await make();
      await s.add(A, { kind: "confusion", description: "owner did not understand the similar-name question", correlationId: "c-1" }, "founder");
      expect(await s.list(A)).toMatchObject([{ kind: "confusion", correlationId: "c-1", source: "founder" }]);
      expect(await s.list(B)).toEqual([]);
    });
    it("refuses personal details and unknown fields", async () => {
      s = await make();
      await expect(s.add(A, { kind: "bug", description: "customer 0300 1234567 got a wrong total" }, "founder")).rejects.toThrow(/phone/);
      await expect(s.add(A, { kind: "bug", description: "x", companyId: "shop-b" } as any, "founder")).rejects.toThrow();
      expect(await s.list(A)).toEqual([]);
    });
  });
}

import { apiV1 } from "../../src/api/v1.ts";
import { req, world } from "../tenant/helpers.ts";

describe("feedback through the API", () => {
  it("owner and staff can send; the company comes from the session; personal details are refused", async () => {
    const feedback = createMemoryFeedbackStore();
    const w = { ...world(), feedback };
    expect((await apiV1(w, req("/api/v1/feedback", "tok-a", { method: "POST", json: { kind: "request", description: "weekly total please" } }))).status).toBe(200);
    expect((await apiV1(w, req("/api/v1/feedback", "tok-a-staff", { method: "POST", json: { kind: "praise", description: "easy" } }))).status).toBe(200);
    expect((await apiV1(w, req("/api/v1/feedback", "tok-a", { method: "POST", json: { kind: "bug", description: "call 0300 1234567" } }))).status).toBe(400);
    expect((await apiV1(w, req("/api/v1/feedback", "tok-a", { method: "POST", json: { kind: "bug", description: "x", companyId: "shop-b" } }))).status).toBe(400);
    expect((await feedback.list(A)).map((f) => f.source)).toEqual(["owner", "staff"]);
    expect(await feedback.list(B)).toEqual([]);
  });
});
