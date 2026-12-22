import { describe, expect, it } from "vitest";
import { checkQboEnv } from "../../scripts/qbo-env-check.ts";

const longToken = "eyJ" + "a".repeat(300);
describe("checkQboEnv (step 45, never prints the token)", () => {
  it("passes good values and shows only the length and first 4 characters", () => {
    const r = checkQboEnv({ QBO_SANDBOX_TOKEN: longToken, QBO_SANDBOX_REALM: "1234567890123456", QBO_SANDBOX_ITEM: "1" });
    expect(r.ok).toBe(true);
    expect(r.lines.join("\n")).not.toContain(longToken.slice(0, 20));
    expect(r.lines.join("\n")).toContain("303 characters");
  });
  it("flags quotes, a trailing comma, a name for the item and a missing realm", () => {
    const r = checkQboEnv({ QBO_SANDBOX_TOKEN: `"${longToken}",`, QBO_SANDBOX_REALM: "", QBO_SANDBOX_ITEM: "Sandbox Company_US_1" });
    expect(r.ok).toBe(false);
    const t = r.lines.join("\n");
    expect(t).toMatch(/quote/); expect(t).toMatch(/comma/); expect(t).toMatch(/REALM/); expect(t).toMatch(/ITEM/);
  });
});
