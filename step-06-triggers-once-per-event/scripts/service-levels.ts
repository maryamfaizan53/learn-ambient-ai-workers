// Step 35: the founder's two service levels, per shop and overall, for the last N days (default 7).
// Founder-only: reads DATABASE_URL from .env. Prints shop ids and percentages, never names or amounts.
// Usage: npm run service-levels -- [days]
import { Pool } from "@neondatabase/serverless";
import { neonTenantDb } from "../src/db/neon.ts";
import { createNeonUsageLog } from "../src/usage/usage.ts";
import { alerts, listLevel, replyLevel } from "../src/ops/service-levels.ts";

const days = Number(process.argv[2] ?? 7);
const since = Date.now() - days * 86_400_000;
if (!process.env.DATABASE_URL) { console.log("DATABASE_URL is missing from .env"); process.exit(1); }
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const shops: string[] = (await pool.query(`SELECT id FROM organization ORDER BY id`)).rows.map((r: { id: string }) => r.id);
await pool.end();
const db = neonTenantDb(process.env.DATABASE_URL);
const allJobs: Array<{ kind: string; durationMs?: number }> = [];
const allLists: Array<{ day: string; queuedAt: string }> = [];
for (const id of shops) {
  const ctx = { companyId: id, userId: "system:service-levels" };
  const jobs = (await createNeonUsageLog(db).list(ctx)).filter((r) => Date.parse(r.createdAt) >= since);
  const lists = await db.withTenant(id, async (q) => (await q(`SELECT key, created_at FROM owner_messages WHERE key LIKE '%-dailylist-%'`)).rows
    .map((r: any) => ({ day: String(r.key).slice(-10), queuedAt: new Date(r.created_at).toISOString() }))
    .filter((l: { queuedAt: string }) => Date.parse(l.queuedAt) >= since));
  allJobs.push(...jobs); allLists.push(...lists);
  const r = replyLevel(jobs), l = listLevel(lists);
  console.log(`${id.slice(0, 8)}…  replies ${r.withinTarget}/${r.measured} within 1 min   lists ${l.onTime}/${l.measured} on time`);
}
const r = replyLevel(allJobs), l = listLevel(allLists);
console.log(`\nAll shops, last ${days} days: replies ${r.measured ? Math.round((r.share ?? 0) * 100) + "%" : "no data"} within 1 min; lists ${l.measured ? Math.round((l.share ?? 0) * 100) + "%" : "no data"} on time`);
for (const a of alerts(r, l)) console.log(`ALERT: ${a}`);
await (db as any).end?.();
