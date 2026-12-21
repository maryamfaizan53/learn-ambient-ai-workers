// Live run on Groq's free tier: both foundations answer the one question on made-up records, with tokens.
// Run on your laptop: put GROQ_API_KEY in venture/product/.env (git-ignored), then `npm run live`.
import { createModels } from "@earendil-works/pi-ai";
import { groqProvider } from "@earendil-works/pi-ai/providers/groq";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { OpenAIChatCompletionsModel } from "@openai/agents";
import OpenAI from "openai";
import { openWorker } from "../src/pi/worker.ts";
import { openAgentsWorker } from "../src/openai/worker.ts";
import type { Entry } from "../src/count-entries-today.ts";

const MODEL = process.argv[2] ?? "openai/gpt-oss-20b";
if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY is not set: add it to venture/product/.env");

// Made-up records for one shop (synthetic, no customer data).
const now = new Date();
const RECORDS: Entry[] = [0, 1, 2].map((h) => ({ id: `s${h}`, companyId: "demo-shop", at: new Date(now.getTime() - h * 3600_000).toISOString(), deleted: false }));
const read = async () => RECORDS;
const Q = "Aaj kitni entries hui?";

const models = createModels();
models.setProvider(groqProvider());
const pi = await openWorker({ storage: new MemoryStorage(), models, model: { provider: "groq", modelId: MODEL }, companyId: "demo-shop", readEntries: read });
const piAnswer = await pi.ask(Q, `live-${Date.now()}`);
const piUsage = await pi.usage();
await pi.close();
console.log(`Pi Durable (${MODEL}): ${piAnswer}`);
console.log("  usage:", JSON.stringify(piUsage.models));

const client = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: "https://api.groq.com/openai/v1" });
// Two copies of the openai package are installed (7.59 at the top, 7.74 inside @openai/agents-core), so their
// types differ though the client works the same at run time. The cast is only for that; D12, 15 Dec 2026.
const oa = openAgentsWorker({ model: new OpenAIChatCompletionsModel(client as unknown as ConstructorParameters<typeof OpenAIChatCompletionsModel>[0], MODEL), companyId: "demo-shop", readEntries: read });
try {
  console.log(`OpenAI Agents SDK (${MODEL}): ${await oa.ask(Q)}`);
  console.log("  usage:", JSON.stringify(oa.lastUsage()));
} catch (e) {
  console.log(`OpenAI Agents SDK (${MODEL}) FAILED: ${(e as Error).message}`);
}
