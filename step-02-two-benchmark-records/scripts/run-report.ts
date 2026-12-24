// npm run run:report    writes run.md from the recording: every level-0 case, every run, scored by code.
// Every figure comes from evals/recorded/reference-day-level0.json; nothing is asked again and nothing is typed in.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FLOORS, loadRecording, SUITE, verdicts, type Recording } from "./reference-day-level0.ts";

type Extra = { attempts?: number; recorded_at?: string; instructions?: string };

export async function runReport(rec: Recording): Promise<string> {
  const all = await verdicts(rec);
  const runs = Object.values(all).flat();
  const pass = runs.filter((v) => v.pass).length;
  const every = SUITE.cases.filter((c) => all[c.id].length > 0 && all[c.id].every((v) => v.pass)).length;
  const extra = runs.map((v) => v.run as typeof v.run & Extra);
  const times = extra.map((r) => r.recorded_at).filter((t): t is string => !!t).sort();
  const cost = runs.reduce((s, v) => s + v.run.usage.costUsd, 0);
  const cell = (s: string) => s.replace(/\s*\n\s*/g, " ").replaceAll("|", "\\|");
  const rows = SUITE.cases.flatMap((c) =>
    all[c.id].map((v, i) => {
      const r = v.run as typeof v.run & Extra;
      return `| \`${c.id}\` | ${i + 1} | ${v.pass ? "pass" : "FAIL"} | ${r.stoppedBy} | ${r.attempts ?? 1} | ${r.calls.length} | ${(r.durationMs / 1000).toFixed(1)} s | ${r.usage.inputTokens} / ${r.usage.outputTokens} | $${r.usage.costUsd.toFixed(5)} |`;
    }),
  );
  const failures = SUITE.cases.flatMap((c) => all[c.id].flatMap((v, i) => (v.pass ? [] : [`- \`${c.id}\`, run ${i + 1}: ${cell(v.failures.join("; "))}${v.run.error ? ` (${cell(v.run.error).slice(0, 200)})` : ""}`])));
  return [
    "# Run: the level-0 cases, k times each (step 2)",
    "",
    "Written by `npm run run:report` from `evals/recorded/reference-day-level0.json`. Don't edit by hand. Everything in it is synthetic. The picture is `trace.png` (`npm run trace -- l0-payroll-covered`).",
    "",
    "| | |",
    "| --- | --- |",
    "| Trigger | the eval script asks each question; nothing runs on its own yet (step 6) |",
    "| Tenant | `sunrise-bakery`, from the caller's token |",
    "| Duty | none yet: level-0 questions, before standing duties (step 5) |",
    `| Provider and model | \`${rec.provider}\`, \`${rec.model}\` |`,
    `| Recorded | ${times.length ? `${times[0]} to ${times.at(-1)}` : `${rec.recorded_at} (the runs carry no time of their own)`} |`,
    `| Instructions | ${[...new Set(extra.map((r) => r.instructions ?? "not recorded"))].join(", ")} |`,
    "| Where it ran | on my laptop, against the sources Worker's own code in the same process |",
    `| Budget per run | ${rec.budget.maxTurns} turns, ${rec.budget.maxSeconds} seconds, $${rec.budget.maxCostUsd} |`,
    "| Alerts raised | none; the worker only reads at this level |",
    "| Request IDs | not recorded yet. The outbound request log arrives in step 3 |",
    "",
    "## The result",
    "",
    `**${pass} of ${runs.length} runs pass, and ${every} of ${SUITE.cases.length} cases pass in every run** (my pass rule: every case, k = ${FLOORS.pass_rule.k}). Cost of the recorded runs: $${cost.toFixed(4)}. An attempt that stopped on a provider error is asked again and only the last attempt is kept, so the time and cost of failed attempts are not in these figures.`,
    "",
    "| Case | Run | Result | Stopped by | Attempts | Tool calls | Time | Tokens in / out | Cost |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Failures",
    "",
    ...(failures.length ? failures : ["None."]),
    "",
  ].join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(new URL("../run.md", import.meta.url), await runReport(loadRecording()));
  console.log("wrote run.md");
}
