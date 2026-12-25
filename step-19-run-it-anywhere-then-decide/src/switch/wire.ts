// Step 15: the deployed worker's model port, the same for every entry: policy, key references and routes from each
// company's record, qualification from the records built into this release, and a checkpoint when a model changes. With no
// route row, a company's work has no model: it stops, waits and asks.
import type { TenantDb } from "../db/types.ts";
import { NoKey, providerSecret, vault } from "../identity/keys.ts";
import type { Principal } from "../identity/principals.ts";
import type { Meter } from "../identity/spending.ts";
import { createNeonOutboundLog } from "../models/outbound-log.ts";
import { createPort, type ModelRef } from "../models/port.ts";
import type { Records } from "../records/index.ts";
import { checkpoint } from "./checkpoint.ts";
import { providerKeys } from "./key-refs.ts";
import { policyOf } from "./policy.ts";
import { QUALIFIED } from "./qualified.generated.ts";
import { routesOf } from "./routes.ts";

export const qualifiedNow = (ref: ModelRef, duty: string) => QUALIFIED.some((q) => q.provider === ref.provider && q.modelId === ref.modelId && q.duty === duty);

export function companyPort(env: Record<string, unknown> & { CLOUDFLARE_ACCOUNT_ID?: string; CLOUDFLARE_GATEWAY_ID?: string }, d: { db: TenantDb; meter: Meter; records: Records; principal(orgId: string): Principal | undefined; now(): string }) {
  const keys = vault(env);
  const optional = (p: Principal, s: "workers-ai" | "ai-gateway") => {
    try {
      return keys.key(p, s);
    } catch (e) {
      if (e instanceof NoKey) return undefined;
      throw e;
    }
  };
  return createPort({
    config: (orgId) => {
      const p = d.principal(orgId);
      return p ? { accountId: env.CLOUDFLARE_ACCOUNT_ID, gatewayId: env.CLOUDFLARE_GATEWAY_ID, workersAiToken: optional(p, "workers-ai"), gatewayToken: optional(p, "ai-gateway") } : {};
    },
    log: createNeonOutboundLog(d.db), meter: d.meter,
    policy: (orgId) => policyOf(d.db, orgId),
    keyFor: providerKeys(d.db, providerSecret(env)),
    routes: (orgId) => routesOf(d.db, orgId),
    isQualified: qualifiedNow,
    beforeModel: (tag, ref) => checkpoint(d, tag, ref),
  });
}
