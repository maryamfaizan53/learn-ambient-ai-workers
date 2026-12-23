// The OpenAI Agents SDK, kept behind the model port. It is the alternative foundation compared in Academy step 16
// and is not used by the deployed worker; only test/openai-worker.test.ts and scripts/live.ts reach it.
import OpenAI from "openai";
import { OpenAIChatCompletionsModel } from "@openai/agents";

export { Agent, Runner, setTracingDisabled, tool, type Model } from "@openai/agents";

/** An Agents SDK model served by Groq through AI Gateway (the gateway holds Groq's key; step 3). */
export function agentsModel(config: { accountId?: string; gatewayId?: string; gatewayToken?: string }, modelId: string) {
  const client = new OpenAI({ apiKey: "held-by-ai-gateway", baseURL: `https://gateway.ai.cloudflare.com/v1/${config.accountId}/${config.gatewayId}/groq`, defaultHeaders: { "cf-aig-authorization": `Bearer ${config.gatewayToken}`, Authorization: null as unknown as string } });
  // Two copies of the openai package are installed (one top level, one inside @openai/agents-core), so their
  // types differ though the client works the same at run time. The cast is only for that; D12, 15 Dec 2026.
  return new OpenAIChatCompletionsModel(client as unknown as ConstructorParameters<typeof OpenAIChatCompletionsModel>[0], modelId);
}
