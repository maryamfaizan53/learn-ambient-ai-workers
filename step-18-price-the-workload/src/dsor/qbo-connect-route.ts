// Step 45: the owner connects their own QuickBooks company. Owner only (roles table), company from the sign-in.
//   GET  /connect/quickbooks            -> Intuit's consent screen (state: a signed, 10-minute token for this owner and shop)
//   GET  /connect/quickbooks/callback   -> exchanges the code, saves the sealed tokens (adapter still OFF)
//   POST /connect/quickbooks/activate   {"itemId":"..."} switches the adapter on; {"itemId":null} switches it off
import { mintApprovalToken, readApprovalToken } from "../approvals/links.ts";
import { may } from "../auth/roles.ts";
import type { Tenant } from "../tenant/tenant.ts";

export type QboConnectDeps = {
  tenant: (req: Request) => Promise<{ ok: true; tenant: Tenant } | { ok: false; status: number; reason: string }>;
  secret: string;
  clientId: string;
  redirectUri: string;
  authorizeUrl: (state: string) => string;
  exchange: (code: string) => Promise<{ access: string; refresh: string; expiresInSeconds: number }>;
  save: (t: Tenant, c: { realmId: string; access: string; refresh: string; expiresInSeconds: number }) => Promise<void>;
  activate: (t: Tenant, itemId: string | null) => Promise<boolean>;
  audit: (t: Tenant, detail: Record<string, string>) => Promise<void>;
};

export async function qboConnectRoute(deps: QboConnectDeps, req: Request): Promise<Response> {
  const url = new URL(req.url);
  const t = await deps.tenant(req);
  if (!t.ok) return new Response(t.reason, { status: t.status });
  if (!may(t.tenant.role, "connect_quickbooks")) return new Response("Only the shop's owner can connect QuickBooks.", { status: 403 });
  const { ctx } = t.tenant;

  if (req.method === "GET" && url.pathname === "/connect/quickbooks") {
    const state = await mintApprovalToken(deps.secret, { companyId: ctx.companyId, userId: ctx.userId, action: "connect_quickbooks", ref: "qbo" }, 600);
    return Response.redirect(deps.authorizeUrl(state), 302);
  }
  if (req.method === "GET" && url.pathname === "/connect/quickbooks/callback") {
    const read = await readApprovalToken(deps.secret, url.searchParams.get("state") ?? "");
    // The state must be for THIS signed-in owner and THIS shop: a callback can't attach books to another company.
    if (!read.ok || read.claims.action !== "connect_quickbooks" || read.claims.companyId !== ctx.companyId || read.claims.userId !== ctx.userId)
      return new Response("This connection link is not valid for your shop. Start again.", { status: 403 });
    const code = url.searchParams.get("code"), realmId = url.searchParams.get("realmId");
    if (!code || !realmId || !/^\d{1,20}$/.test(realmId)) return new Response("QuickBooks did not send a company. Start again.", { status: 400 });
    await deps.save(t.tenant, { realmId, ...(await deps.exchange(code)) });
    await deps.audit(t.tenant, { what: "quickbooks", decision: "connected" });
    return new Response("QuickBooks is connected. It is not used yet: choose the item for udhaar lines with your accountant, then switch it on.", { headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  if (req.method === "POST" && url.pathname === "/connect/quickbooks/activate") {
    const body = (await req.json().catch(() => null)) as { itemId?: unknown } | null;
    const itemId = body?.itemId === null ? null : typeof body?.itemId === "string" && /^\d{1,20}$/.test(body.itemId) ? body.itemId : undefined;
    if (itemId === undefined) return new Response("itemId must be a QuickBooks item id, or null to switch off", { status: 400 });
    if (!(await deps.activate(t.tenant, itemId))) return new Response("Connect QuickBooks first.", { status: 409 });
    await deps.audit(t.tenant, { what: "quickbooks", decision: itemId ? "switched_on" : "switched_off" });
    return Response.json({ adapter: itemId ? "quickbooks" : "native-neon" });
  }
  return new Response("not found", { status: 404 });
}
