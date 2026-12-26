// Step 19: switches one company's worker off or on, or every company's off, by the database owner. Off: it does nothing,
// and what arrives waits.
//   npm run worker:switch -- --company sunrise-bakery            shows it
//   npm run worker:switch -- --company sunrise-bakery --off --yes
//   npm run worker:switch -- --company sunrise-bakery --on --yes
//   npm run worker:switch -- --all                               shows them all
//   npm run worker:switch -- --all --off --yes                   the pilot's stop (PILOT.md). On again is one shop at a time.
import { Pool } from "@neondatabase/serverless";
import { setWorkerStatus, switchEveryoneOff } from "../src/identity/principals.ts";

const began = Date.now();
const has = (f: string) => process.argv.includes(f);
const i = process.argv.indexOf("--company"), company = i > 0 ? process.argv[i + 1] : undefined, all = has("--all");
if (!company === !all || !process.env.DATABASE_URL || (has("--on") && has("--off"))) {
  console.log("Usage: npm run worker:switch -- (--company <id> | --all) [--on | --off] [--yes], with DATABASE_URL in .env");
  process.exit(1);
}
if (all && has("--on")) {
  console.log("Switch shops on one at a time, with --company: a shop that was off before the stop must stay off.");
  process.exit(1);
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  const q = (t: string, v?: unknown[]) => pool.query(t, v as unknown[]) as never;
  if (all) {
    if (has("--off") && has("--yes")) {
      const r = await switchEveryoneOff(q);
      console.log(`Every worker is off: ${r.shops.join(", ")} (${r.changed} switched now, ${r.shops.length - r.changed} off before). It took ${((Date.now() - began) / 1000).toFixed(1)} seconds.`);
    } else {
      const rows = (await pool.query(`SELECT org_id, status FROM worker_principals ORDER BY org_id`)).rows as { org_id: string; status: string }[];
      for (const r of rows) console.log(`${r.org_id}: ${r.status}`);
      if (!rows.length) console.log("I can see no worker here. Is this the database owner's address?");
      if (has("--off")) console.log("Add --yes to switch every one of them off.");
    }
  } else {
    const want = has("--on") ? "on" : has("--off") ? "off" : undefined;
    if (want && has("--yes") && !(await setWorkerStatus(q, company!, want))) throw new Error(`${company} has no worker here`);
    const now = (await pool.query(`SELECT status FROM worker_principals WHERE org_id = $1`, [company])).rows[0]?.status;
    console.log(`${company}: ${now ?? "no worker here"}${want && !has("--yes") ? `. Add --yes to switch it ${want}.` : ""}`);
  }
} catch (e) {
  console.log((e as Error).message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
