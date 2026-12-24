// Step 15: /providers. The owner sees which model providers her company's data may go to, what does each kind of work now,
// and the last changes; she can allow or stop a provider. Reading back comes before any change, as at /limits.
import type { TenantDb } from "../db/types.ts";
import { esc } from "../inbox/web.ts";
import { PROVIDERS, type Provider } from "../models/catalog.ts";
import { checkpointsOf } from "./checkpoint.ts";
import { answersForTheWorker, PolicyInput, policyOf, setPolicy, type Who } from "./policy.ts";

const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", "cache-control": "no-store" };
export const PROVIDER_NAMES: Record<Provider, string> = { "workers-ai": "Cloudflare Workers AI", "groq-gateway": "Groq (reached through Cloudflare AI Gateway)" };
const text = (a: readonly Provider[]) => a.map((p) => PROVIDER_NAMES[p]).join(" and ") || "no provider";

export async function handleProviders(req: Request, d: { db: TenantDb; now(): string }, who: Who): Promise<Response> {
  const url = new URL(req.url);
  if (!(await answersForTheWorker(d.db, who))) return new Response("Only the owner who answers for the worker can see and choose its providers.", { status: 403 });
  let say = "";
  let ask: Provider[] | undefined;
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    const input = PolicyInput.safeParse((await req.formData()).getAll("allow").map(String));
    if (!input.success) say = "Those providers can't be used. Nothing changed.";
    else if (url.pathname === "/providers/yes") {
      const r = await setPolicy(d.db, who, input.data, d.now());
      say = r.ok ? `Done. From the next request on, your data may go to ${text(r.allowed)}. Work that waits goes on within 15 minutes if an allowed model can do it.` : r.reason;
    } else ask = input.data;
  } else if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const now = await policyOf(d.db, who.orgId);
  const changes = await checkpointsOf(d.db, who.orgId);
  const current = [...new Map(changes.map((c) => [c.route, c])).values()].map((c) => `<li>${esc(c.route)}: ${esc(c.to.modelId)}, ${esc(PROVIDER_NAMES[c.to.provider])}, since ${esc(c.at)}</li>`).join("");
  const boxes = PROVIDERS.map((p) => `<p><label><input type="checkbox" name="allow" value="${p}"${now?.includes(p) ? " checked" : ""}> ${esc(PROVIDER_NAMES[p])}</label></p>`).join("");
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Model providers</title><h1>Where my model requests may go</h1>${say ? `<p role="status">${esc(say)}</p>` : ""}${
    ask ? `<p role="status">You are about to allow ${esc(text(ask))}. ${ask.length ? "Every other provider gets nothing from this company." : "I will stop every duty that needs a model."} Is that right? Nothing changes until you say yes.</p><form method="post" action="/providers/yes">${ask.map((p) => `<input type="hidden" name="allow" value="${p}">`).join("")}<button>Yes</button></form>` : ""
  }<p>Now: ${esc(now ? text(now) : "you haven't chosen, so no provider may be used")}.</p><form method="post" action="/providers">${boxes}<button>Read this back to me</button></form>${current ? `<h2>What does the work now</h2><ul>${current}</ul>` : ""}</html>`;
  return new Response(html, { headers: HEADERS });
}
