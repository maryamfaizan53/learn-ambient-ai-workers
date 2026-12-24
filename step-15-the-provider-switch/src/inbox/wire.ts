// Step 8: what the deployed Worker needs to serve the inbox: the person's inbox role, read from the database on every
// request, and the company's own sources. The company comes from the verified session, never from the request.
import type { TenantDb } from "../db/types.ts";
import type { SessionSource } from "../tenant/tenant.ts";
import { createNeonRecords } from "../records/index.ts";
import { createNeonDutyStore } from "../duties/store.ts";
import { connectSources, type SourcesClient } from "../sources/client.ts";
import { companyOf, guardSources, revokedFor } from "../quarantine/guard.ts";
import { vault } from "../identity/keys.ts";
import { principalOf } from "../identity/principals.ts";
import { receivedItems } from "../identity/received.ts";
import { createNeonMeter } from "../identity/spending.ts";
import { today } from "../identity/today.ts";
import { policyFor } from "../policy/wire.ts";
import { browserClient, type RunnerNamespace } from "../browser/client.ts";
import type { InboxDeps, Viewer } from "./inbox.ts";
import type { InboxRole } from "./views.ts";

/** The member table's role, as the inbox reads it: owner and accountant as themselves, any other member a viewer. */
export function inboxRoleOf(db: TenantDb) {
  return async (companyId: string, userId: string): Promise<InboxRole | undefined> => {
    const r = await db.withTenant(companyId, (q) => q(`SELECT role FROM "member" WHERE "organizationId" = $1 AND "userId" = $2`, [companyId, userId]));
    const role = r.rows[0]?.role as string | undefined;
    if (!role) return undefined;
    return role === "owner" || role === "accountant" ? role : "viewer";
  };
}

export type InboxEnv = { SOURCES_URL?: string; BETTER_AUTH_URL: string; COMPANY_NAMES?: string; BROWSER_RUNNER?: RunnerNamespace };

export function companyName(names: string | undefined, companyId: string): string {
  try {
    return (JSON.parse(names ?? "{}") as Record<string, string>)[companyId] ?? companyId;
  } catch {
    return companyId;
  }
}

/** The inbox for one company, or undefined when its sources aren't connected (the inbox is then not offered). */
export async function inboxFor(env: InboxEnv, db: TenantDb, companyId: string): Promise<(InboxDeps & { close(): Promise<void> }) | undefined> {
  if (!env.SOURCES_URL) return undefined;
  // Step 10: the company's own key, by the name on its principal.
  const p = await principalOf(db, companyId);
  const keys = vault(env as unknown as Record<string, unknown>);
  if (!p || !keys.has(p, "sources")) return undefined;
  // One short connection per read, so nothing outlives a streamed MCP response (the inbox reads sources only to show them).
  const url = env.SOURCES_URL, token = keys.key(p, "sources");
  const raw: SourcesClient = {
    async call(tool, args) {
      const c = await connectSources({ url, token });
      try { return await c.call(tool, args); } finally { await c.close().catch(() => {}); }
    },
    close: async () => {},
  };
  const records = createNeonRecords(db), duties = createNeonDutyStore(db), now = () => new Date().toISOString();
  const sources = guardSources(raw, companyOf(p), revokedFor(db, companyId, "watch-bills", now)); // step 12
  return {
    records,
    duties,
    sources,
    received: (c) => receivedItems(db, c),
    // Step 11: only a company with an actions key can approve something that acts.
    ...(keys.has(p, "actions") ? { policy: policyFor({ db, records, duties, sources, url, key: keys.key(p, "actions"), company: companyName(env.COMPANY_NAMES, companyId), roleOf: inboxRoleOf(db), now, ...(env.BROWSER_RUNNER ? { portal: browserClient(env.BROWSER_RUNNER, companyId) } : {}) }) } : {}),
    now,
    itemLink: (_c, taskId) => `${env.BETTER_AUTH_URL}/inbox/${encodeURIComponent(taskId)}`,
    close: async () => {},
  };
}

/** The web view's viewer: the verified session's person and active company, with the role read now. */
export async function webViewer(sessions: SessionSource, db: TenantDb, req: Request): Promise<Viewer | undefined> {
  const s = await sessions.verify(req);
  if (!s?.activeCompanyId) return undefined;
  const role = await inboxRoleOf(db)(s.activeCompanyId, s.userId);
  return role ? { companyId: s.activeCompanyId, userId: s.userId, role } : undefined;
}

/** Step 10: what the worker did today at one company, from its records. */
export const todayFor = (db: TenantDb, companyId: string) => today(db, createNeonMeter(db), companyId, Date.now());
