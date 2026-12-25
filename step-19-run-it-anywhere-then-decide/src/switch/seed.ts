// Step 15: the two sandbox bakeries' provider settings (made up). Sunrise uses Ledger Desk's own Groq key; Crescent
// Sweets brought its own, which only Crescent's requests may use. Loaded by the database owner, never by the app.
import type { Query } from "../db/types.ts";
import { samplePrincipals } from "../identity/principals.ts";
import type { Provider } from "../models/catalog.ts";
import { rotateKey, type KeyOwner } from "./key-refs.ts";

export type ProviderSettings = { orgId: string; allowed: Provider[]; setBy: string; keys: { provider: Provider; owner: KeyOwner; ref?: string }[] };
/** Step 19: who pays the model providers. `hosted`: Ledger Desk, unless a shop brought its own key. `own-key`: every shop's own keys. `independent`: another account altogether, which has no Ledger Desk key to use. */
export type RunMode = "hosted" | "own-key" | "independent";
export const sampleProviders = (mode: RunMode = "hosted"): ProviderSettings[] =>
  mode !== "hosted" ? samplePrincipals().map((p) => ({ orgId: p.orgId, setBy: p.accountable.userId, allowed: ["workers-ai", "groq-gateway"], keys: [{ provider: "workers-ai", owner: "customer" }, { provider: "groq-gateway", owner: "customer" }] })) :
  samplePrincipals().map((p) => ({
    orgId: p.orgId, setBy: p.accountable.userId, allowed: ["workers-ai", "groq-gateway"],
    keys: [{ provider: "workers-ai", owner: "ledger-desk" }, p.orgId === "crescent-sweets" ? { provider: "groq-gateway", owner: "customer" } : { provider: "groq-gateway", owner: "ledger-desk", ref: "default" }],
  }));

/** Writes only what is missing: her own policy and the current keys are never written over. */
export async function saveProviders(q: Query, s: ProviderSettings, at: string): Promise<void> {
  if (!(await q(`SELECT 1 FROM provider_policies WHERE org_id = $1`, [s.orgId])).rows.length)
    await q(`INSERT INTO provider_policies (org_id, allowed, set_by, at) VALUES ($1, $2, $3, $4)`, [s.orgId, JSON.stringify(s.allowed), s.setBy, at]);
  for (const k of s.keys) if (!(await q(`SELECT 1 FROM provider_key_refs WHERE org_id = $1 AND provider = $2`, [s.orgId, k.provider])).rows.length) await rotateKey(q, s.orgId, k, at);
}
