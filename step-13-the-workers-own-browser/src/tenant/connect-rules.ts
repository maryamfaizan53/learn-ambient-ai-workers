// Step 39 (founder's "11.a"): each shop's owner decides which roles may connect the Claude/ChatGPT connector.
// The default, with no row, is the owner only. Checked on every /mcp request, right after the tenant module
// resolves the person, so a role the owner hasn't allowed never reaches a tool, a skill or a screen.
import { z } from "zod";
import type { TenantDb } from "../db/types.ts";
import type { Role } from "../auth/roles.ts";

export const ConnectRoles = z.array(z.enum(["owner", "staff"])).min(1).max(2)
  .refine((r) => r.includes("owner"), "the owner can always connect")
  .refine((r) => new Set(r).size === r.length, "each role once");
export const DEFAULT_CONNECT: readonly Role[] = ["owner"];

export type ConnectRules = {
  rolesFor(companyId: string): Promise<readonly Role[]>;
  set(companyId: string, by: string, roles: Role[]): Promise<void>;
};

export const mayConnect = (allowed: readonly Role[], role: Role | undefined) => !!role && role !== "system" && allowed.includes(role);

export function createMemoryConnectRules(): ConnectRules {
  const m = new Map<string, Role[]>();
  return {
    async rolesFor(c) { return m.get(c) ?? DEFAULT_CONNECT; },
    async set(c, _by, roles) { m.set(c, ConnectRoles.parse(roles)); },
  };
}

export function createNeonConnectRules(db: TenantDb): ConnectRules {
  return {
    rolesFor: (c) => db.withTenant(c, async (q) => (await q("SELECT roles FROM connect_rules")).rows[0]?.roles ?? DEFAULT_CONNECT),
    set: (c, by, roles) => db.withTenant(c, async (q) => {
      const r = ConnectRoles.parse(roles);
      await q(`INSERT INTO connect_rules (company_id, roles, changed_by) VALUES (current_setting('app.company_id', true), $1::text[], $2)
               ON CONFLICT (company_id) DO UPDATE SET roles = EXCLUDED.roles, changed_by = EXCLUDED.changed_by, changed_at = clock_timestamp()`, [r, by]);
    }),
  };
}
