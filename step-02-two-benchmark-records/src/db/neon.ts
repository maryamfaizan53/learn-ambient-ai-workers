// TenantDb on Neon (serverless driver). In a Cloudflare Worker, create the Pool inside the request
// and end it before the response (the driver's rule for Workers).
import { Pool } from "@neondatabase/serverless";
import type { TenantDb } from "./types.ts";

export function neonTenantDb(connectionString: string): TenantDb & { end(): Promise<void>; pool: Pool } {
  const pool = new Pool({ connectionString });
  return {
    async withTenant(companyId, work) {
      if (!companyId) throw new Error("company is required and must come from the verified sign-in");
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        // The Neon owner role bypasses RLS; the app always works as ledger_app, which does not (migrations/002).
        await client.query("SET LOCAL ROLE ledger_app");
        await client.query("SELECT set_config('app.company_id', $1, true)", [companyId]);
        const out = await work((text, params) => client.query(text, params as any[]));
        await client.query("COMMIT");
        return out;
      } catch (e) {
        await client.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
    end: () => pool.end(),
    /** The same pool, for Better Auth in the same request: one connection set per request, not two. */
    pool,
  };
}
