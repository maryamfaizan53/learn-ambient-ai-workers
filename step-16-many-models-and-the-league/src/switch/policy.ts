// Step 15: the customer's provider policy, as data in her company's record. The port reads it before every request; no
// row means no provider. Only the person who answers for the worker can change it, from the /providers page: checked here
// from her verified sign-in and again by the database. No email, tool or model has a path to setPolicy.
import { z } from "zod";
import type { TenantDb } from "../db/types.ts";
import { principalOf } from "../identity/principals.ts";
import { Provider, PROVIDERS } from "../models/catalog.ts";

export const PolicyInput = z.array(Provider).max(PROVIDERS.length).refine((a) => new Set(a).size === a.length, "each provider once");
export type Who = { orgId: string; userId: string; role: string };

/** The providers this company's data may go to now, or undefined when nobody has said. */
export const policyOf = (db: TenantDb, orgId: string): Promise<Provider[] | undefined> =>
  db.withTenant(orgId, async (q) => {
    const r = (await q(`SELECT allowed FROM provider_policies ORDER BY seq DESC LIMIT 1`)).rows[0];
    return r ? PolicyInput.parse(r.allowed) : undefined;
  });

export const answersForTheWorker = async (db: TenantDb, who: Who) => who.role === "owner" && (await principalOf(db, who.orgId))?.accountable.userId === who.userId;

export async function setPolicy(db: TenantDb, who: Who, input: unknown, at: string): Promise<{ ok: true; allowed: Provider[] } | { ok: false; reason: string }> {
  if (!(await answersForTheWorker(db, who))) return { ok: false, reason: "Only the owner who answers for the worker chooses the providers. Nothing changed." };
  const p = PolicyInput.safeParse(input);
  if (!p.success) return { ok: false, reason: "Those providers can't be used. Nothing changed." };
  await db.withTenant(who.orgId, (q) => q(`INSERT INTO provider_policies (org_id, allowed, set_by, at) VALUES (current_setting('app.company_id', true), $1, $2, $3)`, [JSON.stringify(p.data), who.userId, at]));
  return { ok: true, allowed: p.data };
}
