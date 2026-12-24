// Authority from Better Auth's member table in Neon (step 20). Read as ledger_app, which may see only
// the organizationId, userId and role columns (migrations/007). Roles other than owner and staff are
// treated as no role at all (denied by default).
import type { TenantDb } from "../db/types.ts";
import type { Authority, Role } from "../dsor/authority.ts";

const KNOWN: ReadonlySet<string> = new Set(["owner", "staff"]);

export function createNeonAuthority(db: TenantDb, system: Record<string, Role> = {}): Authority {
  return {
    async roleOf(companyId, userId) {
      if (userId in system) return system[userId]; // scheduled processes (e.g. system:close), set in code, never from input
      const r = await db.withTenant(companyId, (q) =>
        q(`SELECT role FROM "member" WHERE "organizationId" = $1 AND "userId" = $2`, [companyId, userId]),
      );
      const role = r.rows[0]?.role as string | undefined;
      return role && KNOWN.has(role) ? (role as Role) : undefined;
    },
  };
}
