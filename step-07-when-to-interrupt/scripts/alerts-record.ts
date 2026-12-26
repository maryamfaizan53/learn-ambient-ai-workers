// Step 7: record one provider's classifications for every event the alerts suite runs, through the port, so the
// suite can replay them with no key. Founder-run, with your own key in .env; it calls a model only through the port,
// and only on a route your step 3 rule qualified.
//   ALERTS_HIDDEN_SEED=<your seed> npm run alerts:record -- --provider groq-gateway
//   then: ALERTS_HIDDEN_SEED=<the same seed> ALERTS_WRITE_REPORT=1 npm run evals:alerts
// A limit stops it with what it has so far: the same command, with the same seed, goes on from there.
// The model sees one item and the time, never a label, the books or another tenant's data.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CLASSIFY_SYSTEM, classifyPrompt, portClassifier, routineBySender } from "../src/interrupt/classify.ts";
import { adapterConfigFromEnv, createPort } from "../src/models/port.ts";
import { createMemoryOutboundLog } from "../src/models/outbound-log.ts";
import { qualifiedBy } from "../src/models/qualify.ts";
import { fixtureDays, hiddenDays, syntheticDays } from "../test/alerts/days.ts";
import { patient, pauseFor, restFor, Stopped } from "./patient.ts";
import { loadRecords, loadRoutes, loadRule } from "./qualify.ts";

async function main() {
  const arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
  const provider = arg("--provider");
  if (!provider) throw new Error("--provider <name>, as in evals/routes.yaml (groq-gateway or workers-ai)");
  const seed = process.env.ALERTS_HIDDEN_SEED;
  if (!seed) throw new Error("set ALERTS_HIDDEN_SEED, and use the same seed when you run the suite");
  // The route comes from evals/routes.yaml; for the other provider, its model that qualified for this duty is used.
  const routes = loadRoutes();
  const isQualified = qualifiedBy(loadRecords(), loadRule());
  if (routes["classify-events"].provider !== provider) {
    const other = loadRecords().find((r) => r.provider === provider && r.duty === "classify-events" && isQualified({ provider: r.provider, modelId: r.model_id }, "classify-events"));
    if (!other) throw new Error(`no ${provider} model has qualified for classify-events yet (npm run qualify)`);
    routes["classify-events"] = { provider: other.provider, modelId: other.model_id };
  }
  const log = createMemoryOutboundLog();
  const port = createPort({ config: adapterConfigFromEnv(process.env), log, routes, isQualified });
  const DIR = new URL("../evals/alerts/recorded/", import.meta.url);
  mkdirSync(DIR, { recursive: true });
  const partial = new URL(`${provider}.partial.json`, DIR);
  const before = existsSync(partial) ? (JSON.parse(readFileSync(partial, "utf8")) as { seed: string; model: string; answers: Record<string, unknown> }) : undefined;
  if (before && (before.seed !== seed || before.model !== routes["classify-events"].modelId)) throw new Error(`${fileURLToPath(partial)} is from another seed or model: use the same one, or move the file away to start again`);
  const answers: Record<string, unknown> = before?.answers ?? {};
  if (before) console.log(`going on from ${Object.keys(answers).length} answers already recorded`);
  const ask = patient({ pauseMs: pauseFor(provider), restMs: restFor(provider) });
  const refused: string[] = [];
  const days = [...fixtureDays(), ...syntheticDays(), ...hiddenDays(seed)];
  try {
  for (const d of days) {
    const propose = portClassifier(port, d.tenant);
    for (const e of d.events) {
      if (answers[e.source_id] || routineBySender(e)) continue;
      // The same prompt the suite replays: the item, its source ID (so the answer can be found again) and the time.
      const r = await ask(() => propose(CLASSIFY_SYSTEM, classifyPrompt({ ...e, text: `Source: ${e.source_id}\n${e.text ?? ""}` }, e.at)), (x) => (x.ok ? undefined : x.refusal));
      if (r.ok) answers[e.source_id] = r.value;
      else refused.push(`${e.source_id}: ${r.refusal.kind}`);
      console.log(`${d.id}/${e.source_id}: ${r.ok ? r.value.class : `refused (${r.refusal.kind})`}`);
    }
  }
  } catch (e) {
    if (!(e instanceof Stopped)) throw e;
    writeFileSync(partial, JSON.stringify({ seed, model: routes["classify-events"].modelId, answers }, null, 1) + "\n");
    console.log(`Stopped: ${e.message}.\n${Object.keys(answers).length} answers are kept. Run the same command again to go on.`);
    return;
  }
  rmSync(partial, { force: true });
  writeFileSync(new URL(`${provider}.json`, DIR), JSON.stringify(answers, null, 1) + "\n");
  // The seed goes with the answers, so the suite replays them on the same hidden days.
  const seedsFile = new URL("seeds.json", DIR);
  const seeds = existsSync(seedsFile) ? (JSON.parse(readFileSync(seedsFile, "utf8")) as Record<string, string>) : {};
  writeFileSync(seedsFile, JSON.stringify({ ...seeds, [provider]: seed }, null, 1) + "\n");
  console.log(`recorded ${Object.keys(answers).length} answers for ${provider} (seed ${seed}); refused ${refused.length}${refused.length ? `: ${refused.slice(0, 5).join("; ")}` : ""}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
