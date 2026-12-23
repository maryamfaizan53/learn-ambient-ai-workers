// Step 4 evidence run: the reference day's bills events against Neon (branch ambient-step-04), with a live model
// through the port, killed at 08:15 and started again. Founder-run; it calls a model only through the port, and only
// a model with a passing qualification record for watch-bills (step 3).
//
//   npm run bills-day -- --part before   # 08:00 email and the 08:01 duplicate, then the process exits (the kill)
//   npm run bills-day -- --part after    # a new process: reload the record (08:15), then the 08:30 bank row
//   npm run bills-day -- --part report   # what Neon holds now; writes run.md from it and from both parts
//
// The step asks for the run on each provider: add `--provider workers-ai` or `--provider groq-gateway` to every part. The
// provider needs a model that qualified for watch-bills; the routes file is not changed. The second provider starts on an
// empty branch: after the first provider's report, reset the branch from its parent in the Neon console and migrate again.
//
// Each part keeps what it printed in evals/recorded/bills-day-<provider>.json, with its process ID, so run.md is written
// from the record and not from memory. run.md holds every provider that has a report.
//
// Needs DATABASE_URL (the ambient-step-04 branch, as the app role) and the step 3 gateway variables in .env.
// Synthetic tenants only. Nothing is paid or sent.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { neonTenantDb } from "../src/db/neon.ts";
import { adapterConfigFromEnv, createPort } from "../src/models/port.ts";
import { createNeonOutboundLog } from "../src/models/outbound-log.ts";
import { qualifiedBy } from "../src/models/qualify.ts";
import { onBankRow, onMessage, portProposer, resume, type Event } from "../src/duties/bills.ts";
import { DISAGREEMENT_RULE } from "../src/duties/disagreement-rule.ts";
import { createNeonRecords, type Draft, type Revision } from "../src/records/index.ts";
import { loadRecords, loadRoutes, loadRule } from "./qualify.ts";
import { sunriseSources } from "./reference-day-level0.ts";

const ORG = "sunrise-bakery";
const TERMS: Event = { key: "<terms-2027-03-03@metroflour.example.com>", source_id: "sb-mail-metro-flour-terms", kind: "message", at: "2027-03-03T08:00:00+05:00", summary: "Metro Flour: invoices must be paid by Thursday 4 March or the next delivery is cash on delivery", from: "asif.raza@metroflour.example.com" };
const OVEN: Event = { key: "sb-bank-row-oven-repair", source_id: "sb-bank-row-oven-repair", kind: "bank_row", at: "2027-03-03T08:30:00+05:00", summary: "Debit of 60,000 for an oven repair" };

const DIR = new URL("../evals/recorded/", import.meta.url);
const recordOf = (provider: string) => new URL(`bills-day-${provider}.json`, DIR);
type Held = { task: string; revisions: Revision[]; drafts: Draft[] }[];
type Part = { process: number; started: string; model: string; lines: string[]; notifications: number };
type Day = { before?: Part; after?: Part; held?: Held };
const load = (file: URL): Day => (existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Day) : {});

/** run.md, from each provider's two recorded parts and what Neon held then. The checks are computed, never typed in. */
export function runMd(days: Required<Day>[]): string {
  return [
    "# Run: killed at 08:15 and started again (step 4)",
    "",
    "The reference day's bills events (simulated Wednesday 3 March 2027) against the Neon branch `ambient-step-04`. Written by",
    "`npm run bills-day -- --part report` from `evals/recorded/bills-day-<provider>.json`. Everything in it is synthetic, and",
    "nothing was paid or sent. The picture of the run is `trace.png`.",
    "",
    ...(days.length < 2 ? ["**One provider so far.** The step asks for this run on each provider.", ""] : []),
    ...days.map(oneRun),
  ].join("\n");
}

function oneRun(day: Required<Day>): string {
  const held = day.held;
  const told = day.before.notifications + day.after.notifications;
  const revs = held.flatMap((h) => h.revisions);
  const checks: [string, boolean, string][] = [
    ["The two parts ran in different processes", day.before.process !== day.after.process, `${day.before.process} and ${day.after.process}`],
    ["One task, not two", held.length === 1, held.map((h) => h.task).join(", ") || "none"],
    ["The restart found it in Neon", /restart: reloaded (?!nothing)\S/.test(day.after.lines.join("\n")), day.after.lines.find((l) => l.includes("restart:")) ?? "no restart line"],
    ["Each revision that notifies was told once", told === revs.filter((r) => r.notify).length, `${told} notification(s) for ${revs.filter((r) => r.notify).length} revision(s) that notify`],
  ];
  return [
    `## ${day.before.model}`,
    "",
    "| | |",
    "| --- | --- |",
    `| Tenant | \`${ORG}\` |`,
    `| Model | \`${day.before.model}\`${day.after.model === day.before.model ? "" : `, then \`${day.after.model}\``} |`,
    `| Before the kill | process ${day.before.process}, started ${day.before.started} |`,
    `| After the restart | process ${day.after.process}, started ${day.after.started} |`,
    "",
    "### Checks",
    "",
    "| Check | Result | Seen |",
    "| --- | --- | --- |",
    ...checks.map(([name, ok, seen]) => `| ${name} | ${ok ? "pass" : "**FAIL**"} | ${seen.replaceAll("|", "\\|")} |`),
    "",
    "### Before the kill",
    "",
    "```text",
    ...day.before.lines,
    "```",
    "",
    "### After the restart",
    "",
    "```text",
    ...day.after.lines,
    "```",
    "",
    "### What Neon holds",
    "",
    "```json",
    JSON.stringify(held, null, 2),
    "```",
    "",
  ].join("\n");
}

async function main() {
  const part = process.argv[process.argv.indexOf("--part") + 1];
  if (!["before", "after", "report"].includes(part)) throw new Error("--part before | after | report");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (the ambient-step-04 branch)");
  const db = neonTenantDb(process.env.DATABASE_URL);
  const records = createNeonRecords(db);
  const routes = loadRoutes();
  const wanted = process.argv.includes("--provider") ? process.argv[process.argv.indexOf("--provider") + 1] : routes["watch-bills"].provider;
  if (wanted !== "workers-ai" && wanted !== "groq-gateway") throw new Error("--provider workers-ai | groq-gateway");
  const isQualified = qualifiedBy(loadRecords(), loadRule());
  if (routes["watch-bills"].provider !== wanted) {
    const other = loadRecords().find((r) => r.provider === wanted && r.duty === "watch-bills" && isQualified({ provider: r.provider, modelId: r.model_id }, "watch-bills"));
    if (!other && part !== "report") throw new Error(`no ${wanted} model has qualified for watch-bills yet (npm run qualify in step 3, then copy its record here)`);
    if (other) routes["watch-bills"] = { provider: other.provider, modelId: other.model_id };
  }
  const RECORD = recordOf(wanted);
  const day = load(RECORD);
  const mine: Part = { process: process.pid, started: new Date().toISOString(), model: "", lines: [], notifications: 0 };
  const stamp = (s: string) => {
    const line = `[${new Date().toISOString()}] ${s}`;
    console.log(line);
    mine.lines.push(line);
  };
  try {
    if (part === "report") {
      const held = [];
      for (const t of await records.openTasks(ORG)) held.push({ task: t.id, revisions: await records.revisions(ORG, t.id), drafts: await records.drafts(ORG, t.id) });
      console.log(JSON.stringify(held, null, 2));
      if (!day.before || !day.after) throw new Error("run --part before and --part after first: run.md needs both");
      if (!held.length && !day.held) throw new Error("this branch holds no task: write the report before you reset the branch");
      if (held.length && !day.held) writeFileSync(RECORD, JSON.stringify({ ...day, held }, null, 2) + "\n"); // kept once: a later reset or run never rewrites it
      const all = readdirSync(DIR).filter((f) => /^bills-day-.+\.json$/.test(f)).sort().map((f) => load(new URL(f, DIR))).filter((d): d is Required<Day> => !!d.before && !!d.after && !!d.held);
      writeFileSync(new URL("../run.md", import.meta.url), runMd(all));
      console.log("run.md is written.");
      return;
    }
    const port = createPort({ config: adapterConfigFromEnv(process.env), log: createNeonOutboundLog(db), routes, isQualified });
    // Said before anything is written: without a qualified model the day would only record that no option was offered.
    const route = port.route("watch-bills");
    if (!route.ok) throw new Error(`the bills duty has no model to run on: ${route.refusal.detail}`);
    mine.model = `${route.ref.provider}:${route.ref.modelId}`;
    const open0 = await records.openTasks(ORG);
    if (part === "before" && open0.length) throw new Error(`this branch already holds ${open0.map((t) => t.id).join(", ")}: the run is made once, on a branch with no open task`);
    if (part === "after" && !day.before) throw new Error("run --part before first");
    if (part === "after" && day.after) throw new Error("--part after has already run; use --part report");
    const sources = await sunriseSources();
    const d = { orgId: ORG, records, sources, propose: portProposer(port, ORG), rule: DISAGREEMENT_RULE, privateWords: ["Dr. Haroon", "Haroon"], notify: (n: { taskId: string; revision: number; text: string }) => { mine.notifications++; stamp(`NOTIFY ${n.taskId} r${n.revision}: ${n.text}`); } };
    if (part === "before") {
      stamp(`08:00 ${JSON.stringify(await onMessage(d, TERMS, TERMS.at))}`);
      stamp(`08:01 ${JSON.stringify(await onMessage(d, { ...TERMS, at: "2027-03-03T08:01:00+05:00" }, "2027-03-03T08:01:00+05:00"))}`);
      stamp("08:15 the process exits here (the kill). Run --part after in a new process.");
      writeFileSync(RECORD, JSON.stringify({ before: mine }, null, 2) + "\n");
      process.exit(0);
    }
    const open = await resume(d);
    stamp(`08:15 restart: reloaded ${open.map((t) => `${t.id} r${t.currentRevision} (${t.status})`).join(", ") || "nothing"}`);
    stamp(`08:30 ${JSON.stringify(await onBankRow(d, OVEN, OVEN.at))}`);
    writeFileSync(RECORD, JSON.stringify({ ...day, after: mine }, null, 2) + "\n");
    await sources.close();
  } finally {
    await db.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
