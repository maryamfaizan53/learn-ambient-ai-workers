// npm run identity:seed                          -> shows both bakeries' principals and writes nothing
// npm run identity:seed -- --domain <your-domain> --yes   -> writes them (as the database owner; the app can't)
// Uses DATABASE_URL from .env. The real, verified addresses never go in the repo: put them in .env as
// WORKER_PEOPLE={"sunrise-bakery":["owner@...","accountant@..."],"crescent-sweets":["owner@..."]} (the first one answers
// for the worker). Without it the example.com placeholders are used, which can receive nothing.
import { Pool } from "@neondatabase/serverless";
import { INTRODUCTION } from "../src/identity/introduction.ts";
import { Principal, samplePrincipals, savePrincipal } from "../src/identity/principals.ts";

const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const people = JSON.parse(process.env.WORKER_PEOPLE ?? "{}") as Record<string, string[]>;
const principals = samplePrincipals(arg("--domain")).map((p) => {
  const mine = people[p.orgId];
  return Principal.parse({ ...p, name: INTRODUCTION.name ?? p.name, ...(mine?.length ? { accountable: { ...p.accountable, email: mine[0] }, recipients: mine } : {}) });
});
for (const p of principals) console.log(`${p.id}: "${p.name}", ${p.accountable.name} answers for it; address ${p.address ?? "none yet"}; may write to ${p.recipients.length} address(es)${people[p.orgId] ? "" : " (placeholders)"}; keys ${Object.values(p.keyRefs).join(", ")}; limits $${p.limits.task_usd} a task, $${p.limits.duty_day_usd} a duty a day, $${p.limits.company_month_usd} a month`);
if (!process.argv.includes("--yes")) console.log("Nothing written. Add --yes to write them.");
else if (!process.env.DATABASE_URL) {
  console.log("DATABASE_URL is missing from .env");
  process.exitCode = 1;
} else {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    // The page where the owner sets the limits knows her by her sign-in, so the principal must name that same person.
    for (const p of principals) {
      const u = (await pool.query(`SELECT u."id" FROM "user" u JOIN "member" m ON m."userId" = u."id" WHERE lower(u."email") = lower($1) AND m."organizationId" = $2 AND m."role" = 'owner'`, [p.accountable.email, p.orgId])).rows[0];
      if (u) p.accountable.userId = u.id;
      else console.log(`${p.orgId}: no owner has signed up with the first address yet, so nobody can set its limits. Sign up, then run this again.`);
    }
    for (const p of principals) await savePrincipal((t, v) => pool.query(t, v as unknown[]), p);
    console.log(`Written: ${principals.length} principals.`);
  } finally {
    await pool.end();
  }
}
