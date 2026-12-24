// ambient-step-12-sources: the sandbox Worker. The caller's tenant comes from its bearer token, checked here;
// a request without a known token gets 401 and reaches no data.
import { createMcpHandler } from "agents/mcp/server";
import { Tenant } from "../../src/contracts/fixtures.ts";
import { durableSandbox, SandboxState, type SandboxStore } from "./sandbox.ts";
import { buildActionsServer, buildSourcesServer } from "./server.ts";
import { replay, type Producer } from "./replay.ts";

export { SandboxState };

export interface Env {
  /** Secret: a JSON object from caller token to tenant, e.g. {"<token>":"sunrise-bakery"}. Never in a file. */
  SOURCES_TOKENS: string;
  /** Step 11: a second secret of the same shape, for the two sandbox actions. A reading token can't act. */
  ACTIONS_TOKENS?: string;
  SANDBOX?: Parameters<typeof durableSandbox>[0];
  /** Step 6: the events queue (producer binding) and the key both Workers sign envelopes with (a secret). */
  EVENTS?: Producer;
  EVENTS_SIGNING_KEY?: string;
}

function tenantOf(req: Request, tokens: string | undefined): Tenant | null {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return null;
  let map: Record<string, unknown>;
  try { map = JSON.parse(tokens ?? "{}"); } catch { return null; }
  if (!Object.hasOwn(map, token)) return null;
  const parsed = Tenant.safeParse(map[token]);
  return parsed.success ? parsed.data : null;
}

const handler = createMcpHandler((c) => {
  const x = (c.authInfo as { extra?: { tenant?: Tenant; sandbox?: SandboxStore; acts?: boolean } } | undefined)?.extra;
  if (!x?.tenant) throw new Error("sources request without a verified tenant");
  if (x.acts) return buildActionsServer({ tenant: x.tenant, sandbox: x.sandbox! });
  return buildSourcesServer({ tenant: x.tenant, ...(x.sandbox ? { sandbox: x.sandbox } : {}) });
}, { route: "/mcp" });

export default {
  async fetch(req: Request, env: Env, _ctx?: unknown): Promise<Response> {
    const acting = tenantOf(req, env.ACTIONS_TOKENS);
    const tenant = acting ?? tenantOf(req, env.SOURCES_TOKENS);
    if (!tenant) return new Response("Unauthorized", { status: 401, headers: { "www-authenticate": "Bearer" } });
    const sandbox = env.SANDBOX ? durableSandbox(env.SANDBOX, tenant) : undefined;
    if (acting && !sandbox) return new Response("the sandbox has no storage", { status: 503 });
    if (acting && new URL(req.url).pathname !== "/mcp") return new Response("Not found", { status: 404 });
    // Step 6: POST /replay?from=...&to=...&speedup=N puts the caller's own timeline on the events queue.
    if (new URL(req.url).pathname === "/replay") {
      if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
      if (!env.EVENTS || !env.EVENTS_SIGNING_KEY) return new Response("the events queue is not configured", { status: 503 });
      const u = new URL(req.url);
      const from = u.searchParams.get("from"), to = u.searchParams.get("to");
      if (!from || !to || Number.isNaN(Date.parse(from)) || Number.isNaN(Date.parse(to))) return new Response("from and to are required", { status: 400 });
      const sent = await replay(env.EVENTS, tenant, { from, to }, env.EVENTS_SIGNING_KEY, { speedup: Number(u.searchParams.get("speedup") ?? 0) || 0 });
      return Response.json({ tenant, sent });
    }
    return handler.fetch(req, { authInfo: { token: "verified", clientId: "ledger-desk-worker", scopes: [], extra: { tenant, sandbox, acts: !!acting } } } as any);
  },
};
