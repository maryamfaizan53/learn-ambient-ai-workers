// Step 15: which key a company's requests use at a provider. Neon holds the key's name; the value stays in AI Gateway
// (Groq) or in the Worker's secrets (Workers AI). A rotation is a new version of the name, so the next request uses the
// new key; a revocation leaves the company with no key there, and the port refuses. An older key is never used instead,
// and Ledger Desk's key never stands in for a customer's own.
import type { Query, TenantDb } from "../db/types.ts";
import { isKeyName, type Key, type NoKey } from "../identity/keys.ts";
import type { Provider } from "../models/catalog.ts";

export type KeyOwner = "ledger-desk" | "customer";
export type KeyRef = { provider: Provider; version: number; owner: KeyOwner; ref: string; revokedAt: string | null; why: string | null };
/** What the port needs for one request: an alias for the gateway, or a token from the vault. */
export type ProviderKey = { ok: true; ref: string; alias?: string; token?: Key } | { ok: false; reason: string };

/** The one name a key may have: the company is part of it, so another company's own key can never be named here. */
export function nameFits(orgId: string, r: Pick<KeyRef, "provider" | "version" | "owner" | "ref">): boolean {
  if (r.provider === "workers-ai") return isKeyName(orgId, "workers-ai", r.ref);
  if (r.owner === "customer") return r.ref === `${orgId}--groq--v${r.version}`;
  return r.ref === "default" || /^ledger-desk--groq--v\d+$/.test(r.ref);
}

const row = (r: any): KeyRef => ({ provider: r.provider, version: r.version, owner: r.owner, ref: r.ref, revokedAt: r.revoked_at ? new Date(r.revoked_at).toISOString() : null, why: r.why });
export const keyRefsOf = (db: TenantDb, orgId: string) => db.withTenant(orgId, async (q) => (await q(`SELECT * FROM provider_key_refs ORDER BY provider, version`)).rows.map(row));

export type NamedSecret = (orgId: string, ref: string) => Key;
/** Read from the record for every request, so a rotation or a revocation counts from the next one. */
export function providerKeys(db: TenantDb, secret: NamedSecret): (orgId: string, provider: Provider) => Promise<ProviderKey> {
  return async (orgId, provider) => {
    const r = (await keyRefsOf(db, orgId)).filter((x) => x.provider === provider).at(-1);
    if (!r) return { ok: false, reason: `this company has no key for ${provider}` };
    if (r.revokedAt) return { ok: false, reason: `the key ${r.ref} was revoked at ${r.revokedAt}${r.why ? ` (${r.why})` : ""}` };
    if (!nameFits(orgId, r)) return { ok: false, reason: `${r.ref} isn't this company's key for ${provider}` };
    if (provider === "groq-gateway") return { ok: true, ref: r.ref, alias: r.ref };
    try {
      return { ok: true, ref: r.ref, token: secret(orgId, r.ref) };
    } catch (e) {
      return { ok: false, reason: (e as NoKey).message };
    }
  };
}

// ---------- by the database owner only (scripts/providers.ts): the app role can't write a reference ----------
/** Points the company at a new key. The key itself is stored first, under this name, by a person. Returns the new version. */
export async function rotateKey(q: Query, orgId: string, k: { provider: Provider; owner: KeyOwner; ref?: string }, at: string): Promise<KeyRef> {
  const last = (await q(`SELECT COALESCE(max(version), 0) AS v FROM provider_key_refs WHERE org_id = $1 AND provider = $2`, [orgId, k.provider])).rows[0].v;
  const version = Number(last) + 1;
  const base = `KEY_${orgId}__workers-ai`.toUpperCase().replace(/[^A-Z0-9_]/g, "_");
  const ref = k.ref ?? (k.provider === "workers-ai" ? (version === 1 ? base : `${base}_V${version}`) : `${k.owner === "customer" ? orgId : "ledger-desk"}--groq--v${version}`);
  if (!nameFits(orgId, { ...k, version, ref })) throw new Error(`${ref} can't be ${orgId}'s key for ${k.provider}`);
  await q(`INSERT INTO provider_key_refs (org_id, provider, version, owner, ref, set_at) VALUES ($1, $2, $3, $4, $5, $6)`, [orgId, k.provider, version, k.owner, ref, at]);
  return { provider: k.provider, version, owner: k.owner, ref, revokedAt: null, why: null };
}

/** Ends the company's current key at a provider. Every older version is already out of use. */
export async function revokeKey(q: Query, orgId: string, provider: Provider, why: string, at: string): Promise<string | undefined> {
  return (await q(`UPDATE provider_key_refs SET revoked_at = $3, why = $4 WHERE org_id = $1 AND provider = $2 AND revoked_at IS NULL AND version = (SELECT max(version) FROM provider_key_refs WHERE org_id = $1 AND provider = $2) RETURNING ref`, [orgId, provider, at, why])).rows[0]?.ref;
}
