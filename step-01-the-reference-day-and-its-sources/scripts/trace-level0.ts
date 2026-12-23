// Prints the trace of one recorded level-0 answer: the question, every source tool call with what it returned, the
// answer, and why the run stopped. It reads the recording only: no key, no network, nothing asked again.
//   npm run trace -- l0-payroll-covered
import { readFileSync } from "node:fs";
import type { RunRecord } from "../src/duties/level0.ts";

const id = process.argv[2] ?? "l0-payroll-covered";
const rec = JSON.parse(readFileSync(new URL("../evals/recorded/reference-day-level0.json", import.meta.url), "utf8")) as {
  provider: string;
  model: string;
  runs: Record<string, RunRecord & { attempts?: number; recorded_at?: string }>;
};
const r = rec.runs[id];
if (!r) {
  console.error(`no recorded run "${id}". There are: ${Object.keys(rec.runs).join(", ")}`);
  process.exit(1);
}
const line = "-".repeat(78);
console.log(`\nTRACE  ${id}\n${line}`);
console.log(`tenant     sunrise-bakery (synthetic)     simulated time  ${r.as_of}`);
console.log(`model      ${rec.provider} / ${rec.model}`);
console.log(`recorded   ${r.recorded_at}     attempts  ${r.attempts ?? 1}\n${line}`);
console.log(`1  question    ${r.question}`);
r.calls.forEach((c, i) => {
  console.log(`${i + 2}  tool call   ${c.tool} ${JSON.stringify(c.args)}`);
  console.log(`               returned: ${c.returned.length ? c.returned.join("\n                         ") : "nothing"}`);
});
console.log(`${r.calls.length + 2}  answer      ${(r.answer || r.error || "(none)").replace(/\n+/g, "\n               ")}`);
console.log(`${line}\nstopped by  ${r.stoppedBy}     time  ${r.durationMs} ms     cost  $${r.usage.costUsd.toFixed(5)}`);
console.log(`budget      ${r.budget.maxTurns} turns, ${r.budget.maxSeconds} s, $${r.budget.maxCostUsd}\n`);
