// Step 11: the policy with its real connections, for one company. The actions key opens one short connection per call and is
// given to nothing else. A company with no such key has no policy: the worker then prepares and never acts.
import type { TenantDb } from "../db/types.ts";
import type { DutyStore } from "../duties/store.ts";
import { INTRODUCTION } from "../identity/introduction.ts";
import type { Key } from "../identity/keys.ts";
import type { InboxRole } from "../inbox/views.ts";
import type { Records } from "../records/index.ts";
import type { SourcesClient } from "../sources/client.ts";
import type { PolicyDeps } from "./authorize.ts";
import { connectActions, type ActionsClient } from "./sandbox.ts";

export function policyFor(o: { db: TenantDb; records: Records; duties: DutyStore; sources: SourcesClient; url: string; key: Key; company: string; roleOf(companyId: string, userId: string): Promise<InboxRole | undefined>; now(): string }): PolicyDeps {
  const once = async <T>(f: (c: ActionsClient) => Promise<T>): Promise<T> => {
    const c = await connectActions({ url: o.url, token: o.key });
    try { return await f(c); } finally { await c.close().catch(() => {}); }
  };
  return {
    db: o.db, records: o.records, duties: o.duties, sources: o.sources, now: o.now, introduction: INTRODUCTION, company: o.company, roleOf: o.roleOf,
    actions: { perform: (action, a) => once((c) => c.perform(action, a)), receipt: (k) => once((c) => c.receipt(k)), close: async () => {} },
  };
}
