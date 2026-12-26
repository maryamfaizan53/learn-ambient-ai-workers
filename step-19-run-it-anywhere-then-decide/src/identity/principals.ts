// Step 10: the worker's principal at a company: who it is there, who answers for it, its address, the names of its keys
// and its limits. Read under the company's row-level security; the app role can't write one.
import { z } from "zod";
import type { Query, TenantDb } from "../db/types.ts";
import { browserFileOf } from "../browser/company-file.ts";
import { STARTING_LIMITS } from "./introduction.ts";
import { keyName, type Service } from "./keys.ts";

const usd = z.number().min(0).max(1000);
export const Principal = z.strictObject({
  orgId: z.string().regex(/^[a-z0-9-]{3,64}$/),
  id: z.string().regex(/^worker:[a-z0-9-]{3,64}$/),
  name: z.string().min(3).max(80),
  accountable: z.strictObject({ userId: z.string(), name: z.string(), email: z.email() }),
  address: z.email().toLowerCase().nullable(),
  recipients: z.array(z.email().toLowerCase()),
  keyRefs: z.record(z.string(), z.string().regex(/^KEY_[A-Z0-9_]+$/)),
  limits: z.strictObject({ task_usd: usd, duty_day_usd: usd, company_month_usd: usd }),
  status: z.enum(["on", "off"]),
});
export type Principal = z.infer<typeof Principal>;

const row = (r: any): Principal => Principal.parse({ orgId: r.org_id, id: r.id, name: r.name, accountable: r.accountable, address: r.address, recipients: r.recipients, keyRefs: r.key_refs, limits: r.own_limits ?? r.limits, status: r.status });

/** Inside a transaction whose company is set: that company's principal, with the limits its owner set, if she has. */
export async function principalTx(q: Query): Promise<Principal | undefined> {
  const r = (await q(`SELECT p.*, (SELECT l.limits FROM spending_limits l WHERE l.org_id = p.org_id ORDER BY l.seq DESC LIMIT 1) AS own_limits FROM worker_principals p WHERE p.org_id = current_setting('app.company_id', true)`)).rows[0];
  return r && row(r);
}
export const principalOf = (db: TenantDb, orgId: string) => db.withTenant(orgId, principalTx);

/** The database owner loads a principal (never the app role, which may only read one). */
export async function savePrincipal(q: Query, p: Principal): Promise<void> {
  const x = Principal.parse(p);
  await q(
    `INSERT INTO worker_principals (org_id, id, name, accountable, address, recipients, key_refs, limits, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (org_id) DO UPDATE SET name = $3, accountable = $4, address = $5, recipients = $6, key_refs = $7, limits = $8, status = $9`,
    [x.orgId, x.id, x.name, JSON.stringify(x.accountable), x.address, JSON.stringify(x.recipients), JSON.stringify(x.keyRefs), JSON.stringify(x.limits), x.status],
  );
}

/** Step 19: the database owner switches a company's worker off or on (scripts/worker-switch.ts). Off, it does nothing and what arrives waits. */
export async function setWorkerStatus(q: Query, orgId: string, status: "on" | "off"): Promise<boolean> {
  return (await q(`UPDATE worker_principals SET status = $2 WHERE org_id = $1 RETURNING org_id`, [orgId, status])).rows.length === 1;
}

/**
 * Step 19: the stop for every shop at once, as PILOT.md asks. It says so when it can see no worker at all: with the wrong
 * database user, row-level security hides every row, and "0 switched off" would look like a stop. Switching back on is one
 * shop at a time (setWorkerStatus), so a shop that was off before stays off.
 */
export async function switchEveryoneOff(q: Query): Promise<{ shops: string[]; changed: number }> {
  if (!(await q(`SELECT org_id FROM worker_principals`)).rows.length) throw new Error("I can see no worker here, so nothing was switched off. Use the database owner's address.");
  const changed = (await q(`UPDATE worker_principals SET status = 'off' WHERE status <> 'off' RETURNING org_id`)).rows.length;
  const now = (await q(`SELECT org_id, status FROM worker_principals ORDER BY org_id`)).rows as { org_id: string; status: string }[];
  const on = now.filter((x) => x.status !== "off").map((x) => x.org_id);
  if (on.length) throw new Error(`still on: ${on.join(", ")}`);
  return { shops: now.map((x) => x.org_id), changed };
}

const SERVICES: Service[] = ["sources", "actions", "workers-ai", "ai-gateway"];
const refs = (orgId: string) => Object.fromEntries([...SERVICES, ...browserFileOf(orgId).portals.map((p) => p.signIn as Service)].map((s) => [s, keyName(orgId, s)]));

/** Both sandbox bakeries' principals (synthetic people). One address per company (my design call); the domain comes from the seed command. */
export function samplePrincipals(domain?: string): Principal[] {
  const make = (orgId: string, short: string, who: Principal["accountable"], others: string[]): Principal => ({
    orgId, id: `worker:${orgId}`, name: "Ledger Desk bookkeeping worker", accountable: who, address: domain ? `worker@${short}.${domain}` : null,
    recipients: [who.email, ...others], keyRefs: refs(orgId), limits: { ...STARTING_LIMITS }, status: "on",
  });
  return [
    make("sunrise-bakery", "sunrise", { userId: "u-nadia", name: "Nadia", email: "nadia@sunrise-bakery.example.com" }, ["imran@accounts.example.com"]),
    make("crescent-sweets", "crescent", { userId: "u-sana", name: "Sana", email: "sana@crescent-sweets.example.com" }, []),
  ];
}
