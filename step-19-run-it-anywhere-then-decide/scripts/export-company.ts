// Step 19: one customer's work in one file, for the customer to take away. By the database owner; the worker must be off.
//   npm run worker:switch -- --company sunrise-bakery --off --yes
//   npm run export:company -- --company sunrise-bakery
// Uses DATABASE_URL from .env. Writes exports/<company>-worker-<time>.json. exports/ is ignored by git: the file is the
// customer's. Every value in .env that is a key, a token or an address with a password is looked for and taken out.
import { mkdirSync, writeFileSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";
import { exportCompany } from "../src/portability/export.ts";

const arg = (f: string) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : undefined; };
const company = arg("--company");
if (!company || !process.env.DATABASE_URL) {
  console.log(company ? "DATABASE_URL is missing from .env" : "Usage: npm run export:company -- --company <id>");
  process.exit(1);
}
const secrets = Object.entries(process.env).filter(([k, v]) => v && /KEY|TOKEN|SECRET|PASSWORD|DATABASE_URL/i.test(k)).map(([, v]) => v!);
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const f = await exportCompany((t, v) => client.query(t, v as unknown[]) as never, company, new Date().toISOString(), secrets);
  await client.query("COMMIT");
  mkdirSync("exports", { recursive: true });
  const path = `exports/${company}-worker-${f.exported_at.slice(0, 19).replace(/:/g, "")}.json`;
  writeFileSync(path, JSON.stringify(f, null, 1));
  console.table(Object.fromEntries(Object.entries(f.tables).filter(([, r]) => r.length).map(([t, r]) => [t, r.length])));
  console.log(`Saved ${path}. Taken out because it looked like a key: ${f.removed}. People to name in the next account: ${f.people.join(", ") || "none"}.`);
  console.log("Left behind on purpose, with the reason: see left_behind in the file. The books leave with npm run export-books.");
} catch (e) {
  await client.query("ROLLBACK");
  console.log(`Nothing was exported: ${(e as Error).message}`);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
