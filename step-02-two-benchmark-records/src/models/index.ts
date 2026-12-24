// The model port. AGENTS.md rule 2: nothing outside src/models/ imports a model client or calls a model provider.
// scripts/check-architecture.sh enforces it. In step 1 there is one provider: Groq, through Pi's provider and
// Groq's OpenAI-compatible HTTP API. A second provider (Workers AI, AI Gateway) arrives in step 3, here and only here.
import { createModels } from "@earendil-works/pi-ai";
import { groqProvider } from "@earendil-works/pi-ai/providers/groq";
import { groqBody } from "./groq-body.ts";

export { groqBody } from "./groq-body.ts";

/** The only provider in this step. */
export const PROVIDER = "groq" as const;
const GROQ_API = "https://api.groq.com/openai/v1";

export type Models = ReturnType<typeof createModels>;
export type ModelRef = { provider: typeof PROVIDER; modelId: string };

/**
 * The most one answer may be, thinking included. Pi otherwise asks for the model's own maximum, and Groq's free plan
 * (8,000 tokens a minute) refused a small question for it: 413, "Requested 11698", 22 Dec 2026.
 */
export const MAX_OUTPUT_TOKENS = 4096;

/** Pi's model registry with this step's provider set, for the durable worker. */
export function workerModels(): Models {
  const models = createModels();
  const groq = groqProvider();
  const capped = groq.getModels().map((m) => ({ ...m, maxTokens: Math.min(m.maxTokens, MAX_OUTPUT_TOKENS) }));
  models.setProvider({ ...groq, getModels: () => capped });
  return models;
}

/** Which model the worker runs on. */
export function modelRef(modelId: string): ModelRef {
  return { provider: PROVIDER, modelId };
}

/** One completion with its token counts; the shape the learning run meters. */
export type Complete = (model: string, system: string, user: string) => Promise<{ text: string; inputTokens: number; outputTokens: number }>;

/** A raw request to the provider's OpenAI-compatible API (chat completions, model list). Callers keep their own retry. */
export function providerRequest(apiKey: string, path: "/chat/completions" | "/models", body?: unknown): Promise<Response> {
  return fetch(`${GROQ_API}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { authorization: `Bearer ${apiKey}`, ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

/** A metered completion through the provider (step 43's learning run). */
export function meteredComplete(apiKey: string): Complete {
  return async (model, system, user) => {
    const r = await providerRequest(apiKey, "/chat/completions", groqBody(model, system, user));
    if (!r.ok) throw new Error(`model call failed: ${r.status}`);
    const j = (await r.json()) as any;
    return { text: j.choices?.[0]?.message?.content ?? "", inputTokens: j.usage?.prompt_tokens ?? 0, outputTokens: j.usage?.completion_tokens ?? 0 };
  };
}

/** The models this key can use, by ID; empty when the list can't be read. */
export async function servedModels(apiKey: string): Promise<string[]> {
  return providerRequest(apiKey, "/models")
    .then(async (r) => (r.ok ? ((await r.json()) as any).data.map((m: any) => String(m.id)) : []))
    .catch(() => []);
}
