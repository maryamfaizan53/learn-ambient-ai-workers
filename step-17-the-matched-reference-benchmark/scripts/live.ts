// Live run on Groq's free tier: both foundations answer the one question on made-up records, with tokens.
// Run on your laptop: put the AI Gateway settings in .env (git-ignored; step 3), then `npm run live`.
import { adapterConfigFromEnv, modelRef, workerModels } from "../src/models/index.ts";
import { agentsModel } from "../src/models/openai-agents.ts";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { openWorker } from "../src/pi/worker.ts";
import { openAgentsWorker } from "../src/openai/worker.ts";
import type { Entry } from "../src/count-entries-today.ts";

const MODEL = process.argv[2] ?? "openai/gpt-oss-20b";
if (!process.env.CLOUDFLARE_GATEWAY_TOKEN) throw new Error("CLOUDFLARE_GATEWAY_TOKEN is not set: add the AI Gateway settings to .env (step 3)");

// Made-up records for one shop (synthetic, no customer data).
const now = new Date();
const RECORDS: Entry[] = [0, 1, 2].map((h) => ({ id: `s${h}`, companyId: "demo-shop", at: new Date(now.getTime() - h * 3600_000).toISOString(), deleted: false }));
const read = async () => RECORDS;
const Q = "Aaj kitni entries hui?";

const models = workerModels();
const pi = await openWorker({ storage: new MemoryStorage(), models, model: modelRef(MODEL), companyId: "demo-shop", readEntries: read });
const piAnswer = await pi.ask(Q, `live-${Date.now()}`);
const piUsage = await pi.usage();
await pi.close();
console.log(`Pi Durable (${MODEL}): ${piAnswer}`);
console.log("  usage:", JSON.stringify(piUsage.models));

const oa = openAgentsWorker({ model: agentsModel(adapterConfigFromEnv(process.env), MODEL), companyId: "demo-shop", readEntries: read });
try {
  console.log(`OpenAI Agents SDK (${MODEL}): ${await oa.ask(Q)}`);
  console.log("  usage:", JSON.stringify(oa.lastUsage()));
} catch (e) {
  console.log(`OpenAI Agents SDK (${MODEL}) FAILED: ${(e as Error).message}`);
}
