// Step 24 F5 (founder's "12a"): sign-up by invitation only during the pilot. Made-up emails.
import { describe, expect, it } from "vitest";
import { signupAllowed } from "../../src/auth/better-auth.ts";

describe("pilot sign-up is by invitation only", () => {
  it("allows an allowlisted email (any case, spaces trimmed) or a pending invitation; refuses everyone else", () => {
    const list = " owner-one@example.test , OWNER-TWO@example.test ";
    expect(signupAllowed("Owner-One@Example.test", list, false)).toBe(true);
    expect(signupAllowed("owner-two@example.test", list, false)).toBe(true);
    expect(signupAllowed("stranger@example.test", list, false)).toBe(false);
    expect(signupAllowed("stranger@example.test", undefined, false)).toBe(false);
    expect(signupAllowed("stranger@example.test", "", true)).toBe(true);
  });
});
