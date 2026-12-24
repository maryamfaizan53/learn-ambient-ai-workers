// Who holds which role in which company. Re-checked on every door call (never cached from the token).
// In-memory for tests; src/tenant/authority-neon.ts reads Better Auth's member table in Neon (step 20).
import type { Role } from "../auth/roles.ts";
export type { Role } from "../auth/roles.ts";
export interface Authority {
  roleOf(companyId: string, userId: string): Promise<Role | undefined>;
}

export function createMemoryAuthority(seed: Record<string, Record<string, Role>>) {
  const roles = new Map(Object.entries(seed).map(([c, m]) => [c, new Map(Object.entries(m))]));
  return {
    async roleOf(companyId: string, userId: string) {
      return roles.get(companyId)?.get(userId);
    },
    remove(companyId: string, userId: string) {
      roles.get(companyId)?.delete(userId);
    },
  };
}
