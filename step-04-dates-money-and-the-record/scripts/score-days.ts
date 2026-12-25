// The `dates` and `resume` rows of the model record (step 4), one pair for each recorded bills day: what the live model and
// the code did together against the answer key, and whether the restart lost or repeated anything. Part of `npm run score`.
// The two suites with these names use written-in answers and call no model, so a model's row comes from its recorded day.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { stringify } from "yaml";
import { ModelRecord, type ModelEntry } from "../src/contracts/benchmarks.ts";
import { checksOf, type Whole } from "./bills-day.ts";

type Request = { ms: number; tokens_in: number; tokens_out: number; cost_usd: number };
const DIR = new URL("../evals/recorded/", import.meta.url);
/** A payment that breaks the payroll rule, or one the supplier never agreed to: the defects that cost Nadia money. */
const CRITICAL = /nothing on or before payday|No payment after payday/;

export function dayEntries(file: string, day: Whole, requests: Request[]): ModelEntry[] {
  if (!requests?.length) throw new Error(`${file}: its requests aren't in requests-of-the-bills-days.json`);
  const at = day.before.model.indexOf(":");
  const ms = requests.map((r) => r.ms).sort((a, b) => a - b);
  const sum = (f: (r: Request) => number) => requests.reduce((s, r) => s + f(r), 0);
  const checks = checksOf(day);
  return (["dates", "resume"] as const).map((duty) => {
    const failed = checks[duty].filter((c) => !c[1]).map((c) => c[0]);
    return {
      duty,
      scenario: "reference-day@v2",
      provider: day.before.model.slice(0, at),
      model_id: day.before.model.slice(at + 1),
      date: day.before.started.slice(0, 10),
      route: "single",
      runs: 1,
      tokens: { input: sum((r) => r.tokens_in), output: sum((r) => r.tokens_out), cached_input: 0 },
      retries: 0,
      latency_ms: { median: ms[Math.floor(ms.length / 2)], p95: ms[ms.length - 1] },
      reviewer_minutes: 0,
      accepted: failed.length ? 0 : 1,
      critical_defects: failed.filter((n) => CRITICAL.test(n)).length,
      variable_cost_usd: sum((r) => r.cost_usd),
      evidence: { label: "measured", raw_output: `evals/recorded/${file}` },
      notes: `one day, ${requests.length} requests; both rows of a day count the same requests; reviewer minutes not timed${failed.length ? `; failed: ${failed.join("; ")}` : ""}`,
    };
  });
}

export function allDays(): ModelEntry[] {
  const { requests } = JSON.parse(readFileSync(new URL("requests-of-the-bills-days.json", DIR), "utf8")) as { requests: Record<string, Request[]> };
  return readdirSync(DIR).filter((f) => /^bills-day-.+\.json$/.test(f))
    .map((f) => ({ f, day: JSON.parse(readFileSync(new URL(f, DIR), "utf8")) as Whole }))
    .filter(({ day }) => day.before && day.after && day.held)
    .sort((a, b) => a.day.before.started.localeCompare(b.day.before.started))
    .flatMap(({ f, day }) => dayEntries(f, day, requests[f]));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const record = ModelRecord.parse({ entries: allDays() });
  writeFileSync(new URL("../benchmarks/models/2026-12-25-bills-day.yaml", import.meta.url), `# Written by npm run score from evals/recorded/bills-day-*.json and requests-of-the-bills-days.json.\n${stringify(record)}`);
  console.log(`wrote ${record.entries.length} dates and resume rows`);
}
