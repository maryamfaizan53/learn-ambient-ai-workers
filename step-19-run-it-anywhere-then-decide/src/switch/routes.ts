// Step 15: which model each kind of a company's work runs on, as data. Moving a duty to another provider is a new row
// here and nothing else: no duty, role or approval rule changes.
import { z } from "zod";
import type { Query, TenantDb } from "../db/types.ts";
import { Provider } from "../models/catalog.ts";
import type { Routes } from "../models/port.ts";

export const Refs = z.array(z.strictObject({ provider: Provider, modelId: z.string().min(1), use: z.literal("escalation").optional() })).min(1).max(6)
  .refine((r) => r[0].use === undefined, "the first model is the route: it can't be the escalation");
export type Refs = z.infer<typeof Refs>;

export const routesOf = (db: TenantDb, orgId: string): Promise<Routes> =>
  db.withTenant(orgId, async (q) => Object.fromEntries((await q(`SELECT DISTINCT ON (route) route, refs FROM duty_routes ORDER BY route, seq DESC`)).rows.map((r) => [r.route, Refs.parse(r.refs)])));

/** By the database owner (scripts/providers.ts). */
export async function setRoute(q: Query, orgId: string, route: string, refs: unknown, at: string): Promise<void> {
  await q(`INSERT INTO duty_routes (org_id, route, refs, at) VALUES ($1, $2, $3, $4)`, [orgId, route, JSON.stringify(Refs.parse(refs)), at]);
}
