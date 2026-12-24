// Step 35: the public status page holds no shop data and says when the database doesn't answer.
import { describe, expect, it } from "vitest";
import { statusPage } from "../../src/ops/status.ts";

describe("status page", () => {
  it("says working when the database answers", async () => {
    const r = await statusPage(async () => {}, "b1f601fc-adfb");
    expect(r.status).toBe(200);
    expect(await r.text()).toContain("Ledger Desk: working");
  });
  it("answers 503 and says so when the database doesn't", async () => {
    const r = await statusPage(async () => { throw new Error("password authentication failed for user x at host y"); }, "v");
    expect(r.status).toBe(503);
    const t = await r.text();
    expect(t).toContain("Database: not answering");
    expect(t).not.toContain("password"); // never leaks the error
  });
});
