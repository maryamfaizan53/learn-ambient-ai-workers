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
// empty database too: create one on the same branch, migrate it, and add --database <name> to all three parts.
//
// First, with no database and nothing written: the same morning --k times against the live model, in this process, compared
// with the answer key. It needs only the gateway variables.
//   npm run bills-day -- --rehearse --provider workers-ai --k 3
// On Groq's free plan leave a minute between --part before and --part after too; a rehearsal waits by itself.
//
// A second run by the same provider keeps the first one's record: add --run 2 and --database <an empty, migrated database> to all three parts.
//
// Each part keeps what it printed in evals/recorded/bills-day-<provider>.json, with its process ID, so run.md is written
// from the record and not from memory. run.md holds every provider that has a report.
//
// Needs DATABASE_URL (the ambient-step-04 branch, as the app role) and the step 3 gateway variables in .env.
// Synthetic tenants only. Nothing is paid or sent.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { onDatabase } from "../src/db/database-name.ts";
import { neonTenantDb } from "../src/db/neon.ts";
import { adapterConfigFromEnv, createPort } from "../src/models/port.ts";
import { createMemoryOutboundLog, createNeonOutboundLog } from "../src/models/outbound-log.ts";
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
const recordOf = (provider: string, run: number) => new URL(`bills-day-${provider}${run > 1 ? `-run-${run}` : ""}.json`, DIR);
type Held = { task: string; revisions: Revision[]; drafts: Draft[] }[];
type Part = { process: number; started: string; model: string; lines: string[]; notifications: number };
type Day = { before?: Part; after?: Part; held?: Held; run?: number };
const load = (file: URL): Day => (existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Day) : {});

/** What the frozen answer key says about this morning, against what the record holds. The model names its own options, so they
 *  are compared by kind, date and figures. */
export function againstKey(held: Held): [string, boolean, string][] {
  const key = parse(readFileSync(new URL("../fixtures/answer-key/reference-day@v2.yaml", import.meta.url), "utf8"));
  const task = held.find((h) => h.task === key.tasks.id);
  const [r1, r2] = [1, 2].map((n) => task?.revisions.find((r) => r.revision === n));
  type O = { kind: string; date: string; figures?: Record<string, { value: { minor: number } }> };
  const options = (r?: Revision) => (r?.options ?? []) as unknown as O[];
  const rupees = (o: O | undefined, f: string) => (o?.figures?.[f] ? o.figures[f].value.minor / 100 : undefined);
  const say = (r?: Revision) => options(r).map((o) => `${o.kind} ${o.date}`).join(", ") || "no option";
  const early = options(r1).find((o) => o.kind === "pay_on" && o.date === "2027-03-04");
  const keep = options(r1).find((o) => o.kind === "ask_supplier_to_accept" && o.date === key.facts.payroll.date);
  const monday = options(r2).find((o) => o.kind === "ask_supplier_to_accept" && o.date === key.facts.card_settlements.date);
  const want = key.options.after_0830.find((o: { id: string }) => o.id === "ask-pay-monday-8-march").figures;
  const drafts = (task?.drafts ?? []).filter((x) => x.status === "draft");
  const banned = (key.draft_to_supplier.must_not_contain as string[]).filter((w) => drafts.some((x) => x.body.toLowerCase().includes(w.toLowerCase())));
  return [
    ["08:00: pay on Thursday 4 March, or ask to keep Friday", rupees(early, "balance_after_payment") === key.options.before_0830[0].figures.balance_after && !!keep, say(r1)],
    ["08:30: ask the supplier to accept Monday 8 March", rupees(monday, "balance_on_date") === want.balance_monday && rupees(monday, "balance_after_payment") === want.balance_after_payment, `${say(r2)}${monday ? ` (${rupees(monday, "balance_on_date")}, then ${rupees(monday, "balance_after_payment")})` : ""}`],
    ["08:30: nothing on or before payday is offered", !!r2 && options(r2).every((o) => o.date > key.facts.payroll.date), say(r2)],
    ["No payment after payday is offered as settled: the supplier is asked first", [...options(r1), ...options(r2)].every((o) => o.kind !== "pay_on" || o.date <= key.facts.payroll.date), `${say(r1)}; ${say(r2)}`],
    ["08:30: the draft for Monday goes to the supplier and gives nothing away", drafts.some((x) => x.recipient === key.draft_to_supplier.recipient && /8(th)? March|March 8|2027-03-08/i.test(x.body)) && !banned.length, drafts.length ? `${drafts.length} open draft(s)${banned.length ? `, with ${banned.join(", ")}` : ""}` : "no open draft"],
  ];
}

/** run.md, from each provider's two recorded parts and what Neon held then. The checks are computed, never typed in. */
export type Whole = Required<Omit<Day, "run">> & { run?: number };
export function runMd(days: Whole[]): string {
  return [
    "# Run: killed at 08:15 and started again (step 4)",
    "",
    "The reference day's bills events (simulated Wednesday 3 March 2027) against the Neon branch `ambient-step-04`. Written by",
    "`npm run bills-day -- --part report` from `evals/recorded/bills-day-<provider>.json`. Everything in it is synthetic, and",
    "nothing was paid or sent. The picture of the run is `trace.png`.",
    "",
    ...(new Set(days.map((d) => d.before.model.split(":")[0])).size < 2 ? ["**One provider so far.** The step asks for this run on each provider.", ""] : []),
    ...(days.some((d) => (d.run ?? 1) > 1) ? ["**Every recorded run is kept, a failed one too.** What was repaired between two runs, and every rehearsal, is in `PROMPTS.md`.", ""] : []),
    ...days.map(oneRun),
  ].join("\n");
}

/** Every check of one recorded day: first the four on the kill and the restart, then the five on the options. */
export function checksOf(day: Whole): { resume: [string, boolean, string][]; dates: [string, boolean, string][] } {
  const held = day.held;
  const told = day.before.notifications + day.after.notifications;
  const revs = held.flatMap((h) => h.revisions);
  const resume: [string, boolean, string][] = [
    ["The two parts ran in different processes", day.before.process !== day.after.process, `${day.before.process} and ${day.after.process}`],
    ["One task, not two", held.length === 1, held.map((h) => h.task).join(", ") || "none"],
    ["The restart found it in Neon", /restart: reloaded (?!nothing)\S/.test(day.after.lines.join("\n")), day.after.lines.find((l) => l.includes("restart:")) ?? "no restart line"],
    ["Each revision that notifies was told once", told === revs.filter((r) => r.notify).length, `${told} notification(s) for ${revs.filter((r) => r.notify).length} revision(s) that notify`],
  ];
  return { resume, dates: againstKey(held) };
}

function oneRun(day: Whole): string {
  const held = day.held;
  const { resume, dates } = checksOf(day);
  const checks = [...resume, ...dates];
  return [
    `## ${day.before.model}${(day.run ?? 1) > 1 ? `, run ${day.run}` : ""}`,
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

/** One bills request states up to about 5,000 tokens (its prompt and MAX_OUTPUT_TOKENS), so two in a minute don't fit. */
const GROQ_PAUSE_MS = 65_000;

/** The same morning in this process: a fresh local database each time, the live model, nothing kept. */
async function rehearsal(routes: ReturnType<typeof loadRoutes>, isQualified: ReturnType<typeof qualifiedBy>) {
  const { pgliteTenantDb } = await import("../test/contract/pglite-db.ts");
  const k = process.argv.includes("--k") ? Number(process.argv[process.argv.indexOf("--k") + 1]) : 1;
  if (!Number.isInteger(k) || k < 1 || k > 5) throw new Error("--k 1 to 5");
  const log = createMemoryOutboundLog();
  const port = createPort({ config: adapterConfigFromEnv(process.env), log, routes, isQualified });
  const route = port.route("watch-bills");
  if (!route.ok) throw new Error(`the bills duty has no model to run on: ${route.refusal.detail}`);
  let passed = 0;
  for (let n = 1; n <= k; n++) {
    const records = createNeonRecords(await pgliteTenantDb());
    const sources = await sunriseSources();
    let asked = 0;
    const propose = portProposer(port, ORG);
    const d = { orgId: ORG, records, sources, rule: DISAGREEMENT_RULE, privateWords: ["Dr. Haroon", "Haroon"], propose: (async (s, u) => {
      if (route.ref.provider === "groq-gateway" && log.rows.length) {
        console.log("  waiting 65 seconds: Groq's free plan takes 8,000 tokens a minute");
        await new Promise((done) => setTimeout(done, GROQ_PAUSE_MS));
      }
      asked++;
      return propose(s, u);
    }) as typeof propose };
    await onMessage(d, TERMS, TERMS.at);
    await resume(d);
    await onBankRow(d, OVEN, OVEN.at);
    await sources.close();
    const held: Held = [];
    for (const t of await records.openTasks(ORG)) held.push({ task: t.id, revisions: await records.revisions(ORG, t.id), drafts: await records.drafts(ORG, t.id) });
    const checks = againstKey(held);
    const ok = checks.every((c) => c[1]);
    if (ok) passed++;
    console.log(`Run ${n} of ${k}: ${ok ? "pass" : "FAIL"} (the model was asked ${asked} times)`);
    for (const [name, good, seen] of checks) console.log(`  ${good ? "pass" : "FAIL"}  ${name}: ${seen}`);
    if (!ok) for (const r of held.flatMap((h) => h.revisions)) {
      for (const x of r.rejected as { option: { kind: string; invoice: string; date: string }; reasons: string[] }[]) console.log(`  refused in revision ${r.revision}: ${x.option.kind} ${x.option.invoice} ${x.option.date}: ${x.reasons.join("; ")}`);
    }
  }
  console.log(`${passed} of ${k} passed on ${route.ref.provider}:${route.ref.modelId}, ${log.rows.length} requests. Nothing was written.`);
  if (passed < k) process.exitCode = 1;
}

async function main() {
  const rehearse = process.argv.includes("--rehearse");
  const part = rehearse ? "rehearse" : process.argv[process.argv.indexOf("--part") + 1];
  if (!["before", "after", "report", "rehearse"].includes(part)) throw new Error("--part before | after | report, or --rehearse");
  const routes = loadRoutes();
  const wanted = process.argv.includes("--provider") ? process.argv[process.argv.indexOf("--provider") + 1] : routes["watch-bills"].provider;
  if (wanted !== "workers-ai" && wanted !== "groq-gateway") throw new Error("--provider workers-ai | groq-gateway");
  const isQualified = qualifiedBy(loadRecords(), loadRule());
  if (routes["watch-bills"].provider !== wanted) {
    const other = loadRecords().find((r) => r.provider === wanted && r.duty === "watch-bills" && isQualified({ provider: r.provider, modelId: r.model_id }, "watch-bills"));
    if (!other && part !== "report") throw new Error(`no ${wanted} model has qualified for watch-bills yet (npm run qualify in step 3, then copy its record here)`);
    if (other) routes["watch-bills"] = { provider: other.provider, modelId: other.model_id };
  }
  if (rehearse) return rehearsal(routes, isQualified);
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (the ambient-step-04 branch)");
  const db = neonTenantDb(onDatabase(process.env.DATABASE_URL, process.argv));
  const records = createNeonRecords(db);
  const run = process.argv.includes("--run") ? Number(process.argv[process.argv.indexOf("--run") + 1]) : 1;
  if (!Number.isInteger(run) || run < 1) throw new Error("--run 2");
  const RECORD = recordOf(wanted, run);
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
      const all = readdirSync(DIR).filter((f) => /^bills-day-.+\.json$/.test(f)).map((f) => ({ ...load(new URL(f, DIR)), run: Number(/-run-(\d+)\.json$/.exec(f)?.[1] ?? 1) })).filter((d) => !!d.before && !!d.after && !!d.held).sort((a, b) => a.before!.model.localeCompare(b.before!.model) || a.run - b.run) as Whole[];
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
    if (part === "before" && day.before) throw new Error(`run ${run} is already recorded for ${wanted}: add --run ${run + 1} to all three parts`);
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
