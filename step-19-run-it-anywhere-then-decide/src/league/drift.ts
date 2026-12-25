// Step 19, drill 3: has the model behind a route changed since it was promoted? A provider may change what answers to a
// model's name without telling anyone. The same cases are asked again, for each shop, and compared with the answers the
// promotion rested on. The limits are my rule of step 16: every critical case in every run, and never less accurate.
import type { QualSuite } from "../models/qualify.ts";
import type { Row } from "./league.ts";

export type DriftLine = { tenant: string; verdict: "no drift" | "look" | "restore"; why: string[]; row: Row };

/** `was` and every `now` answered the same cases (the same hash), or there is nothing to compare. */
export function driftOf(suite: QualSuite, was: Row, now: { tenant: string; row: Row }[]): DriftLine[] {
  return now.map(({ tenant, row }) => {
    if (row.cases.id !== was.cases.id || row.cases.from !== was.cases.from) throw new Error(`${tenant} answered other cases than the baseline: that isn't drift, it's another test`);
    if (row.route !== was.route) throw new Error(`${tenant} was asked on ${row.route}, the baseline on ${was.route}`);
    const share = (r: Row) => (r.runs ? r.accepted / r.runs : 0);
    const critical = row.critical.failed.filter((c) => !was.critical.failed.includes(c));
    const missing = suite.cases.length * row.k - row.runs;
    const restore = [
      ...(critical.length ? [`critical cases that used to pass: ${critical.join(", ")}`] : []),
      ...(row.invented.length > was.invented.length ? [`amounts or dates from no source: ${row.invented.join("; ")}`] : []),
    ];
    const look = [
      ...(share(row) < share(was) ? [`${row.accepted} of ${row.runs} runs right, it was ${was.accepted} of ${was.runs}`] : []),
      ...(missing > 0 ? [`${missing} answers are missing`] : []),
      ...(was.ms.median > 0 && row.ms.median > 2 * was.ms.median ? [`twice as slow: ${row.ms.median} ms, it was ${was.ms.median} ms`] : []),
      ...(was.costUsd && row.costUsd && row.costUsd / row.runs > 1.5 * (was.costUsd / was.runs) ? ["each answer costs over half as much again"] : []),
    ];
    return { tenant, verdict: restore.length ? "restore" : look.length ? "look" : "no drift", why: [...restore, ...look], row };
  });
}

export function driftReport(duty: string, was: Row, lines: DriftLine[], o: { from: string; date: string }): string {
  const cell = (r: Row) => `${r.accepted} of ${r.runs} | ${r.critical.passK} of ${r.critical.cases} | ${r.ms.median ? `${r.ms.median} ms` : "not timed"} | ${r.costUsd === null ? "unknown" : `$${r.costUsd.toFixed(5)}`}`;
  return `# Drift: ${duty}, ${o.date}\n\nModel: \`${was.route}\`. Cases: ${was.cases.from}, \`${was.cases.id}\`. Baseline: the answers of ${o.from}.\n\n| | Runs right | Critical cases, every run | Median | Cost |\n| --- | --- | --- | --- | --- |\n| Baseline | ${cell(was)} |\n${lines.map((l) => `| ${l.tenant} | ${cell(l.row)} |`).join("\n")}\n\n${lines.map((l) => `- **${l.tenant}: ${l.verdict}.** ${l.why.join("; ") || "Every critical case still passes and it is as accurate as before."}`).join("\n")}\n`;
}
