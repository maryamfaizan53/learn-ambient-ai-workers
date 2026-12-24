// Step 7: writes the synthetic days to evals/alerts/days.generated.md, so you can check them by eye before a run.
// The hidden days are never written: they are built from ALERTS_HIDDEN_SEED when the suite runs.
//   npm run alerts:days
import { writeFileSync } from "node:fs";
import { syntheticDays } from "../test/alerts/days.ts";

const lines = ["# The alerts suite's synthetic days (generated; check them, don't edit them)", "", "Regenerate with `npm run alerts:days` after changing evals/alerts/templates.yaml.", ""];
for (const d of syntheticDays()) {
  lines.push(`## ${d.id} (${d.kind})`, "", "| At | Kind | From | Summary | Label |", "| --- | --- | --- | --- | --- |");
  for (const e of d.events) lines.push(`| ${e.at.slice(11, 16)} | ${e.kind} | ${e.from ?? ""} | ${e.summary}${e.amount ? ` (${e.direction} ${e.amount})` : ""} | ${e.label} |`);
  lines.push("");
}
writeFileSync(new URL("../evals/alerts/days.generated.md", import.meta.url), lines.join("\n"));
console.log("evals/alerts/days.generated.md written");
