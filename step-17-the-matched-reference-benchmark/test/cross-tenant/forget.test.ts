import { describe, expect, it } from "vitest";
import { forgetConversations } from "../../src/deletion/forget-route.ts";

const TOKEN = "t".repeat(40);
const call = (token: string | null, body: unknown) => new Request("https://ledger.test/admin/forget-conversations", {
  method: "POST", headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), "content-type": "application/json" }, body: JSON.stringify(body),
});

describe("forget-conversations (founder-only)", () => {
  it("is off without a configured token, and refuses a wrong one", async () => {
    const forgot: string[] = [];
    const f = async (c: string, u: string) => { forgot.push(`${c}/${u}`); return "deleted" as const; };
    expect((await forgetConversations(undefined, f, call(TOKEN, { companyId: "shop-a", userIds: ["u1"] }))).status).toBe(404);
    expect((await forgetConversations(TOKEN, f, call("x".repeat(40), { companyId: "shop-a", userIds: ["u1"] }))).status).toBe(401);
    expect((await forgetConversations(TOKEN, f, call(null, { companyId: "shop-a", userIds: ["u1"] }))).status).toBe(401);
    expect(forgot).toEqual([]);
  });
  it("deletes each named member's conversation in that company only, and refuses extra fields", async () => {
    const forgot: string[] = [];
    const f = async (c: string, u: string) => { forgot.push(`${c}/${u}`); return "deleted" as const; };
    const r = await forgetConversations(TOKEN, f, call(TOKEN, { companyId: "shop-a", userIds: ["u1", "u2"] }));
    expect(r.status).toBe(200);
    expect(forgot).toEqual(["shop-a/u1", "shop-a/u2"]);
    expect((await forgetConversations(TOKEN, f, call(TOKEN, { companyId: "shop-a", userIds: ["u1"], also: "shop-b" }))).status).toBe(400);
  });
});
