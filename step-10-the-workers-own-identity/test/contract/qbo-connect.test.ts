// Step 45: the owner connects their own QuickBooks; the callback can only attach it to the shop that started it.
import { describe, it, expect } from "vitest";
import { qboConnectRoute, type QboConnectDeps } from "../../src/dsor/qbo-connect-route.ts";
import { mintApprovalToken } from "../../src/approvals/links.ts";

const SECRET = "s".repeat(40);
const owner = { ctx: { companyId: "shop-a", userId: "owner-a" }, role: "owner" as const };
function deps(who: typeof owner | { ctx: { companyId: string; userId: string }; role: "staff" | "owner" } = owner) {
  const saved: unknown[] = [];
  const d: QboConnectDeps = {
    tenant: async () => ({ ok: true, tenant: who as any }), secret: SECRET, clientId: "cid", redirectUri: "https://x/connect/quickbooks/callback",
    authorizeUrl: (state) => `https://intuit.example/auth?state=${encodeURIComponent(state)}`,
    exchange: async () => ({ access: "a", refresh: "r", expiresInSeconds: 3600 }),
    save: async (t, c) => { saved.push([t.ctx.companyId, c.realmId]); }, activate: async () => true, audit: async () => {},
  };
  return { d, saved };
}
const get = (path: string) => new Request(`https://x${path}`);

describe("connect QuickBooks (owner only)", () => {
  it("staff are refused", async () => {
    expect((await qboConnectRoute(deps({ ctx: { companyId: "shop-a", userId: "staff-a" }, role: "staff" }).d, get("/connect/quickbooks"))).status).toBe(403);
  });
  it("the owner is sent to Intuit with a signed state", async () => {
    const r = await qboConnectRoute(deps().d, get("/connect/quickbooks"));
    expect(r.status).toBe(302);
    expect(r.headers.get("location")).toMatch(/^https:\/\/intuit\.example\/auth\?state=/);
  });
  it("a callback whose state was made for another shop is refused and saves nothing", async () => {
    const { d, saved } = deps();
    const state = await mintApprovalToken(SECRET, { companyId: "shop-b", userId: "owner-b", action: "connect_quickbooks", ref: "qbo" }, 600);
    const r = await qboConnectRoute(d, get(`/connect/quickbooks/callback?code=c&realmId=123&state=${encodeURIComponent(state)}`));
    expect(r.status).toBe(403);
    expect(saved).toEqual([]);
  });
  it("a valid callback saves the connection for the signed-in shop, still switched off", async () => {
    const { d, saved } = deps();
    const state = await mintApprovalToken(SECRET, { companyId: "shop-a", userId: "owner-a", action: "connect_quickbooks", ref: "qbo" }, 600);
    const r = await qboConnectRoute(d, get(`/connect/quickbooks/callback?code=c&realmId=123&state=${encodeURIComponent(state)}`));
    expect(r.status).toBe(200);
    expect(await r.text()).toContain("not used yet");
    expect(saved).toEqual([["shop-a", "123"]]);
  });
  it("activate needs a QuickBooks item id, or null to switch off", async () => {
    const post = (b: unknown) => new Request("https://x/connect/quickbooks/activate", { method: "POST", body: JSON.stringify(b) });
    expect((await qboConnectRoute(deps().d, post({ itemId: "abc" }))).status).toBe(400);
    expect(await (await qboConnectRoute(deps().d, post({ itemId: "42" }))).json()).toEqual({ adapter: "quickbooks" });
    expect(await (await qboConnectRoute(deps().d, post({ itemId: null }))).json()).toEqual({ adapter: "native-neon" });
  });
});
