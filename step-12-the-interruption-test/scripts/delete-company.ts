// Delete one company's data from every Postgres store, with a lineage record and a check afterwards (step 30).
// Usage (DATABASE_URL in .env, pointing at a Neon DEV branch first, as the owner role):
//   npm run delete-company -- --company <id> --confirm <id> --request <your-request-id>
// The company id is typed twice on purpose. The whole deletion is one transaction: if the check afterwards
// finds anything left, nothing is deleted. Stores outside Postgres are listed for the founder to finish by hand.
import { Pool } from "@neondatabase/serverless";
import { deleteCompany, membersOf } from "../src/deletion/delete-company.ts";

const arg = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
const company = arg("company"), confirm = arg("confirm"), request = arg("request");
if (!company || company !== confirm || !request) {
  console.log("Usage: npm run delete-company -- --company <id> --confirm <same id> --request <request id>");
  process.exit(1);
}
if (!process.env.DATABASE_URL) { console.log("DATABASE_URL is missing from .env"); process.exit(1); }
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  const members = await membersOf((t, p) => client.query(t, p as any[]), company);
  await client.query("BEGIN");
  const lineage = await deleteCompany((t, p) => client.query(t, p as any[]), company, request);
  await client.query("COMMIT");
  console.table(lineage.map((r) => ({ store: r.store, action: r.action, before: r.rowsBefore ?? "", after: r.rowsAfter ?? "", note: r.note ?? "" })));
  console.log(`Deleted. Lineage saved under request ${request}.`);
  if (process.env.WORKER_URL && process.env.ADMIN_TOKEN && members.length) {
    const r = await fetch(`${process.env.WORKER_URL}/admin/forget-conversations`, { method: "POST", headers: { authorization: `Bearer ${process.env.ADMIN_TOKEN}`, "content-type": "application/json" }, body: JSON.stringify({ companyId: company, userIds: members }) });
    console.log(`Conversations: HTTP ${r.status}`, r.ok ? await r.json() : "");
  } else {
    console.log(`Conversations of ${members.length} member(s) not deleted yet: set WORKER_URL and ADMIN_TOKEN, or call /admin/forget-conversations by hand.`);
  }
  console.log('Finish the other "not_deletable_here" stores by hand.');
} catch (e) {
  await client.query("ROLLBACK");
  console.log(`Nothing was deleted: ${(e as Error).message}`);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
