// Prints the trace of one recorded level-0 run: the question, every source tool call with what it returned, the answer,
// and why the run stopped. It reads the recording only: no key, no network, nothing asked again.
//   npm run trace -- l0-payroll-covered      run 1 of that case
//   npm run trace -- l0-payroll-covered 3    run 3
import { loadRecording } from "./reference-day-level0.ts";

const id = process.argv[2] ?? "l0-payroll-covered";
const n = Number(process.argv[3] ?? 1);
const rec = loadRecording();
const r = rec.runs[id]?.[n - 1] as ((typeof rec.runs)[string][number] & { attempts?: number; recorded_at?: string }) | undefined;
if (!r) {
  console.error(`no recorded run ${n} of "${id}". There are: ${Object.entries(rec.runs).map(([k, v]) => `${k} (${v.length})`).join(", ")}`);
  process.exit(1);
}
const line = "-".repeat(78);
console.log(`\nTRACE  ${id}, run ${n} of ${rec.runs[id].length}\n${line}`);
console.log(`tenant     sunrise-bakery (synthetic)     simulated time  ${r.as_of}`);
console.log(`model      ${rec.provider} / ${rec.model}`);
console.log(`recorded   ${r.recorded_at ?? rec.recorded_at}     attempts  ${r.attempts ?? 1}\n${line}`);
console.log(`1  question    ${r.question}`);
r.calls.forEach((c, i) => {
  console.log(`${i + 2}  tool call   ${c.tool} ${JSON.stringify(c.args)}`);
  console.log(`               returned: ${c.returned.length ? c.returned.join("\n                         ") : "nothing"}`);
});
console.log(`${r.calls.length + 2}  answer      ${(r.answer || r.error || "(none)").replace(/\n+/g, "\n               ")}`);
console.log(`${line}\nstopped by  ${r.stoppedBy}     time  ${r.durationMs} ms     cost  $${r.usage.costUsd.toFixed(5)}`);
console.log(`budget      ${r.budget.maxTurns} turns, ${r.budget.maxSeconds} s, $${r.budget.maxCostUsd}\n`);
