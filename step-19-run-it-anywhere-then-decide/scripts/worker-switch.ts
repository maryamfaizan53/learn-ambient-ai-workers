// Step 19: switches one company's worker off or on, by the database owner. Off: it does nothing, and what arrives waits.
//   npm run worker:switch -- --company sunrise-bakery            shows it
//   npm run worker:switch -- --company sunrise-bakery --off --yes
//   npm run worker:switch -- --company sunrise-bakery --on --yes
import { Pool } from "@neondatabase/serverless";
import { setWorkerStatus } from "../src/identity/principals.ts";

const has = (f: string) => process.argv.includes(f);
const i = process.argv.indexOf("--company"), company = i > 0 ? process.argv[i + 1] : undefined;
if (!company || !process.env.DATABASE_URL || (has("--on") && has("--off"))) {
  console.log("Usage: npm run worker:switch -- --company <id> [--on | --off] [--yes], with DATABASE_URL in .env");
  process.exit(1);
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  const q = (t: string, v?: unknown[]) => pool.query(t, v as unknown[]) as never;
  const want = has("--on") ? "on" : has("--off") ? "off" : undefined;
  if (want && has("--yes") && !(await setWorkerStatus(q, company, want))) throw new Error(`${company} has no worker here`);
  const now = (await pool.query(`SELECT status FROM worker_principals WHERE org_id = $1`, [company])).rows[0]?.status;
  console.log(`${company}: ${now ?? "no worker here"}${want && !has("--yes") ? `. Add --yes to switch it ${want}.` : ""}`);
} catch (e) {
  console.log((e as Error).message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
