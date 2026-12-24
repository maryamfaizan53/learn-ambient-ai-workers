// Step 25 weekly report. `npm run report` builds a MADE-UP baseline: 5 made-up shops and 50 made-up jobs
// over two weeks in a throwaway Postgres (PGlite), then prints the report. The real report reads Neon
// (step 26); nothing here is evidence about real shops.
import { pgliteTenantDb } from "../test/contract/pglite-db.ts";
import { createNeonUsageLog } from "../src/usage/usage.ts";
import { weeklyReport } from "../src/usage/report.ts";

const db = await pgliteTenantDb();
const log = createNeonUsageLog(db);
const shops = ["made-up-1", "made-up-2", "made-up-3", "made-up-4", "made-up-5"].map((companyId, i) => ({ companyId, signedUpAt: new Date(Date.UTC(2026, 11, 14 + i % 2, 6)).toISOString() }));
let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const rows = [];
for (let j = 0; j < 50; j++) {
  const s = shops[Math.floor(rand() * (j < 25 ? 5 : 3))]; // week 2: only three shops still active (made up)
  const day = j < 25 ? Math.floor(rand() * 7) : 7 + Math.floor(rand() * 7);
  const kind = rand() < 0.8 ? "entry" : "question";
  const ctx = { companyId: s.companyId, userId: "made-up-owner" };
  await log.record(ctx, { jobId: `job-${j}`, correlationId: `corr-${j}`, kind, model: "openai/gpt-oss-120b", tokensIn: 508, tokensOut: 106, costUsd: 0.000317 });
  const outcome = kind === "entry" ? (rand() < 0.9 ? "accepted" : "discarded") : null;
  if (outcome) await log.setOutcome(ctx, `job-${j}`, outcome as "accepted" | "discarded");
  rows.push({ companyId: s.companyId, kind, outcome, costUsd: 0.000317, createdAt: new Date(Date.UTC(2026, 11, 14 + day, 10)).toISOString() });
}
const r = weeklyReport(rows, shops);
console.log("MADE-UP BASELINE (not evidence)\n");
for (const w of r.weeks) console.log(`week of ${w.week}: active shops ${w.activeCompanies}, jobs ${w.jobs}`);
console.log(`activation (5 accepted entries in 7 days): ${r.activation.activated}/${r.activation.of}`);
for (const c of r.retention) console.log(`cohort ${c.cohort} (${c.size} shops): ${Object.entries(c.activeShare).map(([w, x]) => `${w} ${(x * 100).toFixed(0)}%`).join(", ")}`);
console.log(`jobs: ${r.jobs}, cost per job: $${r.costPerJobUsd.toFixed(6)} at list price ($0 paid on the free plan)`);
console.log(`accepted without correction: ${r.acceptedWithoutCorrection === null ? "n/a" : (r.acceptedWithoutCorrection * 100).toFixed(0) + "%"}`);
