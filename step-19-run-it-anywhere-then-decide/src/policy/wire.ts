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
import { ADVICE } from "../browser/advice.ts";
import { connectActions, type ActionsClient, type Receipt } from "./sandbox.ts";

/** Step 13: the company's browser, as the policy sees it: one action, and what the portal shows for it. */
export type PortalActions = {
  submitAdvice(a: { action_key: string; params: Record<string, unknown> }): Promise<{ receipt: Receipt } | { refused: string }>;
  adviceReceipt(actionKey: string): Promise<Receipt | undefined>;
};
/** Each action goes to the place that does it; a key names its action, so its receipt is read from the same place. */
export const actionsBy = (sandbox: ActionsClient, portal: PortalActions | undefined): ActionsClient => ({
  perform: async (action, a) => (action !== ADVICE ? sandbox.perform(action, a) : portal ? portal.submitAdvice({ action_key: a.action_key, params: a.params }) : { refused: "the worker has no browser at this company" }),
  receipt: async (k) => (!k.endsWith(`:${ADVICE}`) ? sandbox.receipt(k) : portal?.adviceReceipt(k)),
  close: () => sandbox.close(),
});

export function policyFor(o: { db: TenantDb; records: Records; duties: DutyStore; sources: SourcesClient; url: string; key: Key; company: string; roleOf(companyId: string, userId: string): Promise<InboxRole | undefined>; now(): string; portal?: PortalActions }): PolicyDeps {
  const once = async <T>(f: (c: ActionsClient) => Promise<T>): Promise<T> => {
    const c = await connectActions({ url: o.url, token: o.key });
    try { return await f(c); } finally { await c.close().catch(() => {}); }
  };
  return {
    db: o.db, records: o.records, duties: o.duties, sources: o.sources, now: o.now, introduction: INTRODUCTION, company: o.company, roleOf: o.roleOf,
    actions: actionsBy({ perform: (action, a) => once((c) => c.perform(action, a)), receipt: (k) => once((c) => c.receipt(k)), close: async () => {} }, o.portal),
  };
}
