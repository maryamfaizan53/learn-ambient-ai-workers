// Step 20: approvals only by signed link, used by the named person, signed in to the right company,
// with the role re-checked at the moment of use, once.
import { describe, expect, it } from "vitest";
import { mintApprovalToken, readApprovalToken, useApprovalLink, type LinkClaims } from "../../src/approvals/links.ts";
import { createNeonAuthority } from "../../src/tenant/authority-neon.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { req, world } from "./helpers.ts";

const SECRET = "a-made-up-test-secret-of-32-chars-or-more";

function deps(w: ReturnType<typeof world>) {
  const used = new Set<string>();
  const approved: LinkClaims[] = [];
  return {
    approved,
    d: {
      secret: SECRET, sessions: w.sessions, authority: w.authority,
      async useOnce(c: string, n: string) { const k = `${c}|${n}`; if (used.has(k)) return false; used.add(k); return true; },
      async approve(c: LinkClaims) { approved.push(c); },
    },
  };
}
const mint = (over: Partial<LinkClaims> = {}, ttl = 3600) =>
  mintApprovalToken(SECRET, { companyId: "shop-a", userId: "owner-a", action: "approve_close", ref: "company-shop-a-close-2026-12", ...over }, ttl);

describe("signed approval links", () => {
  it("the named owner, signed in to the right company, approves once", async () => {
    const w = world(); const { d, approved } = deps(w);
    const t = await mint();
    expect((await useApprovalLink(d, req("/approve", "tok-a"), t)).status).toBe(200);
    expect((await useApprovalLink(d, req("/approve", "tok-a"), t)).status).toBe(409);
    expect(approved).toHaveLength(1);
  });
  it("someone else, signed in, cannot use the owner's link", async () => {
    const w = world(); const { d, approved } = deps(w);
    expect((await useApprovalLink(d, req("/approve", "tok-b"), await mint())).status).toBe(403);
    expect((await useApprovalLink(d, req("/approve", "tok-a-staff"), await mint())).status).toBe(403);
    expect((await useApprovalLink(d, req("/approve", null), await mint())).status).toBe(401);
    expect(approved).toEqual([]);
  });
  it("a changed, forged or expired link is refused", async () => {
    const w = world(); const { d } = deps(w);
    const t = await mint();
    const [body, sig] = t.split(".");
    const tampered = btoa(JSON.stringify({ ...JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/"))), companyId: "shop-b" })).replace(/=+$/, "") + "." + sig;
    expect((await readApprovalToken(SECRET, tampered)).ok).toBe(false);
    expect((await readApprovalToken("another-secret-that-is-32-chars-long!!", t)).ok).toBe(false);
    expect((await useApprovalLink(d, req("/approve", "tok-a"), await mint({}, -1))).reason).toBe("expired");
  });
  it("an owner removed after the link was sent is refused when using it", async () => {
    const w = world(); const { d, approved } = deps(w);
    const t = await mint();
    w.authority.remove("shop-a", "owner-a");
    expect((await useApprovalLink(d, req("/approve", "tok-a"), t)).status).toBe(403);
    expect(approved).toEqual([]);
  });
});

describe("authority from Better Auth's member table (Postgres, as ledger_app)", () => {
  it("reads the role fresh, and unknown roles count as none", async () => {
    const db = await pgliteTenantDb();
    await db.raw.exec(`INSERT INTO "user" (id, name, email, "emailVerified") VALUES ('u1','Made Up','u1@example.test',true), ('u2','Made Up 2','u2@example.test',true);
      INSERT INTO organization (id, name, slug, "createdAt") VALUES ('shop-a','Shop A','shop-a', now());
      INSERT INTO "member" (id, "organizationId", "userId", role, "createdAt") VALUES ('m1','shop-a','u1','owner', now()), ('m2','shop-a','u2','admin', now());`);
    const auth = createNeonAuthority(db, { "system:close": "system" });
    expect(await auth.roleOf("shop-a", "u1")).toBe("owner");
    expect(await auth.roleOf("shop-a", "u2")).toBeUndefined();
    expect(await auth.roleOf("shop-b", "u1")).toBeUndefined();
    expect(await auth.roleOf("shop-a", "system:close")).toBe("system");
    await db.raw.exec(`DELETE FROM "member" WHERE id = 'm1'`);
    expect(await auth.roleOf("shop-a", "u1")).toBeUndefined();
  });
});
