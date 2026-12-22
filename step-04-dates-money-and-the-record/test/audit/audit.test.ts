// Step 33: the audit log (append-only, owner-only reading) and the monthly access review.
import { describe, expect, it } from "vitest";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { createAuditLog, AuditRefused } from "../../src/audit/audit.ts";
import { accessReviewKey, formatAccessReview, runAccessReview } from "../../src/audit/access-review.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";

const authority = createMemoryAuthority({
  "shop-a": { "owner-a": "owner", "staff-a": "staff" },
  "shop-b": { "owner-b": "owner" },
});

describe("audit log", () => {
  it("records who, which company, what and when, and only the company's owner can read it", async () => {
    const db = await pgliteTenantDb();
    const log = createAuditLog(db, authority);
    await log.record({ companyId: "shop-a", actor: "staff-a" }, "sign_in", {});
    await log.record({ companyId: "shop-a", actor: "founder:admin" }, "admin_action", { route: "/admin/daily-list" });
    const rows = await log.list({ companyId: "shop-a", userId: "owner-a" });
    expect(rows.map((r) => [r.actor, r.action])).toEqual([["staff-a", "sign_in"], ["founder:admin", "admin_action"]]);
    expect(rows[0].at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    await expect(log.list({ companyId: "shop-a", userId: "staff-a" })).rejects.toBeInstanceOf(AuditRefused);
    await expect(log.list({ companyId: "shop-a", userId: "owner-b" })).rejects.toBeInstanceOf(AuditRefused);
  });

  it("never shows one shop's entries to another", async () => {
    const db = await pgliteTenantDb();
    const log = createAuditLog(db, authority);
    await log.record({ companyId: "shop-a", actor: "owner-a" }, "export", { what: "balances" });
    expect(await log.list({ companyId: "shop-b", userId: "owner-b" })).toEqual([]);
  });

  it("is append-only for the app: no UPDATE, no DELETE", async () => {
    const db = await pgliteTenantDb();
    const log = createAuditLog(db, authority);
    await log.record({ companyId: "shop-a", actor: "owner-a" }, "deletion", {});
    await expect(db.withTenant("shop-a", (q) => q("UPDATE audit_log SET actor = 'someone-else'"))).rejects.toThrow();
    await expect(db.withTenant("shop-a", (q) => q("DELETE FROM audit_log"))).rejects.toThrow();
    expect(await log.list({ companyId: "shop-a", userId: "owner-a" })).toHaveLength(1);
  });

  it("refuses an action it doesn't know, and personal-looking detail", async () => {
    const db = await pgliteTenantDb();
    const log = createAuditLog(db, authority);
    await expect(log.record({ companyId: "shop-a", actor: "owner-a" }, "whatever" as any, {})).rejects.toThrow();
    await expect(log.record({ companyId: "shop-a", actor: "owner-a" }, "export", { note: "call 03" + "001234567" })).rejects.toThrow(/personal/);
  });
});

describe("monthly access review", () => {
  it("lists who has which role, queues one message per company and month, and is audited", async () => {
    const db = await pgliteTenantDb();
    const log = createAuditLog(db, authority);
    const queued = new Map<string, string>();
    const deps = {
      members: async () => [{ userId: "owner-a", role: "owner" }, { userId: "staff-a", role: "staff" }],
      notify: async (_c: unknown, key: string, text: string) => void (queued.has(key) || queued.set(key, text)),
      audit: log,
    };
    await runAccessReview(deps, { companyId: "shop-a", month: "2026-12" });
    await runAccessReview(deps, { companyId: "shop-a", month: "2026-12" });
    expect([...queued.keys()]).toEqual([accessReviewKey("shop-a", "2026-12")]);
    const text = queued.get(accessReviewKey("shop-a", "2026-12"))!;
    expect(text).toContain("owner");
    expect(text).toContain("staff");
    expect(text).toMatch(/sahi hai\?/);
    const audited = (await log.list({ companyId: "shop-a", userId: "owner-a" })).filter((r) => r.action === "access_review");
    expect(audited.length).toBeGreaterThanOrEqual(1);
  });

  it("formats an empty company plainly", () => {
    expect(formatAccessReview("2026-12", [])).toContain("koi member nahi");
  });
});

describe("audit rows written from Better Auth's hooks", () => {
  it("writes under the company's setting as the app role, and a failure doesn't throw", async () => {
    const { auditFromAuth } = await import("../../src/auth/better-auth.ts");
    const db = await pgliteTenantDb();
    const pool = { connect: async () => ({ query: (t: string, p?: unknown[]) => db.raw.query(t, p), release: () => {} }) };
    await db.raw.query("SET ROLE ledger_app");
    await auditFromAuth(pool, "shop-a", "auth:organization", "role_changed", { member: "staff-a", from: "staff", to: "owner" });
    await db.raw.query("RESET ROLE");
    const log = createAuditLog(db, authority);
    expect((await log.list({ companyId: "shop-a", userId: "owner-a" })).map((r) => r.action)).toEqual(["role_changed"]);
    await expect(auditFromAuth(pool, "shop-a", "x", "role_changed", { note: "mail me at a@b.co" })).resolves.toBeUndefined();
    expect(await log.list({ companyId: "shop-a", userId: "owner-a" })).toHaveLength(1);
  });
});
