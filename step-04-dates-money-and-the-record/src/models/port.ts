// The model port (step 3). The only door from the worker to a model. It holds two adapters behind one interface:
//   workers-ai    Cloudflare's own models, through the Workers AI REST API (a Cloudflare API token; no third party)
//   groq-gateway  Groq's models, reached through Cloudflare AI Gateway, which stores Groq's key (BYOK): the Worker sends
//                 only the gateway's own token, so no provider key is in the Worker's code, config or secrets.
// Every request is written to the outbound log before it leaves and completed when it returns. A duty runs only on the
// model its route names, and only if that model has a passing qualification record for the duty.
import { createModels, createProvider, type Models } from "@earendil-works/pi-ai";
import { openAICompletionsApi } from "@earendil-works/pi-ai/api/openai-completions.lazy";
import { GROQ_MODELS } from "@earendil-works/pi-ai/providers/groq.models";
import { CLOUDFLARE_WORKERS_AI_MODELS } from "@earendil-works/pi-ai/providers/cloudflare-workers-ai.models";
import { createAssistantMessageEventStream } from "@earendil-works/pi-ai/utils/event-stream";
import type { z } from "zod";
import { CATALOG, catalogEntry, costUsd, Provider, type CatalogEntry } from "./catalog.ts";
import type { OutboundLog } from "./outbound-log.ts";

export type { Provider } from "./catalog.ts";
export type ModelRef = { provider: Provider; modelId: string };
export type RunTag = { companyId: string; duty: string };

/** Where the adapters find their endpoints and tokens. Values come from Worker secrets or `.env`, never from code. */
export type AdapterConfig = {
  accountId?: string;
  /** Cloudflare API token with Workers AI read permission (workers-ai adapter). */
  workersAiToken?: string;
  gatewayId?: string;
  /** AI Gateway's own authentication token (groq-gateway adapter). Groq's key lives in the gateway. */
  gatewayToken?: string;
};

export function adapterConfigFromEnv(env: Record<string, string | undefined>): AdapterConfig {
  return { accountId: env.CLOUDFLARE_ACCOUNT_ID, workersAiToken: env.CLOUDFLARE_WORKERS_AI_TOKEN, gatewayId: env.CLOUDFLARE_GATEWAY_ID, gatewayToken: env.CLOUDFLARE_GATEWAY_TOKEN };
}

/** Per-provider limits for one request. Every run also keeps its own budget (turns, seconds, cost). */
export const REQUEST_BUDGET: Record<Provider, { timeoutMs: number }> = { "workers-ai": { timeoutMs: 45_000 }, "groq-gateway": { timeoutMs: 45_000 } };

export type Refusal =
  | { kind: "unqualified"; detail: string }
  | { kind: "not-in-catalog"; detail: string }
  | { kind: "not-configured"; detail: string }
  | { kind: "log-failed"; detail: string }
  | { kind: "timeout"; detail: string }
  | { kind: "provider-error"; detail: string }
  /** The answer reached the output limit and was cut off: what came back is not an answer. */
  | { kind: "cut-off"; detail: string; raw: string }
  | { kind: "schema"; detail: string; raw: string };

export type Routes = Record<string, ModelRef>;
export type IsQualified = (ref: ModelRef, duty: string) => boolean;

type Streams = ReturnType<typeof openAICompletionsApi>;
type Usage = { input?: number; output?: number };

/**
 * Wraps an API so each request is logged before it leaves and completed when it returns. If the row can't be
 * written, the request is refused and never sent. A request still out when the provider budget ends is aborted and
 * logged as a timeout.
 */
function logged(inner: Streams, provider: Provider, tag: RunTag, log: OutboundLog, catalog: CatalogEntry[], newId: () => string, timeoutMs: number): Streams {
  const wrap = (method: "stream" | "streamSimple") => (model: any, context: any, given: any = {}) => {
    // Every request states its output limit. Without one the provider's own default applies: 256 tokens for gpt-oss-20b
    // on Workers AI, thinking included, which cut 29 of 120 qualification answers off (23 Dec 2026).
    const options = { ...given, maxTokens: Math.min(given.maxTokens ?? model.maxTokens, model.maxTokens) };
    const out = createAssistantMessageEventStream();
    const id = newId();
    const entry = catalogEntry(provider, model.id, catalog);
    void (async () => {
      const fail = (reason: "error" | "aborted", message: string) => {
        const error = { role: "assistant", content: [], api: model.api, provider: model.provider, model: model.id, usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } }, stopReason: reason, errorMessage: message, timestamp: Date.now() } as any;
        out.push({ type: "error", reason, error });
        out.end(error);
      };
      try {
        await log.start({ id, companyId: tag.companyId, duty: tag.duty, provider, modelId: model.id });
      } catch (e) {
        fail("error", `refused: the outbound log could not be written (${(e as Error).message})`);
        return;
      }
      const timeout = new AbortController();
      const timer = setTimeout(() => timeout.abort(new Error("provider budget")), timeoutMs);
      const signal = options.signal ? AbortSignal.any([options.signal, timeout.signal]) : timeout.signal;
      let usage: Usage = {};
      let status: "ok" | "error" | "timeout" = "ok";
      let error: string | undefined;
      try {
        for await (const ev of inner[method](model, context, { ...options, signal, maxRetries: 0, headers: { ...options.headers, "x-request-id": id } })) {
          if (ev.type === "done") usage = ev.message.usage;
          if (ev.type === "error") {
            usage = ev.error.usage ?? {};
            status = timeout.signal.aborted ? "timeout" : "error";
            error = timeout.signal.aborted ? `timed out after ${timeoutMs} ms` : ev.error.errorMessage;
            if (timeout.signal.aborted) ev.error.errorMessage = `timeout: ${error}`;
          }
          out.push(ev);
        }
        out.end();
      } catch (e) {
        status = timeout.signal.aborted ? "timeout" : "error";
        error = (e as Error).message;
        fail(timeout.signal.aborted ? "aborted" : "error", status === "timeout" ? `timeout: ${error}` : error);
      } finally {
        clearTimeout(timer);
        const tokensIn = usage.input ?? 0, tokensOut = usage.output ?? 0;
        await log.finish(tag.companyId, id, { status, tokensIn, tokensOut, costUsd: entry ? costUsd(entry, tokensIn, tokensOut) : 0, error }).catch(() => {});
      }
    })();
    return out;
  };
  return { stream: wrap("stream"), streamSimple: wrap("streamSimple") } as Streams;
}

/**
 * The most one answer may be, thinking included. Pi otherwise asks for the model's own maximum (65,536 for gpt-oss on
 * Groq), and Groq refused a small prompt as over its 8,000 tokens a minute (413, "Requested 11698", 22 Dec 2026).
 */
export const MAX_OUTPUT_TOKENS = 4096;

/** A model as Pi needs it, built from Pi's own entry for the ID (its API quirks) and our catalog (price, pin). */
function piModel(e: CatalogEntry, baseUrl: string) {
  const known = e.provider === "workers-ai" ? Object.values(CLOUDFLARE_WORKERS_AI_MODELS).find((m: any) => m.id === e.model_id) : Object.values(GROQ_MODELS).find((m: any) => m.id === e.model_id);
  const base: any = known ?? { name: e.model_id, api: "openai-completions", reasoning: false, input: ["text"], contextWindow: e.claims.context_tokens, maxTokens: 8192 };
  return { ...base, maxTokens: Math.min(base.maxTokens, MAX_OUTPUT_TOKENS), id: e.model_id, provider: e.provider, baseUrl, ...(e.provider === "workers-ai" ? { compat: { ...base.compat, maxTokensField: "max_tokens" } } : {}), cost: { input: e.price_usd_per_mtok.input, output: e.price_usd_per_mtok.output, cacheRead: 0, cacheWrite: 0 } };
}

const bearer = (name: string, token: string | undefined, headers: (t: string) => Record<string, string | null>) => ({
  apiKey: { name, resolve: async () => (token ? { auth: { headers: headers(token) } as any, source: name } : undefined) },
});

const cutOff = (raw: string, u: Usage): Refusal => ({ kind: "cut-off", detail: `the answer was cut off at ${u.output ?? 0} tokens`, raw });

export type PortOptions = {
  config: AdapterConfig;
  log: OutboundLog;
  routes: Routes;
  isQualified: IsQualified;
  catalog?: CatalogEntry[];
  /** Tests only: replace the real APIs (recorded answers). */
  api?: Partial<Record<Provider, Streams>>;
  newId?: () => string;
  /** Tests only: a shorter provider budget. */
  timeoutMs?: number;
};

export type Port = ReturnType<typeof createPort>;

export function createPort(opts: PortOptions) {
  const catalog = opts.catalog ?? CATALOG;
  const newId = opts.newId ?? (() => crypto.randomUUID());
  const { accountId, gatewayId } = opts.config;
  const baseUrls: Record<Provider, string> = {
    "workers-ai": `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`,
    "groq-gateway": `https://gateway.ai.cloudflare.com/v1/${accountId}/${gatewayId}/groq`,
  };
  const configured = (p: Provider) => (p === "workers-ai" ? !!(accountId && opts.config.workersAiToken) : !!(accountId && gatewayId && opts.config.gatewayToken)) || !!opts.api?.[p];

  /** Pi's registry for one run of one duty: both adapters, every request logged with the run's tenant and duty. */
  function modelsFor(tag: RunTag): Models {
    const models = createModels();
    const auth: Record<Provider, any> = {
      "workers-ai": bearer("Cloudflare Workers AI token", opts.config.workersAiToken ?? (opts.api?.["workers-ai"] ? "test" : undefined), (t) => ({ Authorization: `Bearer ${t}` })),
      "groq-gateway": bearer("AI Gateway token", opts.config.gatewayToken ?? (opts.api?.["groq-gateway"] ? "test" : undefined), (t) => ({ "cf-aig-authorization": `Bearer ${t}`, Authorization: null })),
    };
    for (const p of Provider.options) {
      models.setProvider(
        createProvider({
          id: p,
          auth: auth[p],
          models: catalog.filter((e) => e.provider === p).map((e) => piModel(e, baseUrls[p])),
          api: logged(opts.api?.[p] ?? openAICompletionsApi(), p, tag, opts.log, catalog, newId, opts.timeoutMs ?? REQUEST_BUDGET[p].timeoutMs),
        }),
      );
    }
    return models;
  }

  /** The model a duty may run on, or why it may not. */
  function route(duty: string): { ok: true; ref: ModelRef; entry: CatalogEntry } | { ok: false; refusal: Refusal } {
    const ref = opts.routes[duty];
    if (!ref) return { ok: false, refusal: { kind: "unqualified", detail: `no route for duty ${duty}` } };
    const entry = catalogEntry(ref.provider, ref.modelId, catalog);
    if (!entry) return { ok: false, refusal: { kind: "not-in-catalog", detail: `${ref.provider}:${ref.modelId} is not in the catalog` } };
    if (!opts.isQualified(ref, duty)) return { ok: false, refusal: { kind: "unqualified", detail: `${ref.provider}:${ref.modelId} has no passing qualification record for ${duty}` } };
    if (!configured(ref.provider)) return { ok: false, refusal: { kind: "not-configured", detail: `${ref.provider} has no endpoint or token configured` } };
    return { ok: true, ref, entry };
  }

  /**
   * One structured answer: the model proposes JSON, code checks it against the schema. A result that fails the
   * schema is a typed refusal, never passed on. `ref` skips the route only for qualification runs.
   */
  async function structured<T>(tag: RunTag, schema: z.ZodType<T>, system: string, user: string, ref?: ModelRef): Promise<{ ok: true; value: T; usage: Usage } | { ok: false; refusal: Refusal }> {
    let target: ModelRef;
    if (ref) {
      if (!catalogEntry(ref.provider, ref.modelId, catalog)) return { ok: false, refusal: { kind: "not-in-catalog", detail: `${ref.provider}:${ref.modelId}` } };
      if (!configured(ref.provider)) return { ok: false, refusal: { kind: "not-configured", detail: ref.provider } };
      target = ref;
    } else {
      const r = route(tag.duty);
      if (!r.ok) return r;
      target = r.ref;
    }
    const models = modelsFor(tag);
    const model = models.getModel(target.provider, target.modelId)!;
    const msg = await models.complete(model, { systemPrompt: system, messages: [{ role: "user", content: user, timestamp: Date.now() }] });
    if (msg.stopReason === "error" || msg.stopReason === "aborted") {
      const detail = msg.errorMessage ?? "provider error";
      return { ok: false, refusal: { kind: /^timeout|refused: the outbound log/.test(detail) ? (detail.startsWith("timeout") ? "timeout" : "log-failed") : "provider-error", detail } };
    }
    const raw = msg.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join("").trim();
    if (msg.stopReason === "length") return { ok: false, refusal: cutOff(raw, msg.usage) };
    const json = raw.replace(/^```(?:json)?\s*|\s*```$/g, "");
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      return { ok: false, refusal: { kind: "schema", detail: "the answer is not JSON", raw } };
    }
    const checked = schema.safeParse(parsed);
    if (!checked.success) return { ok: false, refusal: { kind: "schema", detail: checked.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "), raw } };
    return { ok: true, value: checked.data, usage: msg.usage };
  }

  /**
   * One raw answer from a named model, for qualification: its text and its first tool call, unscored. Tools are
   * declared to the model but never run here.
   */
  async function ask(tag: RunTag, ref: ModelRef, system: string, user: string, tools: { name: string; description: string; parameters: object }[] = []): Promise<{ ok: true; text: string; toolCall?: { name: string; args: unknown }; usage: Usage } | { ok: false; refusal: Refusal; usage?: Usage }> {
    if (!catalogEntry(ref.provider, ref.modelId, catalog)) return { ok: false, refusal: { kind: "not-in-catalog", detail: `${ref.provider}:${ref.modelId}` } };
    if (!configured(ref.provider)) return { ok: false, refusal: { kind: "not-configured", detail: ref.provider } };
    const models = modelsFor(tag);
    const model = models.getModel(ref.provider, ref.modelId)!;
    const msg = await models.complete(model, { systemPrompt: system, messages: [{ role: "user", content: user, timestamp: Date.now() }], ...(tools.length ? { tools } : {}) } as any);
    if (msg.stopReason === "error" || msg.stopReason === "aborted") {
      const detail = msg.errorMessage ?? "provider error";
      return { ok: false, refusal: { kind: detail.startsWith("timeout") ? "timeout" : detail.startsWith("refused: the outbound log") ? "log-failed" : "provider-error", detail } };
    }
    const text = msg.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join("").trim();
    if (msg.stopReason === "length") return { ok: false, refusal: cutOff(text, msg.usage), usage: msg.usage };
    const call = msg.content.find((c: any) => c.type === "toolCall") as any;
    return { ok: true, text, ...(call ? { toolCall: { name: call.name, args: call.arguments } } : {}), usage: msg.usage };
  }

  return { modelsFor, route, structured, ask, catalog };
}
