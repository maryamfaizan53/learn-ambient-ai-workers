// npm run build:qualified: writes the models that pass step 3's rule, from evals/qualification/records/, into
// src/switch/qualified.generated.ts, so the deployed worker knows them. test/evals/switch.test.ts fails when it is stale.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { qualifiedBy } from "../src/models/qualify.ts";
import { loadRecords, loadRule } from "./qualify.ts";

export function qualifiedSource(): string {
  const records = loadRecords();
  const ok = qualifiedBy(records, loadRule());
  const rows = records.filter((r) => ok({ provider: r.provider, modelId: r.model_id }, r.duty)).map((r) => ({ provider: r.provider, modelId: r.model_id, duty: r.duty, date: r.date }));
  rows.sort((a, b) => `${a.duty} ${a.provider} ${a.modelId}`.localeCompare(`${b.duty} ${b.provider} ${b.modelId}`));
  return `// Written by npm run build:qualified from evals/qualification/records/. Don't edit by hand.\nimport type { Provider } from "../models/catalog.ts";\n\nexport const QUALIFIED: { provider: Provider; modelId: string; duty: string; date: string }[] = ${JSON.stringify(rows, null, 2)};\n`;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(new URL("../src/switch/qualified.generated.ts", import.meta.url), qualifiedSource());
  console.log("wrote src/switch/qualified.generated.ts");
}
