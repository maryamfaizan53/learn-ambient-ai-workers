// Step 47: single sign-on per company. Only the company's owner registers a provider; it is tied to that
// organization; a person SSO adds gets no role until the owner gives one.
import { describe, it, expect, beforeAll } from "vitest";
import { randomBytes } from "node:crypto";
import { createAuth } from "../../src/auth/better-auth.ts";
import { createNeonAuthority } from "../../src/tenant/authority-neon.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { pglitePool } from "./pglite-pool.ts";

const BASE = "http://localhost:8787";
const json = { "content-type": "application/json", accept: "application/json" };
const cookieOf = (r: Response) => r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
let auth: ReturnType<typeof createAuth>;
let db: Awaited<ReturnType<typeof pgliteTenantDb>>;
const call = (path: string, init: RequestInit = {}) => auth.handler(new Request(BASE + path, init));
const PW = randomBytes(12).toString("hex");
let ownerCookie = "", orgId = "";

async function signUp(email: string) {
  const r = await call("/api/auth/sign-up/email", { method: "POST", headers: json, body: JSON.stringify({ email, password: PW, name: "Person" }) });
  expect(r.status).toBe(200);
  return { cookie: cookieOf(r), id: ((await r.json()) as any).user.id as string };
}

beforeAll(async () => {
  db = await pgliteTenantDb();
  auth = createAuth({ DATABASE_URL: "x", BETTER_AUTH_SECRET: randomBytes(32).toString("hex"), BETTER_AUTH_URL: BASE, SIGNUP_ALLOWLIST: "owner@distributor.test,staff@distributor.test" }, pglitePool(db.raw));
  ownerCookie = (await signUp("owner@distributor.test")).cookie;
  const org = await call("/api/auth/organization/create", { method: "POST", headers: { ...json, cookie: ownerCookie }, body: JSON.stringify({ name: "Made-up Distributor", slug: "made-up-distributor" }) });
  orgId = ((await org.json()) as any).id;
});

const oidc = (providerId: string, organizationId: string) => JSON.stringify({
  providerId, issuer: "https://idp.distributor.test", domain: "distributor.test", organizationId,
  oidcConfig: { clientId: "c", clientSecret: "s", skipDiscovery: true, authorizationEndpoint: "https://idp.distributor.test/auth", tokenEndpoint: "https://idp.distributor.test/token", jwksEndpoint: "https://idp.distributor.test/jwks" },
});

describe("single sign-on per company (step 47)", () => {
  it("the owner registers one provider for their own company; it starts unverified (DNS check first)", async () => {
    const r = await call("/api/auth/sso/register", { method: "POST", headers: { ...json, cookie: ownerCookie }, body: oidc("distributor-oidc", orgId) });
    expect(r.status).toBe(200);
    const row = (await db.raw.query(`SELECT "organizationId", "domainVerified" FROM "ssoProvider" WHERE "providerId" = 'distributor-oidc'`)).rows[0] as any;
    expect(row.organizationId).toBe(orgId);
    expect(row.domainVerified).not.toBe(true);
  });

  it("someone who is not the company's owner can't register a provider for it", async () => {
    const other = await signUp("staff@distributor.test");
    const r = await call("/api/auth/sso/register", { method: "POST", headers: { ...json, cookie: other.cookie }, body: oidc("intruder-oidc", orgId) });
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect((await db.raw.query(`SELECT 1 FROM "ssoProvider" WHERE "providerId" = 'intruder-oidc'`)).rows).toHaveLength(0);
  });

  it("a person SSO adds as 'member' has no role in Ledger Desk until the owner makes them staff", async () => {
    const p = await signUp("member@elsewhere.test").catch(() => null);
    // Sign-up is invitation-only in the pilot, so add the member row directly, as SSO provisioning would.
    const uid = p?.id ?? "sso-user-1";
    if (!p) await db.raw.query(`INSERT INTO "user" (id, name, email, "emailVerified") VALUES ($1, 'SSO person', 'sso@distributor.test', true)`, [uid]);
    await db.raw.query(`INSERT INTO member (id, "organizationId", "userId", role, "createdAt") VALUES ('m-sso', $1, $2, 'member', now())`, [orgId, uid]);
    expect(await createNeonAuthority(db).roleOf(orgId, uid)).toBeUndefined();
  });
});
