// Step 15: a company's provider settings, by the database owner (the app can't write keys or routes). Uses DATABASE_URL.
//   npm run providers -- --company sunrise-bakery                                  shows policy, key names, routes, changes
//   npm run providers -- --seed --yes                                              both sandbox bakeries, only what is missing
//   npm run providers -- --seed --mode independent --yes                           step 19: in a second account, the shop's own keys only
//   npm run providers -- --company sunrise-bakery --route watch-bills --to workers-ai:@cf/openai/gpt-oss-120b,groq-gateway:openai/gpt-oss-120b --yes
//     (step 16: a model with ! after it is asked only when an answer was unusable: ...,workers-ai:@cf/openai/gpt-oss-120b!)
//   npm run providers -- --company crescent-sweets --rotate groq-gateway --yes      the next version's name; store the key under it first
//   npm run providers -- --company sunrise-bakery --rotate groq-gateway --owner customer --yes   step 19: from now on this shop's own key
//   npm run providers -- --company crescent-sweets --revoke groq-gateway --why "left on a laptop" --yes
// Without --yes nothing is written. No key value is ever read, asked for or printed. Her policy is hers: she sets it at /providers.
import { Pool } from "@neondatabase/serverless";
import { Provider } from "../src/models/catalog.ts";
import { rotateKey, revokeKey, type KeyOwner } from "../src/switch/key-refs.ts";
import { setRoute } from "../src/switch/routes.ts";
import { sampleProviders, saveProviders, type RunMode } from "../src/switch/seed.ts";

const has = (f: string) => process.argv.includes(f);
const arg = (f: string) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : undefined; };

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing from .env");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  const q = (t: string, v?: unknown[]) => client.query(t, v) as Promise<{ rows: any[] }>;
  const at = new Date().toISOString();
  try {
    await q("BEGIN");
    if (arg("--mode") && !["hosted", "own-key", "independent"].includes(arg("--mode")!)) throw new Error("--mode is hosted, own-key or independent");
    if (has("--seed")) {
      for (const s of sampleProviders((arg("--mode") ?? "hosted") as RunMode)) {
        const owner = (await q(`SELECT accountable->>'userId' AS id FROM worker_principals WHERE org_id = $1`, [s.orgId])).rows[0]?.id;
        if (!owner) throw new Error(`${s.orgId} has no worker principal yet: npm run identity:seed first`);
        await saveProviders(q, { ...s, setBy: owner }, at);
        console.log(`${s.orgId}: allowed ${s.allowed.join(", ")}; keys ${s.keys.map((k) => `${k.provider} (${k.owner}'s)`).join(", ")}`);
      }
    } else {
      const company = arg("--company");
      if (!company) throw new Error("give --company <id> or --seed");
      const keyOwner = async (p: Provider): Promise<KeyOwner> => (await q(`SELECT owner FROM provider_key_refs WHERE org_id = $1 AND provider = $2 ORDER BY version DESC LIMIT 1`, [company, p])).rows[0]?.owner ?? "ledger-desk";
      if (has("--route")) {
        const refs = (arg("--to") ?? "").split(",").map((x) => ({ provider: x.slice(0, x.indexOf(":")), modelId: x.slice(x.indexOf(":") + 1).replace(/!$/, ""), ...(x.endsWith("!") ? { use: "escalation" } : {}) }));
        await setRoute(q, company, arg("--route")!, refs, at);
      }
      if (arg("--owner") && !["customer", "ledger-desk"].includes(arg("--owner")!)) throw new Error("--owner is customer or ledger-desk");
      if (has("--rotate")) {
        const provider = Provider.parse(arg("--rotate"));
        const k = await rotateKey(q, company, { provider, owner: (arg("--owner") as KeyOwner | undefined) ?? await keyOwner(provider) }, at);
        console.log(`The next key's name is ${k.ref}. Store the new key under exactly that name BEFORE you write this with --yes: ${provider === "groq-gateway" ? "AI Gateway > Provider Keys > Groq, as the alias" : "a Worker secret, set in your own terminal"}. End the old key after the next request has worked.`);
      }
      if (has("--revoke")) console.log(`Revoked: ${(await revokeKey(q, company, Provider.parse(arg("--revoke")), arg("--why") ?? "no reason given", at)) ?? "nothing, there was no live key"}. Also delete the key itself at the provider and in AI Gateway or the Worker's secrets.`);
      const show = async (title: string, sql: string) => { console.log(`\n${title}`); console.table((await q(sql, [company])).rows); };
      await show("Providers she allows (the newest counts)", `SELECT allowed, set_by, at FROM provider_policies WHERE org_id = $1 ORDER BY seq DESC LIMIT 3`);
      await show("Key names (the highest version counts)", `SELECT provider, version, owner, ref, revoked_at, why FROM provider_key_refs WHERE org_id = $1 ORDER BY provider, version`);
      await show("Routes", `SELECT DISTINCT ON (route) route, refs, at FROM duty_routes WHERE org_id = $1 ORDER BY route, seq DESC`);
      await show("Changes of model", `SELECT route, seq, from_ref, to_ref, approvals_ended, at FROM model_checkpoints WHERE org_id = $1 ORDER BY at`);
    }
    await q(has("--yes") ? "COMMIT" : "ROLLBACK");
    console.log(has("--yes") ? "Written." : "\nNothing was written. Add --yes to write a change.");
  } catch (e) {
    await q("ROLLBACK");
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
