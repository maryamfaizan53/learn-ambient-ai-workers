// Step 4 evidence run: the reference day's bills events against Neon (branch ambient-step-19), with a live model
// through the port, killed at 08:15 and started again. Founder-run; it calls a model only through the port, and only
// a model with a passing qualification record for watch-bills (step 3).
//
//   npm run bills-day -- --part before   # 08:00 email and the 08:01 duplicate, then the process exits (the kill)
//   npm run bills-day -- --part after    # a new process: reload the record (08:15), then the 08:30 bank row
//   npm run bills-day -- --part report   # what Neon holds now, for run.md
//
// Needs DATABASE_URL (the ambient-step-19 branch, as the app role) and the step 3 gateway variables in .env.
// Synthetic tenants only. Nothing is paid or sent.
import { fileURLToPath } from "node:url";
import { neonTenantDb } from "../src/db/neon.ts";
import { adapterConfigFromEnv, ANY_PROVIDER, createPort } from "../src/models/port.ts";
import { createNeonOutboundLog } from "../src/models/outbound-log.ts";
import { qualifiedBy } from "../src/models/qualify.ts";
import { onBankRow, onMessage, portProposer, resume, type Event } from "../src/duties/bills.ts";
import { DISAGREEMENT_RULE } from "../src/duties/disagreement-rule.ts";
import { createNeonRecords } from "../src/records/index.ts";
import { loadRecords, loadRoutes, loadRule } from "./qualify.ts";
import { sunriseSources } from "./reference-day-level0.ts";

const ORG = "sunrise-bakery";
const TERMS: Event = { key: "<terms-2027-03-03@metroflour.example.com>", source_id: "sb-mail-metro-flour-terms", kind: "message", at: "2027-03-03T08:00:00+05:00", summary: "Metro Flour: invoices must be paid by Thursday 4 March or the next delivery is cash on delivery", from: "asif.raza@metroflour.example.com" };
const OVEN: Event = { key: "sb-bank-row-oven-repair", source_id: "sb-bank-row-oven-repair", kind: "bank_row", at: "2027-03-03T08:30:00+05:00", summary: "Debit of 60,000 for an oven repair" };

async function main() {
  const part = process.argv[process.argv.indexOf("--part") + 1];
  if (!["before", "after", "report"].includes(part)) throw new Error("--part before | after | report");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (the ambient-step-19 branch)");
  const db = neonTenantDb(process.env.DATABASE_URL);
  const records = createNeonRecords(db);
  const stamp = (s: string) => console.log(`[${new Date().toISOString()}] ${s}`);
  try {
    if (part === "report") {
      for (const t of await records.openTasks(ORG)) {
        console.log(JSON.stringify({ task: t.id, revision: t.currentRevision, revisions: await records.revisions(ORG, t.id), drafts: await records.drafts(ORG, t.id) }, null, 2));
      }
      return;
    }
    const port = createPort({ config: adapterConfigFromEnv(process.env), policy: ANY_PROVIDER, log: createNeonOutboundLog(db), routes: loadRoutes(), isQualified: qualifiedBy(loadRecords(), loadRule()) });
    const sources = await sunriseSources();
    const d = { orgId: ORG, records, sources, propose: portProposer(port, ORG), rule: DISAGREEMENT_RULE, privateWords: ["Dr. Haroon", "Haroon"], notify: (n: { taskId: string; revision: number; text: string }) => stamp(`NOTIFY ${n.taskId} r${n.revision}: ${n.text}`) };
    if (part === "before") {
      stamp(`08:00 ${JSON.stringify(await onMessage(d, TERMS, TERMS.at))}`);
      stamp(`08:01 ${JSON.stringify(await onMessage(d, { ...TERMS, at: "2027-03-03T08:01:00+05:00" }, "2027-03-03T08:01:00+05:00"))}`);
      stamp("08:15 the process exits here (the kill). Run --part after in a new process.");
      process.exit(0);
    }
    const open = await resume(d);
    stamp(`08:15 restart: reloaded ${open.map((t) => `${t.id} r${t.currentRevision} (${t.status})`).join(", ") || "nothing"}`);
    stamp(`08:30 ${JSON.stringify(await onBankRow(d, OVEN, OVEN.at))}`);
    await sources.close();
  } finally {
    await db.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
