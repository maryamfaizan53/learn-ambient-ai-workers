// Two made-up companies for the cross-tenant suite. Sessions are fakes keyed by a bearer token, standing in
// for Better Auth; the tenant module, role contract, door and tools under test are the real ones.
import { createFakeUdhaarPort } from "../../src/dsor/fake.ts";
import { createDoor } from "../../src/dsor/door.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";
import type { SessionSource, VerifiedSession } from "../../src/tenant/tenant.ts";

export const A = { companyId: "shop-a", userId: "owner-a" };
export const A_STAFF = { companyId: "shop-a", userId: "staff-a" };
export const B = { companyId: "shop-b", userId: "owner-b" };

export function world() {
  const port = createFakeUdhaarPort();
  const authority = createMemoryAuthority({ "shop-a": { "owner-a": "owner", "staff-a": "staff" }, "shop-b": { "owner-b": "owner" } });
  const door = createDoor({ port, authority, now: () => new Date("2026-12-14T10:00:00Z") });
  const tokens: Record<string, VerifiedSession> = {
    "tok-a": { userId: "owner-a", activeCompanyId: "shop-a" },
    "tok-a-staff": { userId: "staff-a", activeCompanyId: "shop-a" },
    "tok-b": { userId: "owner-b", activeCompanyId: "shop-b" },
    "tok-a-claims-b": { userId: "owner-a", activeCompanyId: "shop-b" }, // a session pointed at a company she isn't in
  };
  const sessions: SessionSource = { async verify(req) { const t = req.headers.get("authorization")?.replace(/^Bearer /, ""); return (t && tokens[t]) || null; } };
  return { port, authority, door, sessions };
}

export const req = (path: string, token: string | null, init: RequestInit & { json?: unknown } = {}) => {
  const headers = new Headers(init.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (init.json !== undefined) headers.set("content-type", "application/json");
  return new Request(`https://ledger.test${path}`, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body });
};
