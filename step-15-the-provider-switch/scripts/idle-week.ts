// Step 6: what the worker does, and so what it costs, for one tenant in one simulated week when nothing happens but
// the schedule. Counts every Cron wake, every database transaction, every model call and how long a duty run's
// Durable Object would be awake while it waits 24 hours for an approval. Local: PGlite and a fake clock; no key, no
// network. Multiply the counts by the prices on Cloudflare's and Neon's pricing pages (checked on the day you write
// the note in NOTES.md; prices change, so the script prints counts, not money).
//
//   npm run idle-week
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { noModels } from "../src/models/no-models.ts";
import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";
import { confirm, requestChange } from "../src/duties/duties.ts";
import { NADIA, NADIA_DUTIES } from "../src/duties/nadia.ts";
import { createNeonDutyStore } from "../src/duties/store.ts";
import { createNeonRecords } from "../src/records/index.ts";
import { openDutyRuns } from "../src/triggers/approval-wait.ts";
import { runBrief } from "../src/triggers/brief.ts";
import { TenantClock } from "../src/triggers/schedule.ts";
import { createNeonScheduleStore } from "../src/triggers/schedule-store.ts";
import { onTick } from "../src/triggers/tick.ts";
import type { TenantDb } from "../src/db/types.ts";
import { pgliteTenantDb } from "../test/contract/pglite-db.ts";

const ORG = "sunrise-bakery";
const START = Date.parse("2027-03-08T00:00:00+05:00"); // a Monday
const WEEK = 7 * 86_400_000;
const QUARTER = 15 * 60_000;

async function main() {
  const raw = await pgliteTenantDb();
  let transactions = 0;
  const db: TenantDb = { withTenant: (o, w) => (transactions++, raw.withTenant(o, w)) };
  const duties = createNeonDutyStore(raw);
  for (const d of NADIA_DUTIES) {
    const r = await requestChange(duties, NADIA, d.change, d.words);
    if (r.ok && d.activateNow) await confirm(duties, NADIA, r.dutyId, r.version, "haan");
  }
  const records = createNeonRecords(db);
  const runs = createNeonScheduleStore(db);
  const clock = TenantClock.parse({ tenant: ORG, timeZone: "Asia/Karachi" });
  let wakes = 0, modelCalls = 0, briefs = 0;
  for (let t = START; t < START + WEEK; t += QUARTER) {
    wakes++;
    await onTick({ tenants: [clock], duties, runs, now: t, run: async (r) => {
      if (r.duty !== "morning-brief") return;
      briefs++;
      await runBrief({ records, ask: async () => (modelCalls++, { text: "A quiet day: nothing due." }) }, r);
    } });
  }

  // One duty run waits 24 simulated hours for an approval: is the object awake?
  let now = START;
  const runsPi = await openDutyRuns({ storage: await openNodeSqliteStorage(join(mkdtempSync(join(tmpdir(), "idle-")), "s.sqlite")), models: noModels(), onWake: () => {}, now: () => now, setTimer: () => () => {} });
  const input = { orgId: ORG, taskId: "metro-flour-terms", revision: 2, until: now + 72 * 3600_000 };
  const id = await runsPi.wait(input);
  await new Promise((r) => setTimeout(r, 20));
  let awakeQuarters = 0;
  for (let i = 0; i < 96; i++) { now += QUARTER; if (runsPi.harness.wake().active) awakeQuarters++; }
  const resumed = (await runsPi.answer(id, input, { answer: "approve", by: "u-nadia" })) === "delivered" && "answer" in (await runsPi.result(id));
  await runsPi.close();

  console.log(JSON.stringify({
    tenant: ORG,
    week: "2027-03-08 to 2027-03-14 (Pakistan time)",
    cron_wakes: wakes,
    database_transactions: transactions,
    database_transactions_per_wake: +(transactions / wakes).toFixed(2),
    scheduled_runs: briefs,
    model_calls: modelCalls,
    approval_wait: { simulated_hours: 24, quarters_awake: awakeQuarters, resumed_by_approval: resumed },
    to_price: "cron_wakes x (one Worker invocation) + database_transactions x (Neon compute while awake) + model_calls x (the brief's tokens); a sleeping Durable Object is not billed for duration",
  }, null, 2));
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
