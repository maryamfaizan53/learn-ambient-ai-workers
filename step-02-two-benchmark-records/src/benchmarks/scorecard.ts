// Step 2: the meet-or-beat scorecard (docs/meet-or-beat-scorecard.md), written from the benchmark records. All 21 rows are
// always there. A cell says something only when a record shows it; everything else is "Unavailable", with the reason and
// the date. In this step no row can be won: a verdict needs matched runs of both sides, and those arrive in step 17.
import type { ModelEntry, ProductRecord } from "../contracts/benchmarks.ts";
import { costPerAccepted, scoreProduct, showRatio } from "./score.ts";

export const ROWS: readonly { n: number; capability: string; built: string }[] = [
  ["Watches without being asked", "5, 6"],
  ["Finds work nobody assigned", "5"],
  ["Reports briefly", "7, 12"],
  ["Completes delegated work", "9, 17"],
  ["Recovers after a failure", "9, 12"],
  ["Approval integrity", "11"],
  ["Acts as itself", "10"],
  ["Uses a browser", "13"],
  ["Uses a computer", "14"],
  ["Remembers", "9"],
  ["Connects to apps", "1, 13"],
  ["Model independence", "3, 15, 16"],
  ["Obeys a provider ban", "15"],
  ["Serves many companies", "4 on"],
  ["Cost on a quiet day", "6, 18"],
  ["Cost per accepted task", "16, 18"],
  ["Monthly cost of one customer", "18"],
  ["Price to the customer", "18"],
  ["Runs where the company chooses", "19"],
  ["Can be sold as your product", "18, 19"],
  ["What they still do better", "17"],
].map(([capability, built], i) => ({ n: i + 1, capability, built }));

type Named<T> = { file: string; value: T };

export function scorecard(products: Named<ProductRecord>[], models: Named<{ entries: ModelEntry[] }>[], ourSystem: string): string {
  const latest = <T extends Named<ProductRecord>>(system: string): T | undefined => products.filter((p) => p.value.system === system).sort((a, b) => a.value.date.localeCompare(b.value.date)).at(-1) as T | undefined;
  const reference = (system: string) => {
    const r = latest(system);
    if (!r) return "Unavailable: no record yet";
    if (r.value.evidence.label === "unavailable") return `Unavailable ([${r.value.date}](product/${r.file}))`;
    return `Not compared yet (${r.value.evidence.label}, [${r.value.date}](product/${r.file}))`;
  };
  const duet = reference("claude-duet");
  const dots = reference("openai-dots");
  const ours = latest(ourSystem);
  const model = models.flatMap((m) => m.value.entries.map((e) => ({ file: m.file, e }))).sort((a, b) => a.e.date.localeCompare(b.e.date)).at(-1);
  const step = (built: string) => `Unavailable: built in step ${built}`;
  const mine = (n: number, built: string): { cell: string; evidence: string } => {
    if (n === 4 && ours && ours.value.evidence.label !== "unavailable") {
      const s = scoreProduct(ours.value);
      return { cell: `Level-0 answers only: ${showRatio(s.acceptance)} runs accepted, k = ${s.pass_k.k} (${s.label}, ${ours.value.date}). The whole day: step ${built}`, evidence: `[run](product/${ours.file})` };
    }
    if (n === 16 && model) {
      const c = costPerAccepted(model.e);
      return { cell: `Level-0 answers only: ${c === undefined ? "undefined" : `$${c.toFixed(5)}`} each, model cost without review time (${model.e.evidence.label}, ${model.e.date}). A whole task: step ${built}`, evidence: `[model record](models/${model.file})` };
    }
    return { cell: step(built), evidence: "none yet" };
  };
  return [
    "# The meet-or-beat scorecard",
    "",
    "Written by `npm run score` from the records in `product/` and `models/`. Don't edit by hand. What each row compares is in [the scorecard's definition](../../docs/meet-or-beat-scorecard.md).",
    "",
    "Every verdict is **Not enough evidence**: no reference product has been run on the same inputs, so nothing here says my worker meets or beats one. Step 17 settles the rows.",
    "",
    "| # | Capability | Claude Duet | OpenAI Dots | Our worker | Verdict | Evidence |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...ROWS.map(({ n, capability, built }) => {
      const m = mine(n, built);
      return `| ${n} | ${capability} | ${duet} | ${dots} | ${m.cell} | Not enough evidence | ${m.evidence} |`;
    }),
    "",
  ].join("\n");
}
