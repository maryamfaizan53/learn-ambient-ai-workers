// Load test fix (17 Dec 2026, founder's "a"): one Better Auth instance per isolate, each request on its own pool.
import { describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { requestAuth, betterAuthSessions } from "../../src/auth/better-auth.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { pglitePool } from "./pglite-pool.ts";

const env = { DATABASE_URL: "unused", BETTER_AUTH_SECRET: randomBytes(32).toString("hex"), BETTER_AUTH_URL: "https://ledger.test", SIGNUP_ALLOWLIST: "owner@example.test" };

function counted(pool: ReturnType<typeof pglitePool>) {
  const c = { n: 0, ended: 0 };
  const query = async (t: string, p?: unknown[]) => { c.n++; return pool.query(t, p); };
  return { c, pool: { query, connect: async () => { c.n++; return { query, release() {} }; }, end: async () => { c.ended++; } } };
}

describe("Better Auth shared per isolate, database per request", () => {
  it("each request's queries go to that request's pool, and only that pool is ended", async () => {
    const db = await pgliteTenantDb();
    const first = counted(pglitePool(db.raw));
    const a1 = requestAuth(env, first.pool);
    const up = await a1.handler(new Request("https://ledger.test/api/auth/sign-up/email", { method: "POST", headers: { "content-type": "application/json", origin: "https://ledger.test" }, body: JSON.stringify({ email: "owner@example.test", password: "a-long-enough-password", name: "Owner" }) }));
    expect(up.status).toBe(200);
    const token = up.headers.get("set-auth-token")!;
    expect(first.c.n).toBeGreaterThan(0);

    const second = counted(pglitePool(db.raw));
    const a2 = requestAuth(env, second.pool);
    const before = first.c.n;
    const s = await betterAuthSessions(a2).verify(new Request("https://ledger.test/api/v1/balances", { headers: { authorization: `Bearer ${token}` } }));
    expect(s?.userId).toBeTruthy();
    expect(second.c.n).toBeGreaterThan(0);
    expect(first.c.n).toBe(before); // the first request's pool saw none of the second's queries
    await a2.end();
    expect([first.c.ended, second.c.ended]).toEqual([0, 1]);
  });
  it("a wrong token gets no session", async () => {
    const db = await pgliteTenantDb();
    const a = requestAuth(env, pglitePool(db.raw));
    expect(await betterAuthSessions(a).verify(new Request("https://ledger.test/x", { headers: { authorization: "Bearer not-a-token" } }))).toBeNull();
  });
});
