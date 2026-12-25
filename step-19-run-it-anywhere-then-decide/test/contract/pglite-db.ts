// Test-only TenantDb: Postgres compiled to WASM (PGlite), with the real migration and forced RLS,
// run as a non-superuser role so row-level security actually applies (superusers bypass it).
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import type { TenantDb } from "../../src/db/types.ts";
import { samplePrincipals, savePrincipal } from "../../src/identity/principals.ts";
import { sampleProviders, saveProviders, type RunMode } from "../../src/switch/seed.ts";

/** Step 19: every suite can run in each of the three modes: RUN_MODE=own-key npm run evals. */
export const RUN_MODE = (process.env.RUN_MODE ?? "hosted") as RunMode;

export async function pgliteTenantDb(o: { /** Another account's database: migrated, and nothing seeded. */ empty?: boolean; mode?: RunMode } = {}): Promise<TenantDb & { raw: PGlite }> {
  const pg = await PGlite.create({ extensions: { vector } });
  await pg.exec(readFileSync(new URL("../../migrations/001_udhaar.sql", import.meta.url), "utf8"));
  for (const f of ["002_app_role.sql", "003_door.sql", "004_case_file.sql", "005_outbox.sql", "006_owner_messages.sql", "007_better_auth.sql", "008_whatsapp.sql", "009_usage.sql", "010_whatsapp_rate.sql", "011_feedback.sql", "012_deletion.sql", "013_search.sql", "014_audit.sql", "015_retention.sql", "016_service_levels.sql", "017_billing.sql", "018_skills.sql", "019_outreach.sql", "020_oauth.sql", "021_learning.sql", "022_releases.sql", "023_vendor_connections.sql", "024_sso.sql", "025_outbound_requests.sql", "026_duties_and_tasks.sql", "027_duty_versions.sql", "028_event_leases_and_inbox.sql", "029_brief_items.sql", "030_inbox.sql", "031_corrections.sql", "032_event_decisions.sql", "033_identity.sql", "034_approvals.sql", "035_stops_and_quarantine.sql", "036_browser.sql", "037_computer.sql", "038_provider_switch.sql", "039_allowance.sql"]) await pg.exec(readFileSync(new URL(`../../migrations/${f}`, import.meta.url), "utf8"));
  // Step 10: the worker may act only where it has a principal; both sandbox bakeries have one, as after identity:seed.
  if (!o.empty) for (const p of samplePrincipals("ledgerdesk.example")) await savePrincipal((t, v) => pg.query(t, v as any[]) as any, p);
  // Step 15: both allow both providers here, on Ledger Desk's keys, as after providers:seed. No row means no provider.
  if (!o.empty) for (const s of sampleProviders(o.mode ?? RUN_MODE)) await saveProviders((t, v) => pg.query(t, v as any[]) as any, s, "2027-01-01T00:00:00+05:00");
  return {
    raw: pg,
    withTenant: (companyId, work) =>
      pg.transaction(async (tx) => {
        await tx.query("SET LOCAL ROLE ledger_app");
        await tx.query("SELECT set_config('app.company_id', $1, true)", [companyId]);
        return work((text, params) => tx.query(text, params) as any);
      }),
  };
}
