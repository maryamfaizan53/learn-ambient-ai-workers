// Step 13: a Thursday visit in a real Browser Run session, against the deployed stand-in portal. It gives the evidence the
// simulated runs can't: the allow-list refusing an address, the recording's event list with every host reached, and a
// take-over by a real person. The worker's code, record and books are the real ones, in a database in this process.
//
//   npm run browser:live -- --provider workers-ai               a Thursday visit, then the allow-list checked
//   npm run browser:live -- --provider workers-ai --take-over    the portal asks for a code; you step in and hand back
//
// In .env, typed by you: CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_BROWSER_TOKEN (permission: Browser Run Edit), PORTAL_PASSWORD
// (Sunrise's made-up one), ACTIONS_TOKEN (Sunrise's, for the portal's switches), and the model port's settings.
// Browser Run's free plan has 10 browser minutes a day (developers.cloudflare.com/browser-run/limits, 24 Dec 2026); a
// visit takes well under one, a take-over as long as you do.
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { Provider } from "../src/models/catalog.ts";
import { createMemoryOutboundLog, type OutboundRow } from "../src/models/outbound-log.ts";
import { adapterConfigFromEnv, ANY_PROVIDER, createPort } from "../src/models/port.ts";
import { qualifiedBy } from "../src/models/qualify.ts";
import { billMarkdown, tokenBill } from "../src/evals/day.ts";
import { cdpDriver } from "../src/browser/cdp.ts";
import { BlockedHost } from "../src/browser/driver.ts";
import { portReader } from "../src/browser/reader.ts";
import { sessionOptions, type Sessions } from "../src/browser/session-options.ts";
import { handleTakeOver } from "../src/browser/takeover.ts";
import type { CompanyBrowser } from "../src/browser/company-file.ts";
import { browserWorld, DUTY, HOST, SB } from "../test/browser/world.ts";
import { NADIA } from "../test/policy/world.ts";
import { loadRecords, loadRule } from "./qualify.ts";
import { MODEL } from "./replay.ts";

const ROOT = new URL("..", import.meta.url);
const arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
const need = (n: string) => { const v = process.env[n]; if (!v) throw new Error(`${n} is missing from .env; nothing was run`); return v; };
const nap = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Browser Run over its REST API (developers.cloudflare.com/browser-run/cdp), with the same options as the Worker's own. */
function restSessions(account: string, token: string) {
  const base = `https://api.cloudflare.com/client/v4/accounts/${account}/browser-run`;
  const auth = { authorization: `Bearer ${token}` };
  const call = async (method: string, path: string, body?: unknown) => {
    const r = await fetch(base + path, { method, headers: { ...auth, "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!r.ok) throw new Error(`Browser Run answered ${r.status} to ${method} ${path.split("?")[0].replace(/[0-9a-f-]{20,}/g, "<id>")}`);
    return r.status === 204 ? undefined : r.json().catch(() => undefined);
  };
  type Live = { id: string; ws: WebSocket; driver: ReturnType<typeof cdpDriver> };
  const open = new Map<string, Live>();
  const ids: string[] = [];
  let last = 0;
  const start = async (file: CompanyBrowser): Promise<Live> => {
    // The free plan starts one browser in 20 seconds.
    await nap(Math.max(0, last + 21_000 - Date.now()));
    last = Date.now();
    const o = sessionOptions(file);
    const made = (await call("POST", `/devtools/browser?keep_alive=${o.keepAliveMs}&recording=${o.recording}`, { guardrails: o.guardrails })) as any;
    const id = (made?.result?.sessionId ?? made?.sessionId) as string;
    if (!id) throw new Error("Browser Run gave no session");
    ids.push(id);
    const listed = (await call("GET", `/devtools/browser/${id}/json`)) as any;
    const page = ((Array.isArray(listed) ? listed : listed?.result) as { id: string; type: string }[]).find((t) => t.type === "page");
    if (!page) throw new Error("the session has no page");
    // Node's own WebSocket takes headers as an extra option; the token goes there and never into the address.
    const ws = new WebSocket(`${base.replace("https:", "wss:")}/devtools/browser/${id}/page/${page.id}`, { headers: auth } as never);
    await new Promise<void>((ok, no) => { ws.addEventListener("open", () => ok()); ws.addEventListener("error", () => no(new Error("the session's connection didn't open"))); });
    let n = 0;
    const waiting = new Map<number, { ok(x: unknown): void; no(e: Error): void }>();
    ws.addEventListener("message", (e) => { const m = JSON.parse(String(e.data)); const w = waiting.get(m.id); if (!w) return; waiting.delete(m.id); if (m.error) w.no(new Error("protocol error")); else w.ok(m.result); });
    ws.addEventListener("close", () => { for (const w of waiting.values()) w.no(new Error("closed")); waiting.clear(); });
    const send = (x: { method: string; params?: unknown }) => new Promise<unknown>((ok, no) => { const i = ++n; waiting.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method: x.method, params: x.params })); });
    await send({ method: "Page.enable" });
    return { id, ws, driver: cdpDriver({ send }, async () => ws.readyState === 1) };
  };
  const end = async (l: Live) => { l.ws.close(); await call("DELETE", `/devtools/browser/${l.id}`).catch(() => {}); };
  const sessions = (file: CompanyBrowser): Sessions => ({
    async open(run) {
      const old = open.get(run);
      if (old && old.ws.readyState === 1) return { driver: old.driver, fresh: false, sessionId: old.id };
      const l = await start(file);
      open.set(run, l);
      return { driver: l.driver, fresh: true, sessionId: l.id };
    },
    async close(run) { const l = open.get(run); open.delete(run); if (l) await end(l); },
    async liveView(run) {
      const l = open.get(run);
      if (!l) return undefined;
      const t = (await call("GET", `/devtools/browser/${l.id}/json`)) as any;
      return ((Array.isArray(t) ? t : t?.result) as { type: string; devtoolsFrontendUrl?: string }[]).find((x) => x.type === "page")?.devtoolsFrontendUrl;
    },
  });
  return {
    sessions, ids,
    closeAll: async () => { for (const [run, l] of open) { open.delete(run); await end(l); } },
    /** The recording as an event list: how many events of each kind, and the hosts and paths of the pages it saw. */
    async events(id: string): Promise<{ seconds: number; events: number; pages: string[] } | undefined> {
      for (let i = 0; i < 6; i++) {
        const r = (await call("GET", `/recording/${id}`).catch(() => undefined)) as any;
        if (r?.result?.events) {
          const all = Object.values(r.result.events as Record<string, unknown[]>).flat() as { data?: { href?: string } }[];
          const pages = all.map((e) => e.data?.href).filter((h): h is string => typeof h === "string" && /^https?:/.test(h)).map((h) => { const u = new URL(h); return u.host + u.pathname; });
          return { seconds: Math.round((r.result.duration ?? 0) / 1000), events: all.length, pages: [...new Set(pages)] };
        }
        await nap(5000);
      }
      return undefined;
    },
  };
}

async function main() {
  const provider = Provider.parse(arg("--provider"));
  const person = process.argv.includes("--take-over");
  const [account, token, password, control] = ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_BROWSER_TOKEN", "PORTAL_PASSWORD", "ACTIONS_TOKEN"].map(need);
  const log = createMemoryOutboundLog();
  const ref = { provider, modelId: MODEL[provider] };
  const port = createPort({ config: adapterConfigFromEnv(process.env), policy: ANY_PROVIDER, log, routes: { "read-statement": ref }, isQualified: qualifiedBy(loadRecords(), loadRule()) });
  const route = await port.route("read-statement", "sunrise-bakery");
  if (!route.ok) throw new Error(`no live run, nothing was spent: ${route.refusal.detail}`);
  const switches = async (s: object) => {
    const r = await fetch(`https://${HOST}/portal-control`, { method: "POST", headers: { authorization: `Bearer ${control}`, "content-type": "application/json" }, body: JSON.stringify({ switches: s }) });
    if (!r.ok) throw new Error(`the portal's switches answered ${r.status}: check ACTIONS_TOKEN and that the sources Worker is deployed`);
    return (await r.json()) as { code: string | null };
  };
  await switches({ code: person, captcha: false, password_expired: false, statement: "same", layout: "table", notice: true });

  const w = await browserWorld();
  const started = Date.now();
  const base = w.clock.t;
  const now = () => new Date(base + Date.now() - started).toISOString();
  const run = restSessions(account, token);
  const checks: { id: string; ok: boolean; detail: string }[] = [];
  const check = (id: string, ok: boolean, detail = "") => { checks.push({ id, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"} ${id}${detail ? `: ${detail}` : ""}`); };
  const LOCAL = 8790;
  const engine = w.sb.make({ sessions: run.sessions(w.sb.file), now, signIn: () => ({ user: "sunrise-buyer", password }), read: portReader(port as never, SB, DUTY), link: (id) => `http://localhost:${LOCAL}/takeover/${id}` });
  let server: ReturnType<typeof createServer> | undefined;
  try {
    let r = await engine.fetchStatement("metro-flour", "thursday-live");
    if (person) {
      check("the code is asked of a person", r.status === "waiting", r.reason ?? r.status);
      if (r.status === "waiting") {
        // The take-over page itself, on this computer. Only here you are taken as Nadia; on the Worker it asks for a sign-in.
        server = createServer(async (q, a) => {
          const chunks: Buffer[] = [];
          for await (const c of q) chunks.push(c as Buffer);
          const res = await handleTakeOver(new Request(`http://localhost:${LOCAL}${q.url}`, { method: q.method, headers: q.headers as Record<string, string>, ...(chunks.length ? { body: Buffer.concat(chunks) } : {}) }), { run: (id) => engine.store.get(id), takeOver: engine.takeOver, handBack: engine.handBack }, { userId: NADIA.userId, role: "owner" });
          a.writeHead(res.status, Object.fromEntries(res.headers));
          a.end(await res.text());
        });
        await new Promise<void>((ok) => server!.listen(LOCAL, "localhost", ok));
        console.log(`\nYour turn, within 5 minutes:\n  1. Open http://localhost:${LOCAL}/takeover/${r.id} and press Take over.\n  2. The portal's code is ${(await switches({})).code} (made up; it stands for the message on your phone).\n  3. Type it in the open tab, then press Hand back on the page.\n`);
        while ((r = (await engine.store.get(r.id))!).status === "waiting" || r.status === "running") { await nap(2000); await engine.wake(); }
      }
    }
    check("the visit finished", r.status === "done", r.reason ?? r.status);
    const steps = await engine.store.steps(r.id);
    if (person) check("the person's two steps are recorded as hers", steps.filter((s) => s.actor === NADIA.userId).map((s) => s.step).join() === "took-over,handed-back");
    const items = (await w.inbox()).map((e) => e.kind);
    check("only the page that gives orders was mentioned", items.filter((k) => k === "warning").length === 1 && items.every((k) => k === "warning" || (person && k === "notification")), items.join(", "));
    const visit = run.ids[0];
    if (!person) {
      const off = async (hosts: string[]) => { const s = run.sessions({ ...w.sb.file, allowedDomains: hosts }); const o = await s.open(`check-${hosts.length}`); return { s, o, end: () => s.close(`check-${hosts.length}`) }; };
      const refused = async (d: { goto(u: string): Promise<unknown> }, u: string) => d.goto(u).then(() => false, (e) => e instanceof BlockedHost);
      const one = await off(w.sb.file.allowedDomains);
      check("the session refuses a host off the list", await refused(one.o.driver, "https://example.com/"));
      await one.end();
      const none = await off([]);
      check("a session with an empty list reaches no host", await refused(none.o.driver, `https://${HOST}/portal/sign-in`));
      await none.end();
    }
    const events = await run.events(visit);
    check("the recording is there, and every page in it is on the list", !!events && events.pages.length > 0 && events.pages.every((p) => p.startsWith(`${HOST}/`)), events ? `${events.events} events, ${events.seconds} s` : "no recording yet");
    const day = new Date().toISOString().slice(0, 10);
    const file = `evals/reports/browser-run-${person ? "take-over" : "thursday"}-${provider}-${day}.md`;
    mkdirSync(new URL("evals/reports/", ROOT), { recursive: true });
    writeFileSync(new URL(file, ROOT), `# Browser Run: ${person ? "a take-over by a person" : "a Thursday visit"}, ${provider} ${ref.modelId}

Evidence: **measured** on Cloudflare Browser Run on ${day}. The portal is a stand-in, so what it shows is **simulation evidence**. Written by \`scripts/browser-live.ts\`.

| Check | Result | Detail |
| --- | --- | --- |
${checks.map((c) => `| ${c.id} | ${c.ok ? "pass" : "FAIL"} | ${c.detail.replace(/\|/g, "\\|")} |`).join("\n")}

## The steps

| Step | Done by | Where |
| --- | --- | --- |
${steps.map((s) => `| ${s.step} | ${s.actor} | ${s.host}${s.path} |`).join("\n")}

## The recording's event list

Session \`${visit}\`: ${events ? `${events.events} events in ${events.seconds} seconds. Pages: ${events.pages.map((p) => `\`${p}\``).join(", ")}.` : "the recording had not arrived when this was written."}

## Token bill

${billMarkdown(tokenBill(log.rows as OutboundRow[]))}`);
    console.log(`written: ${file}`);
  } finally {
    server?.close();
    await run.closeAll();
    await switches({ code: false, notice: false }).catch(() => {});
  }
  process.exit(checks.every((c) => c.ok) ? 0 : 1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
