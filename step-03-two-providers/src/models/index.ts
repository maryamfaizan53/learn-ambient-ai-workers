// The model port's front door. AGENTS.md rule 2: nothing outside src/models/ imports a model client or calls a model
// provider; scripts/check-architecture.sh enforces it. From step 3 every model request goes through the port
// (src/models/port.ts): two providers (Workers AI, and Groq through AI Gateway), a catalog of pinned models, the
// outbound request log, and qualification. No Groq key is used anywhere: AI Gateway holds it.
import type { Models } from "@earendil-works/pi-ai";
import { groqBody } from "./groq-body.ts";
import { adapterConfigFromEnv, createPort, type AdapterConfig, type ModelRef, type Provider, type RunTag } from "./port.ts";
import { createMemoryOutboundLog, type OutboundLog } from "./outbound-log.ts";
import { costUsd, catalogEntry } from "./catalog.ts";

export { groqBody } from "./groq-body.ts";
export { createPort, adapterConfigFromEnv, type AdapterConfig, type ModelRef, type Port, type Provider, type RunTag, type Refusal } from "./port.ts";
export { createMemoryOutboundLog, createNeonOutboundLog, type OutboundLog } from "./outbound-log.ts";
export { CATALOG, catalogEntry } from "./catalog.ts";

/** The provider Part I's code used; its models are now reached through AI Gateway. */
export const PROVIDER = "groq-gateway" as const;
export type { Models };

/** A dev-time log, for scripts that don't write to Neon. */
const devLog = createMemoryOutboundLog();

/**
 * Pi's model registry for one run of one duty, through the port. Scripts pass nothing and read `.env`; the Worker
 * passes its secrets and its Neon log.
 */
export function workerModels(opts: { config?: AdapterConfig; log?: OutboundLog; tag?: RunTag } = {}): Models {
  const port = createPort({ config: opts.config ?? adapterConfigFromEnv(process.env), log: opts.log ?? devLog, routes: {}, isQualified: () => false });
  return port.modelsFor(opts.tag ?? { companyId: "dev", duty: "dev-script" });
}

/** Which model the worker runs on. Part I's MODEL_ID names a Groq model, served through the gateway. */
export function modelRef(modelId: string, provider: Provider = PROVIDER): ModelRef {
  return { provider, modelId };
}

/** One completion with its token counts; the shape the learning run meters. */
export type Complete = (model: string, system: string, user: string) => Promise<{ text: string; inputTokens: number; outputTokens: number }>;

const gatewayBase = (c: AdapterConfig) => `https://gateway.ai.cloudflare.com/v1/${c.accountId}/${c.gatewayId}/groq`;

/**
 * A raw request to Groq's OpenAI-compatible API through AI Gateway (chat completions, model list), logged like every
 * other request. Callers keep their own retry.
 */
export async function providerRequest(config: AdapterConfig, path: "/chat/completions" | "/models", body?: unknown, log: OutboundLog = devLog, tag: RunTag = { companyId: "dev", duty: "dev-script" }): Promise<Response> {
  if (!config.accountId || !config.gatewayId || !config.gatewayToken) throw new Error("AI Gateway is not configured: CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_GATEWAY_ID, CLOUDFLARE_GATEWAY_TOKEN");
  const modelId = (body as { model?: string } | undefined)?.model ?? "(model list)";
  const id = crypto.randomUUID();
  await log.start({ id, companyId: tag.companyId, duty: tag.duty, provider: PROVIDER, modelId });
  try {
    const r = await fetch(`${gatewayBase(config)}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "cf-aig-authorization": `Bearer ${config.gatewayToken}`, "x-request-id": id, ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const usage = r.ok && body !== undefined ? ((await r.clone().json().catch(() => ({}))) as any).usage : undefined;
    const tin = usage?.prompt_tokens ?? 0, tout = usage?.completion_tokens ?? 0;
    const entry = catalogEntry(PROVIDER, modelId);
    await log.finish(tag.companyId, id, { status: r.ok ? "ok" : "error", tokensIn: tin, tokensOut: tout, costUsd: entry ? costUsd(entry, tin, tout) : 0, ...(r.ok ? {} : { error: `HTTP ${r.status}` }) });
    return r;
  } catch (e) {
    await log.finish(tag.companyId, id, { status: "error", tokensIn: 0, tokensOut: 0, costUsd: 0, error: (e as Error).message }).catch(() => {});
    throw e;
  }
}

/** A metered completion through the gateway (step 43's learning run). */
export function meteredComplete(config: AdapterConfig, log?: OutboundLog, tag?: RunTag): Complete {
  return async (model, system, user) => {
    const r = await providerRequest(config, "/chat/completions", groqBody(model, system, user), log, tag);
    if (!r.ok) throw new Error(`model call failed: ${r.status}`);
    const j = (await r.json()) as any;
    return { text: j.choices?.[0]?.message?.content ?? "", inputTokens: j.usage?.prompt_tokens ?? 0, outputTokens: j.usage?.completion_tokens ?? 0 };
  };
}

/** The models the gateway's Groq route serves, by ID; empty when the list can't be read. */
export async function servedModels(config: AdapterConfig): Promise<string[]> {
  return providerRequest(config, "/models")
    .then(async (r) => (r.ok ? ((await r.json()) as any).data.map((m: any) => String(m.id)) : []))
    .catch(() => []);
}
