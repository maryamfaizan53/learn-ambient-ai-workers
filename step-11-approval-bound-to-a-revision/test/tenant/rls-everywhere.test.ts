// Step 30's wall, kept for every later table: any table with a company_id column has row-level security
// enabled AND forced, with a policy. A new migration that forgets it fails here (PGlite runs all migrations).
import { describe, expect, it } from "vitest";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

describe("Tenant isolation: forced row-level security on every company table", () => {
  it("no table with company_id is left without forced RLS and a policy", async () => {
    const db = await pgliteTenantDb();
    const r = await db.raw.query<{ table: string; rls: boolean; forced: boolean; policies: number }>(`
      SELECT c.relname AS table, c.relrowsecurity AS rls, c.relforcerowsecurity AS forced,
             (SELECT count(*)::int FROM pg_policy p WHERE p.polrelid = c.oid) AS policies
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
        AND EXISTS (SELECT 1 FROM information_schema.columns k WHERE k.table_schema = 'public' AND k.table_name = c.relname AND k.column_name IN ('company_id', 'org_id'))
      ORDER BY 1`);
    expect(r.rows.length).toBeGreaterThan(10);
    // deletion_lineage is forced RLS with NO policy on purpose (migration 012): the app role can't read or write it at all.
    const NO_POLICY_ON_PURPOSE = new Set(["deletion_lineage"]);
    const weak = r.rows.filter((x) => !x.rls || !x.forced || (x.policies < 1 && !NO_POLICY_ON_PURPOSE.has(x.table))).map((x) => x.table);
    expect(weak).toEqual([]);
  });
});
