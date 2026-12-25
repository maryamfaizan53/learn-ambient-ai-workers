// Step 19: puts an export into this account's database (DATABASE_URL in .env: the second Neon project, never the first).
//   npm run restore:company -- --file exports/<file>.json --people u-nadia=<her user ID here>,u-imran=<his>          shows what it would do
//   npm run restore:company -- --file ... --people ... --yes                                                        writes it, all or nothing
// EVENTS_SIGNING_KEY must be this account's: waiting events are signed again with it. The worker stays off until you switch
// it on, and every old approval stays void.
import { readFileSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";
import { restoreCompany } from "../src/portability/restore.ts";

const arg = (f: string) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : undefined; };
const file = arg("--file"), key = process.env.EVENTS_SIGNING_KEY;
if (!file || !process.env.DATABASE_URL || !key) {
  console.log("Needs --file <export>, and DATABASE_URL and EVENTS_SIGNING_KEY of this account in .env");
  process.exit(1);
}
const people = Object.fromEntries((arg("--people") ?? "").split(",").filter(Boolean).map((x) => x.split("=") as [string, string]));
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("BEGIN");
  const r = await restoreCompany((t, v) => client.query(t, v as unknown[]) as never, JSON.parse(readFileSync(file, "utf8")), { at: new Date().toISOString(), people, signingKey: key });
  const yes = process.argv.includes("--yes");
  await client.query(yes ? "COMMIT" : "ROLLBACK");
  console.table(Object.fromEntries(Object.entries(r.rows).filter(([, n]) => n)));
  console.log(`${yes ? "Restored." : "It fits. Nothing was written: add --yes."} Approvals that no longer count: ${r.approvalsEnded}. Standing permissions ended: ${r.permissionsEnded}. The worker is still off.`);
} catch (e) {
  await client.query("ROLLBACK");
  console.log(`Nothing was restored: ${(e as Error).message}`);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
