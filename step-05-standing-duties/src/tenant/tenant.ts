// The tenant module (step 20): the ONE place that turns a request into (person, company, role).
// - The person and company come from the verified session only (Better Auth: user id and the session's
//   active organization). Never from a URL, a header, a body, a document or the model.
// - Membership and role are re-checked in the database on every request, so a removed member is refused
//   on their next request even with a valid session.
// - Every database call then runs with the company set by set_config (src/db/neon.ts).
import type { Role } from "../auth/roles.ts";
import type { Authority } from "../dsor/authority.ts";
import type { TenantContext } from "../dsor/types.ts";

export type VerifiedSession = { userId: string; activeCompanyId: string | null };

/** Verifies the caller's session (a cookie or a bearer token). Returns null when there is none or it is invalid. */
export interface SessionSource {
  verify(req: Request): Promise<VerifiedSession | null>;
}

export type Tenant = { ctx: TenantContext; role: Role };
export type TenantResult = { ok: true; tenant: Tenant } | { ok: false; status: 401 | 403; reason: string };

export async function resolveTenant(sessions: SessionSource, authority: Authority, req: Request): Promise<TenantResult> {
  const s = await sessions.verify(req);
  if (!s?.userId) return { ok: false, status: 401, reason: "sign in first" };
  if (!s.activeCompanyId) return { ok: false, status: 403, reason: "choose a company first" };
  const role = await authority.roleOf(s.activeCompanyId, s.userId); // fresh from the database, every request
  if (!role || role === "system") return { ok: false, status: 403, reason: "not a member of this company" };
  return { ok: true, tenant: { ctx: { companyId: s.activeCompanyId, userId: s.userId }, role } };
}

/**
 * Step 40: the same tenant rule for an AI app's OAuth access token. The token was verified (signature, issuer,
 * audience = our /mcp, expiry) before this runs. The person is the token's subject and the shop is the company_id
 * claim the server itself signed at consent; neither comes from the request. Membership and role are still
 * re-checked in the database now, so a removed member or a changed role takes effect on the next request.
 */
export async function tenantFromAccessToken(authority: Authority, claims: { sub?: unknown; company_id?: unknown }): Promise<TenantResult> {
  const userId = typeof claims.sub === "string" ? claims.sub : "";
  const companyId = typeof claims.company_id === "string" ? claims.company_id : "";
  if (!userId) return { ok: false, status: 401, reason: "sign in first" };
  if (!companyId) return { ok: false, status: 403, reason: "this connection was not approved for a shop; connect again" };
  const role = await authority.roleOf(companyId, userId);
  if (!role || role === "system") return { ok: false, status: 403, reason: "not a member of this company" };
  return { ok: true, tenant: { ctx: { companyId, userId }, role } };
}
