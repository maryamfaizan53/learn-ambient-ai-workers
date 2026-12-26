// Step 8: what the deployed Worker needs to serve the inbox: the person's inbox role, read from the database on every
// request, and the company's own sources. The company comes from the verified session, never from the request.
import type { TenantDb } from "../db/types.ts";
import type { SessionSource } from "../tenant/tenant.ts";
import { createNeonRecords } from "../records/index.ts";
import { createNeonDutyStore } from "../duties/store.ts";
import { connectSources, type SourcesClient } from "../sources/client.ts";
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

export type InboxEnv = { SOURCES_URL?: string; SOURCES_TOKENS_BY_TENANT?: string; BETTER_AUTH_URL: string; /** Set only by wrangler.demo.jsonc: the synthetic day the inbox is shown at. */ INBOX_DEMO_NOW?: string };

/** The real time, or the demo day's. A value that isn't a time with its zone stops the inbox instead of showing a wrong day. */
export function inboxClock(demoNow?: string): () => string {
  if (!demoNow) return () => new Date().toISOString();
  if (!/T.*(Z|[+-]\d\d:\d\d)$/.test(demoNow) || Number.isNaN(Date.parse(demoNow))) throw new Error("INBOX_DEMO_NOW must be a time with its zone");
  return () => demoNow;
}

/** The inbox for one company, or undefined when its sources aren't connected (the inbox is then not offered). */
export async function inboxFor(env: InboxEnv, db: TenantDb, companyId: string): Promise<(InboxDeps & { close(): Promise<void> }) | undefined> {
  const tokens = JSON.parse(env.SOURCES_TOKENS_BY_TENANT ?? "{}") as Record<string, string>;
  if (!env.SOURCES_URL || !Object.hasOwn(tokens, companyId)) return undefined;
  // One short connection per read, so nothing outlives a streamed MCP response (the inbox reads sources only to show them).
  const url = env.SOURCES_URL, token = tokens[companyId];
  const sources: SourcesClient = {
    async call(tool, args) {
      const c = await connectSources({ url, token });
      try { return await c.call(tool, args); } finally { await c.close().catch(() => {}); }
    },
    close: async () => {},
  };
  return {
    records: createNeonRecords(db),
    duties: createNeonDutyStore(db),
    sources,
    now: inboxClock(env.INBOX_DEMO_NOW),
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
