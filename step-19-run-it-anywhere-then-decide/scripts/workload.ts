// Step 18: npm run workload. Counts what my worker does on the made-up days of step 17 (the real triggers, gate, meter and
// port, a scripted model, no key), then prices a month from benchmarks/workload.yaml and writes:
//   benchmarks/workload.md, benchmarks/workload-counts.json and the measured model record of the bills duty.
// `--price` skips the counting and only prices again.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { parse, stringify } from "yaml";
import { CHECKED } from "../src/allowance/gate.ts";
import { MONITORING } from "../src/allowance/plan.ts";
import { monthlyPrice } from "../src/billing/billing.ts";
import { ModelRecord } from "../src/contracts/benchmarks.ts";
import { breakEvenVolume, contribution, month, perAccepted, shopsToCover, type Day, type Inputs } from "../reports/workload.ts";
import { DAY, runDay } from "../test/replay/run.ts";
import { portDay } from "../test/identity/harness.ts";
import { SB, switchWorld, WAI } from "../test/switch-world.ts";
import { fakeSources } from "../test/duties/harness.ts";
import { itemsFromPack, loadProtocol } from "./matched.ts";

const ROOT = new URL("..", import.meta.url), file = (p: string) => new URL(p, ROOT);
const read = (p: string) => readFileSync(file(p), "utf8");
type Counts = { counted: string; days: Record<string, Day>; sortTokensIn: number };

async function count(): Promise<Counts> {
  const p = loadProtocol(), days: Record<string, Day> = {}, sizes: number[] = [];
  for (const s of p.scenarios.filter((x) => x.scenario !== "hostile@v1")) {
    const items = itemsFromPack(s), clock = { t: Date.parse(`${s.date}T00:00:00+05:00`) };
    const w = await switchWorld({ from: [WAI], checked: CHECKED, clock });
    const sources = () => fakeSources(SB, () => items.map((i) => ({ ...i, tenant: SB })) as never);
    const r = await runDay(w.db, portDay(w.port), { clock, sources, restart: false, from: `${s.date}T00:00:00+05:00`, to: `${s.date}T23:45:00+05:00`, items: items.map((i) => ({ ...i, tenant: DAY.tenant })) as never });
    const log = await w.log.list(SB), of = (d: string) => log.filter((x) => x.duty === d).length;
    const uses = (await w.q(`SELECT kind, count(*)::int AS n FROM allowance_uses GROUP BY kind`)).rows as { kind: string; n: number }[];
    const n = (k: string) => uses.find((u) => u.kind === k)?.n ?? 0;
    days[s.scenario] = { events: items.length, sort: of("classify-events"), draft: of("watch-bills"), brief: of("morning-brief"), email: n("email"), monitoring: n("monitoring"), tasks: (await w.q(`SELECT count(*)::int AS n FROM tasks`)).rows[0].n, alerts: r.log.notifications.length };
    w.sent.filter((x) => x.includes("You sort")).forEach((x) => sizes.push(x.length));
    console.log(s.scenario, days[s.scenario]);
  }
  return { counted: new Date().toISOString().slice(0, 10), days, sortTokensIn: Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length / 4) };
}

/** The bills duty's measured record: 60 graded runs of the qualified model. */
function measured() {
  const dir = "evals/qualification/records/", name = readdirSync(file(dir)).find((f) => f.includes("gpt-oss-120b__watch-bills") && f.startsWith("workers-ai"))!;
  const q = parse(read(dir + name)), runs = q.cases.flatMap((c: any) => c.runs) as { pass: boolean; tokens_in: number; tokens_out: number; cost_usd: number }[];
  const sum = (k: "tokens_in" | "tokens_out" | "cost_usd") => runs.reduce((s, r) => s + r[k], 0);
  return { name, q, runs, tokensIn: sum("tokens_in"), tokensOut: sum("tokens_out"), usd: sum("cost_usd"), raw: q.evidence.raw_output as string };
}

const y = (v: { value: unknown; label: string }) => `${v.value} (${v.label})`;
function report(c: Counts): string {
  const w = parse(read("benchmarks/workload.yaml")), m = measured();
  const quiet = Object.entries(c.days).filter(([k]) => k.startsWith("quiet")).map(([, d]) => d);
  const mean = Object.fromEntries(Object.keys(quiet[0]).map((k) => [k, quiet.reduce((s, d) => s + d[k as keyof Day], 0) / quiet.length])) as Day;
  const draft = { in: m.tokensIn / m.runs.length, out: m.tokensOut / m.runs.length };
  const i: Inputs = {
    busy: Object.entries(c.days).find(([k]) => k.startsWith("reference-day"))![1], quiet: mean, busyDays: w.month.busy_days.value, quietDays: w.month.quiet_days.value,
    tokens: { draft, sort: { in: c.sortTokensIn, out: draft.out }, brief: { in: w.model.brief.in, out: w.model.brief.out } }, usdIn: w.model.usd_per_mtok_in.value, usdOut: w.model.usd_per_mtok_out.value, retries: w.model.retries.value,
    runtimeUsd: w.runtime.usd_per_shop_month_1x.value, founderMinutes: w.people.founder_minutes_per_shop_month.value, founderRatePkr: w.people.founder_rate_pkr_hour.value,
    ownerMinutes: w.people.owner_minutes_per_decision.value, ownerRatePkr: w.people.owner_rate_pkr_hour.value, usdToPkr: w.money.usd_to_pkr.value,
  };
  const vols = w.month.volumes as number[], cap = MONITORING.monthly, free = vols.map((v) => month(i, v)), held = vols.map((v) => month(i, v, cap)), n1 = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));
  const head = (first: string) => [`| ${first} | ${vols.map((v) => `${v}x`).join(" | ")} |`, `| --- | ${vols.map(() => "---").join(" | ")} |`];
  const line = (name: string, f: (m: (typeof free)[0]) => string | number, ms = free) => `| ${name} | ${ms.map(f).join(" | ")} |`;
  const prices = w.money.prices_pkr as string[], quietUsd = month({ ...i, busyDays: 0, quietDays: 1, founderMinutes: 0, runtimeUsd: 0 }, 1);
  const wide = (v: number | null) => (v === null ? "never" : v > 9999 ? "over 9,999x" : `${v.toFixed(0)}x`);
  const doubled = { ...i, usdIn: i.usdIn * 2, usdOut: i.usdOut * 2 };
  return `# One shop's month of watching

Written by \`npm run workload\` (counted ${c.counted}) from [workload.yaml](workload.yaml) and [workload-counts.json](workload-counts.json). Don't edit by hand.

**Read this first.** Nothing here is a real shop. My worker's requests are *counted*, on made-up days, with a scripted model. How many such days a month has is an *estimate*. The bills duty's cost for one request is *measured* on 60 graded runs. No live month has been run, so every total below is an **estimate**.

## What one day asks

| Day | Events | Mail and rows sorted by a model | Drafting requests | Briefs | Email checks | Monitoring checks | Alerts |
| --- | --- | --- | --- | --- | --- | --- | --- |
${Object.entries(c.days).map(([k, d]) => `| ${k} | ${d.events} | ${d.sort} | ${d.draft} | ${d.brief} | ${d.email} | ${d.monitoring} | ${d.alerts} |`).join("\n")}

Mail from newsletters, receipts and no-reply addresses is sorted by code. It costs no request and no check.

## The month at three volumes

1x is ${y(w.month.busy_days)} busy days, ${y(w.month.quiet_days)} quiet days and ${y(w.month.closed_days)} closed days. 3x and 10x are the same month with 3 and 10 times the mail and bank rows; the brief stays once a day.

${head("No limit").join("\n")}
${line("Events", (m) => n1(m.events))}
${line("Model requests", (m) => m.requests)}
${line("Email checks", (m) => n1(m.email))}
${line("Monitoring checks", (m) => n1(m.monitoring))}
${line("Tasks for the owner", (m) => n1(m.tasks))}
${line("Alerts", (m) => n1(m.alerts))}
${line("Model, Rs", (m) => m.modelPkr)}
${line("Runtime, Rs", (m) => m.runtimePkr)}
${line("My time, Rs", (m) => m.founderPkr)}
${line("**Cost to me, Rs**", (m) => `**${m.costPkr}**`)}

With the allowance of ${cap.monitoring} monitoring and ${cap.email} email checks:

${head("With the limit").join("\n")}
${line("Email checks used", (m) => n1(m.email), held)}
${line("Monitoring checks used", (m) => n1(m.monitoring), held)}
${line("Cost to me, Rs", (m) => m.costPkr, held)}

A quiet day costs about $${(quietUsd.billsUsd + quietUsd.briefUsd).toFixed(4)} of model: it still reads what arrives to decide that nothing matters.

## Cost of one accepted result

| Duty | Route | 1x | 3x | 10x | The owner's own minutes |
| --- | --- | --- | --- | --- | --- |
| Watch bills: one task with its options | ${w.model.route.value}, for sorting and drafting | ${free.map((m) => { const a = perAccepted(i, m).bills; return a ? `$${a.modelUsd.toFixed(5)}, Rs ${a.modelPkr}` : "none"; }).join(" | ")} | Rs ${perAccepted(i, free[0]).bills?.ownerPkr ?? "0.00"} a decision |
| Morning brief: one brief | the same model | ${free.map((m) => { const a = perAccepted(i, m).brief!; return `$${a.modelUsd.toFixed(5)}, Rs ${a.modelPkr}`; }).join(" | ")} | not timed |

A task carries the cost of everything that was read and came to nothing. Every result is taken as accepted, with ${Math.round((i.retries - 1) * 100)}% added for requests asked again. One request alone is measured: $${(m.usd / m.runs.length).toFixed(6)} for a graded draft (${m.runs.filter((r) => r.pass).length} of ${m.runs.length} accepted).

## What five prices leave (contribution for one shop, Rs)

| Price a month, Rs | ${vols.map((v) => `${v}x`).join(" | ")} | Volume that uses up the price | Shops to cover $${w.money.fixed_usd_month.value} of hosting |
| --- | ${vols.map(() => "---").join(" | ")} | --- | --- |
${prices.map((p) => `| ${p}${p === MONITORING.pricePkr ? " (my call)" : ""} | ${free.map((m) => contribution(p, m)).join(" | ")} | ${wide(breakEvenVolume(i, p))} | ${shopsToCover(i, p, w.money.fixed_usd_month.value) ?? "never"} |`).join("\n")}

With model prices doubled, Rs ${MONITORING.pricePkr} leaves ${vols.map((v) => `Rs ${contribution(MONITORING.pricePkr, month(doubled, v))} at ${v}x`).join(", ")}.

The add-on is Rs ${MONITORING.pricePkr} beside the plan; together Rs ${monthlyPrice(true)} a month.

## Where each number came from

${[...Object.entries(w.month), ...Object.entries(w.model), ...Object.entries(w.runtime), ...Object.entries(w.people), ...Object.entries(w.money)].filter(([, v]: any) => v?.label).map(([k, v]: any) => k === "draft" ? `- \`draft\`: ${draft.in.toFixed(0)} tokens in, ${draft.out.toFixed(0)} out. **measured**: evals/qualification/records/${m.name}` : k === "sort" ? `- \`sort\`: ${c.sortTokensIn} tokens in, ${draft.out.toFixed(0)} out. **estimate**: ${v.from}` : `- \`${k}\`: ${v.value ?? `${v.in} tokens in, ${v.out} out`}. **${v.label}**: ${v.from}`).join("\n")}

## What isn't in it

- The fee JazzCash or Easypaisa takes on a payment, tax, and the cost of finding a shop.
- The browser and the computer (steps 13 and 14). They are off in this month: each needs its own live run before it has a cost.
- The database. It is on a free plan today; a paid plan is a fixed cost to add to \`fixed_usd_month\`.
- Extra manual investigation, which my call charges for separately.
`;
}

async function main() {
  const at = "benchmarks/workload-counts.json";
  if (!process.argv.includes("--price") || !existsSync(file(at))) writeFileSync(file(at), `${JSON.stringify(await count(), null, 1)}\n`);
  const c = JSON.parse(read(at)) as Counts, m = measured();
  writeFileSync(file("benchmarks/workload.md"), report(c));
  const rec = ModelRecord.parse({ entries: [{
    duty: "watch-bills", scenario: "qualification@v1", provider: m.q.provider, model_id: m.q.model_id, date: String(m.q.date), route: "drafting", runs: m.runs.length,
    tokens: { input: m.tokensIn, output: m.tokensOut, cached_input: 0 }, retries: 0, latency_ms: { median: 0, p95: 0 }, reviewer_minutes: 0, accepted: m.runs.filter((r) => r.pass).length, critical_defects: 0, variable_cost_usd: m.usd,
    evidence: { label: "measured", raw_output: m.raw }, notes: "one drafting request, graded by code; latency and review not measured here; a month at 1x, 3x and 10x is an estimate in benchmarks/workload.md",
  }] });
  writeFileSync(file(`benchmarks/models/${m.q.date}-watch-bills.yaml`), `# Written by npm run workload from evals/qualification/records/${m.name}.\n${stringify(rec)}`);
  console.log("wrote benchmarks/workload.md");
}
if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/workload.ts")) main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
export { report, type Counts };
