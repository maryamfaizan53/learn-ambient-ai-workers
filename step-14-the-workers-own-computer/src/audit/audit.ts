// The audit log (step 33): sign-ins, member and role changes, approvals by link, exports, deletions and
// administrator actions, per company, append-only. Actions on the books are audited by the governed door
// (door_decisions); this log never copies them. Reading is for the company's owner only (read_audit),
// re-checked on every call. `detail` must not carry personal details: it is refused, not cleaned.
import { z } from "zod";
import type { TenantDb } from "../db/types.ts";
import type { Authority } from "../dsor/authority.ts";
import type { TenantContext } from "../dsor/types.ts";
import { may } from "../auth/roles.ts";
import { PERSONAL } from "../feedback/feedback.ts";

export const AUDIT_ACTIONS = ["sign_in", "member_added", "member_removed", "role_changed", "approval", "export", "deletion", "admin_action", "access_review"] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
export type AuditEntry = { seq: number; actor: string; action: AuditAction; detail: Record<string, unknown>; at: string };

const Detail = z.record(z.string(), z.union([z.string().max(200), z.number(), z.boolean(), z.null()]));

export class AuditRefused extends Error {}

export function checkDetail(detail: unknown): Record<string, unknown> {
  const d = Detail.parse(detail);
  for (const v of Object.values(d)) if (typeof v === "string" && PERSONAL.some((re) => re.test(v))) throw new Error("audit detail looks like personal details; refused");
  return d;
}

export function createAuditLog(db: TenantDb, authority: Authority) {
  return {
    async record(who: { companyId: string; actor: string }, action: AuditAction, detail: Record<string, unknown>) {
      if (!AUDIT_ACTIONS.includes(action)) throw new Error(`unknown audit action: ${action}`);
      if (!who.companyId || !who.actor) throw new Error("audit needs a company and an actor");
      const d = checkDetail(detail);
      await db.withTenant(who.companyId, (q) =>
        q(`INSERT INTO audit_log (company_id, actor, action, detail) VALUES (current_setting('app.company_id', true), $1, $2, $3::jsonb)`, [who.actor, action, JSON.stringify(d)]));
    },
    /** The company's owner only; the role is read fresh every time. Oldest first. */
    async list(ctx: TenantContext): Promise<AuditEntry[]> {
      if (!ctx?.companyId || !ctx?.userId) throw new AuditRefused("not allowed: no verified identity");
      const role = await authority.roleOf(ctx.companyId, ctx.userId);
      if (!may(role, "read_audit")) throw new AuditRefused("not allowed: read_audit");
      return db.withTenant(ctx.companyId, async (q) =>
        (await q("SELECT seq, actor, action, detail, at FROM audit_log ORDER BY seq")).rows.map((r) => ({
          seq: Number(r.seq), actor: r.actor, action: r.action, detail: r.detail, at: new Date(r.at).toISOString(),
        })));
    },
  };
}

export type AuditLog = ReturnType<typeof createAuditLog>;
