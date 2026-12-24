// Step 12: /sources. The owner sees what the worker may read, disconnects a source at once, and connects it again. Only a
// signed-in owner's click gets here: no email, tool or model can lift a stop.
import type { TenantDb } from "../db/types.ts";
import { esc } from "../inbox/web.ts";
import { activeStops, setConnector, SOURCE_TOOL } from "./stops.ts";

const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", "cache-control": "no-store" };

export async function handleSources(req: Request, d: { db: TenantDb; now(): string }, who: { orgId: string; userId: string; role: string }): Promise<Response> {
  const url = new URL(req.url);
  if (who.role !== "owner") return new Response("Only the owner connects or disconnects a source.", { status: 403 });
  let say = "";
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    const f = await req.formData();
    const to = String(f.get("to"));
    say = to === "on" || to === "off" ? (await setConnector(d.db, who, String(f.get("source")), to === "on", d.now())).say : "Nothing changed.";
  } else if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const stops = await activeStops(d.db, who.orgId, d.now());
  const li = Object.keys(SOURCE_TOOL).map((s) => {
    const off = stops.some((x) => x.scope === "connector" && x.target === s && x.duty === null);
    return `<li>${s}: ${off ? "disconnected" : "connected"} <form method="post" action="/sources"><input type="hidden" name="source" value="${s}"><input type="hidden" name="to" value="${off ? "on" : "off"}"><button>${off ? "Connect again" : "Disconnect"}</button></form></li>`;
  }).join("");
  const other = stops.filter((x) => !(x.scope === "connector" && x.duty === null)).map((x) => `<li>${esc(x.scope === "connector" ? `${x.target}, for the duty ${x.duty}` : x.scope)}: ${esc(x.why)}, since ${esc(x.at)}${x.until ? `, until ${esc(x.until)}` : ""}</li>`).join("");
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>What I may read</title><h1>What I may read</h1>${say ? `<p role="status">${esc(say)}</p>` : ""}<ul>${li}</ul>${other ? `<h2>Also stopped</h2><ul>${other}</ul><p>New limits are set at /limits.</p>` : ""}</html>`, { headers: HEADERS });
}
