// Step 40: the whole connect flow an AI app (Claude, ChatGPT) runs, against the real Better Auth plugins and the real
// migrations in PGlite: discovery, client registration, sign-in, consent, code for token, then /mcp's token check.
import { describe, it, expect, beforeAll } from "vitest";
import { createHash, randomBytes } from "node:crypto";
import { requireMcpAuth } from "@better-auth/mcp";
import { createAuth, mcpResource, LEDGER_SCOPE } from "../../src/auth/better-auth.ts";
import { tenantFromAccessToken } from "../../src/tenant/tenant.ts";
import { discoveryPath } from "../../src/auth/well-known.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { pglitePool } from "./pglite-pool.ts";

const BASE = "http://localhost:8787";
const REDIRECT = "https://claude.ai/api/mcp/auth_callback";
const OWNER = "owner@example.test";
const PASSWORD = randomBytes(12).toString("hex");

type Auth = ReturnType<typeof createAuth>;
let auth: Auth;
let companyId = "";
let userId = "";

const call = (path: string, init: RequestInit = {}) => auth.handler(new Request(BASE + path, init));
const cookieOf = (r: Response) => r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
const json = { "content-type": "application/json", accept: "application/json" };

/** What our /sign-in and /consent pages send back: the signed part of the page's query. */
function signedQuery(search: string): string {
  const p = new URLSearchParams(search);
  const names = new Set(p.getAll("ba_param"));
  const out = new URLSearchParams();
  for (const [k, v] of p.entries()) if (k === "sig" || k === "ba_param" || names.has(k)) out.append(k, v);
  return out.toString();
}

beforeAll(async () => {
  const db = await pgliteTenantDb();
  auth = createAuth({ DATABASE_URL: "unused", BETTER_AUTH_SECRET: randomBytes(32).toString("hex"), BETTER_AUTH_URL: BASE, SIGNUP_ALLOWLIST: OWNER }, pglitePool(db.raw));
  const up = await call("/api/auth/sign-up/email", { method: "POST", headers: json, body: JSON.stringify({ email: OWNER, password: PASSWORD, name: "Owner" }) });
  expect(up.status).toBe(200);
  userId = (await up.json() as any).user.id;
  const org = await call("/api/auth/organization/create", { method: "POST", headers: { ...json, cookie: cookieOf(up) }, body: JSON.stringify({ name: "Shop One", slug: "shop-one" }) });
  expect(org.status).toBe(200);
  companyId = (await org.json() as any).id;
});

async function connect(): Promise<{ access: string; refresh?: string; clientId: string }> {
  const prm: any = await (await call("/.well-known/oauth-protected-resource/mcp")).json();
  const as: any = await (await call(new URL(prm.authorization_servers[0]).pathname.replace(/^(.*)$/, "/.well-known/oauth-authorization-server$1"))).json();
  const reg = await auth.handler(new Request(as.registration_endpoint, { method: "POST", headers: json, body: JSON.stringify({ client_name: "Claude", redirect_uris: [REDIRECT], token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"], response_types: ["code"] }) }));
  expect(reg.status).toBe(201);
  const clientId = (await reg.json() as any).client_id;

  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const authorize = new URL(as.authorization_endpoint);
  for (const [k, v] of Object.entries({ response_type: "code", client_id: clientId, redirect_uri: REDIRECT, scope: `openid offline_access ${LEDGER_SCOPE}`, state: "st8", code_challenge: challenge, code_challenge_method: "S256", resource: `${BASE}/mcp` })) authorize.searchParams.set(k, v);
  const toLogin = await auth.handler(new Request(authorize));
  expect([302, 303]).toContain(toLogin.status);
  const login = new URL(toLogin.headers.get("location")!, BASE);
  expect(login.pathname).toBe("/sign-in");

  const signIn = await call("/api/auth/sign-in/email", { method: "POST", headers: json, body: JSON.stringify({ email: OWNER, password: PASSWORD, oauth_query: signedQuery(login.search) }) });
  expect(signIn.status).toBe(200);
  const toConsent = new URL((await signIn.json() as any).url, BASE);
  expect(toConsent.pathname).toBe("/consent"); // one shop: no picker, straight to consent

  const consent = await call("/api/auth/oauth2/consent", { method: "POST", headers: { ...json, cookie: cookieOf(signIn) }, body: JSON.stringify({ accept: true, oauth_query: signedQuery(toConsent.search) }) });
  expect(consent.status).toBe(200);
  const back = new URL((await consent.json() as any).url);
  expect(back.origin + back.pathname).toBe(REDIRECT);
  expect(back.searchParams.get("state")).toBe("st8");

  const token = await auth.handler(new Request(as.token_endpoint, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code: back.searchParams.get("code")!, redirect_uri: REDIRECT, client_id: clientId, code_verifier: verifier, resource: `${BASE}/mcp` }) }));
  expect(token.status).toBe(200);
  const t = (await token.json()) as any;
  return { access: t.access_token, refresh: t.refresh_token, clientId };
}

const guarded = () => requireMcpAuth(auth, async (_r, claims) => Response.json(claims), { resource: mcpResource({ BETTER_AUTH_URL: BASE }) });

describe("connecting an AI app with OAuth (step 40)", () => {
  it("publishes where to sign in: protected-resource metadata for /mcp and the authorization server's metadata", async () => {
    const prm: any = await (await call("/.well-known/oauth-protected-resource/mcp")).json();
    expect(prm.resource).toBe(`${BASE}/mcp`);
    expect(prm.authorization_servers).toHaveLength(1);
    expect(prm.scopes_supported).toEqual([LEDGER_SCOPE]);
  });

  it("an AI app with no token is told where to sign in (401 naming the resource metadata)", async () => {
    const r = await guarded()(new Request(`${BASE}/mcp`, { method: "POST" }));
    expect(r.status).toBe(401);
    expect(r.headers.get("www-authenticate")).toContain("resource_metadata=");
  });

  it("register, sign in, consent, token: the token carries the person and the shop the server chose", async () => {
    const { access } = await connect();
    expect(access.split(".")).toHaveLength(3);
    const r = await guarded()(new Request(`${BASE}/mcp`, { method: "POST", headers: { authorization: `Bearer ${access}` } }));
    expect(r.status).toBe(200);
    const claims = (await r.json()) as any;
    expect(claims.sub).toBe(userId);
    expect(claims.company_id).toBe(companyId);
  });

  it("a forged or tampered token is refused", async () => {
    const { access } = await connect();
    const [h, p, s] = access.split(".");
    const body = JSON.parse(Buffer.from(p, "base64url").toString());
    const forged = [h, Buffer.from(JSON.stringify({ ...body, company_id: "someone-elses-shop" })).toString("base64url"), s].join(".");
    const r = await guarded()(new Request(`${BASE}/mcp`, { method: "POST", headers: { authorization: `Bearer ${forged}` } }));
    expect(r.status).toBe(401);
  });

  it("the sign-in page refuses a request whose signature was changed", async () => {
    const r = await call("/api/auth/sign-in/email", { method: "POST", headers: json, body: JSON.stringify({ email: OWNER, password: PASSWORD, oauth_query: "client_id=x&sig=bad&ba_param=client_id&ba_param=ba_param" }) });
    expect(r.status).toBe(400);
  });
});

describe("a person in two shops", () => {
  it("is asked which shop before consent, and the token is for the shop they chose", async () => {
    const owner = await call("/api/auth/sign-in/email", { method: "POST", headers: json, body: JSON.stringify({ email: OWNER, password: PASSWORD }) });
    const second = await call("/api/auth/organization/create", { method: "POST", headers: { ...json, cookie: cookieOf(owner) }, body: JSON.stringify({ name: "Shop Two", slug: "shop-two" }) });
    expect(second.status).toBe(200);
    const secondId = (await second.json() as any).id;

    const prm: any = await (await call("/.well-known/oauth-protected-resource/mcp")).json();
    const as: any = await (await call(`/.well-known/oauth-authorization-server${new URL(prm.authorization_servers[0]).pathname}`)).json();
    const reg: any = await (await auth.handler(new Request(as.registration_endpoint, { method: "POST", headers: json, body: JSON.stringify({ client_name: "ChatGPT", redirect_uris: [REDIRECT], token_endpoint_auth_method: "none" }) }))).json();
    const verifier = randomBytes(32).toString("base64url");
    const authorize = new URL(as.authorization_endpoint);
    for (const [k, v] of Object.entries({ response_type: "code", client_id: reg.client_id, redirect_uri: REDIRECT, scope: LEDGER_SCOPE, state: "s", code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", resource: `${BASE}/mcp` })) authorize.searchParams.set(k, v);
    const login = new URL((await auth.handler(new Request(authorize))).headers.get("location")!, BASE);
    const signIn = await call("/api/auth/sign-in/email", { method: "POST", headers: json, body: JSON.stringify({ email: OWNER, password: PASSWORD, oauth_query: signedQuery(login.search) }) });
    const pick = new URL((await signIn.json() as any).url, BASE);
    expect(pick.pathname).toBe("/choose-shop");

    const cookie = cookieOf(signIn);
    await call("/api/auth/organization/set-active", { method: "POST", headers: { ...json, cookie }, body: JSON.stringify({ organizationId: secondId }) });
    const cont = await call("/api/auth/oauth2/continue", { method: "POST", headers: { ...json, cookie }, body: JSON.stringify({ postLogin: true, oauth_query: signedQuery(pick.search) }) });
    const toConsent = new URL((await cont.json() as any).url, BASE);
    expect(toConsent.pathname).toBe("/consent");
    const consent = await call("/api/auth/oauth2/consent", { method: "POST", headers: { ...json, cookie }, body: JSON.stringify({ accept: true, oauth_query: signedQuery(toConsent.search) }) });
    const code = new URL((await consent.json() as any).url).searchParams.get("code")!;
    const token: any = await (await auth.handler(new Request(as.token_endpoint, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: reg.client_id, code_verifier: verifier, resource: `${BASE}/mcp` }) }))).json();
    const claims: any = await (await guarded()(new Request(`${BASE}/mcp`, { method: "POST", headers: { authorization: `Bearer ${token.access_token}` } }))).json();
    expect(claims.company_id).toBe(secondId);
  });

});

describe("tenant from a verified access token", () => {
  const authority = (role: string | null) => ({ roleOf: async () => role }) as any;
  it("uses the token's subject and shop, with the role fresh from the database", async () => {
    const t = await tenantFromAccessToken(authority("owner"), { sub: "u1", company_id: "c1" });
    expect(t).toEqual({ ok: true, tenant: { ctx: { companyId: "c1", userId: "u1" }, role: "owner" } });
  });
  it("refuses a member who was removed after the token was issued", async () => {
    expect(await tenantFromAccessToken(authority(null), { sub: "u1", company_id: "c1" })).toMatchObject({ ok: false, status: 403 });
  });
  it("refuses a token with no shop", async () => {
    expect(await tenantFromAccessToken(authority("owner"), { sub: "u1" })).toMatchObject({ ok: false, status: 403 });
  });
});

describe("discovery paths an AI app may try", () => {
  it("answers the root and OpenID forms too, with the same issuer; other paths are not ours", async () => {
    for (const p of ["/.well-known/oauth-authorization-server", "/.well-known/oauth-authorization-server/api/auth", "/.well-known/openid-configuration", "/.well-known/openid-configuration/api/auth", "/.well-known/oauth-authorization-server/"]) {
      const r = await call(discoveryPath(p)!);
      expect(r.status, p).toBe(200);
      expect((await r.json() as any).issuer, p).toBe(`${BASE}/api/auth`);
    }
    for (const p of ["/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"]) {
      expect(((await (await call(discoveryPath(p)!)).json()) as any).resource, p).toBe(`${BASE}/mcp`);
    }
    expect(discoveryPath("/.well-known/security.txt")).toBeNull();
    expect(discoveryPath("/mcp")).toBeNull();
  });
});


describe("ChatGPT's scopes", () => {
  it("a client that registers without scopes may still ask for openid email offline_access ledger, and is sent to sign in", async () => {
    const RED = "https://chatgpt.com/connector_platform_oauth_redirect";
    const reg: any = await (await call("/api/auth/oauth2/register", { method: "POST", headers: json, body: JSON.stringify({ client_name: "ChatGPT", redirect_uris: [RED], token_endpoint_auth_method: "none" }) })).json();
    const u = new URL(`${BASE}/api/auth/oauth2/authorize`);
    for (const [k, v] of Object.entries({ response_type: "code", client_id: reg.client_id, redirect_uri: RED, scope: "openid email offline_access ledger", state: "s", code_challenge: createHash("sha256").update("v".repeat(43)).digest("base64url"), code_challenge_method: "S256", resource: `${BASE}/mcp` })) u.searchParams.set(k, v);
    const r = await auth.handler(new Request(u));
    expect(r.status).toBe(302);
    const loc = r.headers.get("location")!;
    expect(loc).not.toContain("error=");
    expect(new URL(loc, BASE).pathname).toBe("/sign-in");
  });
});
