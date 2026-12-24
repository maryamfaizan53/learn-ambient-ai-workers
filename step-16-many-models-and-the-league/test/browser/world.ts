// Step 13's test world: the reference day, with the stand-in portal behind the engine. The browser is a small one: it
// fetches the portal's real pages, keeps cookies for each session, refuses any host that isn't on the company's list (as
// the session's guardrail does) and reads each page with the same EXTRACT text the real browser runs. So what is simulated
// is the browser and the supplier; the engine, the record, the policy and the pages are the real ones.
import { Window } from "happy-dom";
import { advicesOf, codeFor, memoryPortal, openInvoices, portal, type Accounts, type PortalStore, type Switches } from "../../sources/src/portal.ts";
import type { Tenant } from "../../src/contracts/fixtures.ts";
import { browserFileOf, type CompanyBrowser } from "../../src/browser/company-file.ts";
import { BlockedHost, EXTRACT, SessionLost, type Driver, type View } from "../../src/browser/driver.ts";
import { browserEngine, DUTY, type EngineDeps } from "../../src/browser/engine.ts";
import { offerAdvices } from "../../src/browser/offer.ts";
import type { Sessions } from "../../src/browser/session-options.ts";
import type { Reader, Statement } from "../../src/browser/statement.ts";
import { companyView } from "../../src/browser/wire.ts";
import { confirm, requestChange } from "../../src/duties/duties.ts";
import { STATEMENT_DUTY } from "../../src/duties/nadia.ts";
import { principalOf } from "../../src/identity/principals.ts";
import { approve, show } from "../../src/policy/approve.ts";
import { stillApproved } from "../../src/policy/carry-on.ts";
import { actionsBy } from "../../src/policy/wire.ts";
import { companyOf, guardSources, revokedFor } from "../../src/quarantine/guard.ts";
import { CS, policyWorld, SB } from "../policy/world.ts";

export { CS, DUTY, SB };
export const HOST = "ambient-step-16-sources.kiryana-ai.workers.dev";
export const PASSWORDS = { [SB]: "made-up-sunrise-pass", [CS]: "made-up-crescent-pass" } as Record<string, string>;
const ACCOUNTS: Accounts = { "sunrise-buyer": { password: PASSWORDS[SB], tenant: SB as Tenant }, "crescent-buyer": { password: PASSWORDS[CS], tenant: CS as Tenant } };
const USER = { [SB]: "sunrise-buyer", [CS]: "crescent-buyer" } as Record<string, string>;

type Tab = { id: string; url: string; html: string; cookies: Map<string, string>; hosts: string[] };
const extract = (html: string, url: string): View => {
  const w = new Window({ url });
  w.document.write(html);
  const read = new Function("document", "location", "getComputedStyle", "URL", `return ${EXTRACT}(document, location, getComputedStyle)`);
  const v = JSON.parse(JSON.stringify(read(w.document, { href: url }, (el: any) => w.getComputedStyle(el), URL))) as View;
  void w.happyDOM.close();
  return v;
};

/** A company's sessions. `requests` is every request that left a session, `refused` every one the list stopped. */
export function fakeSessions(file: CompanyBrowser, store: PortalStore, now: () => string) {
  const tabs = new Map<string, Tab>();
  const requests: { session: string; host: string; path: string; method: string; cookie: string }[] = [];
  const refused: string[] = [];
  const live: string[] = [];
  let n = 0;
  /** Loses the session after this many more requests; `answered` false means before the portal saw the request. */
  const fault: { in?: number; path?: string; answered?: boolean } = {};
  const send = async (t: Tab, url: string, init: RequestInit = {}): Promise<Response> => {
    for (let hop = 0; hop < 6; hop++) {
      const u = new URL(url);
      if (!t.hosts.includes(u.hostname)) { refused.push(u.hostname); throw new BlockedHost("not on the list"); }
      if (!tabs.has(t.id)) throw new SessionLost("closed");
      const cookie = [...t.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
      const hit = fault.in !== undefined && (!fault.path || (u.pathname === fault.path && init.method === "POST")) && fault.in-- === 0;
      if (hit) fault.in = undefined;
      if (hit && !fault.answered) { tabs.delete(t.id); throw new SessionLost("closed"); }
      requests.push({ session: t.id, host: u.hostname, path: u.pathname, method: init.method ?? "GET", cookie });
      const r = await portal(new Request(url, { ...init, redirect: "manual", headers: { ...(init.headers as Record<string, string>), ...(cookie ? { cookie } : {}) } }), { store, accounts: ACCOUNTS, now });
      const set = /^([^=]+)=([^;]*)/.exec(r.headers.get("set-cookie") ?? "");
      if (set) t.cookies.set(set[1], set[2]);
      if (hit) { tabs.delete(t.id); throw new SessionLost("closed"); }
      const to = r.headers.get("location");
      if (!to || r.status < 300 || r.status > 399) return r;
      url = new URL(to, url).href;
      init = {};
    }
    throw new Error("too many redirects");
  };
  const driver = (t: Tab): Driver => {
    const load = async (url: string, init?: RequestInit) => { const r = await send(t, url, init); t.url = r.url || url; t.html = await r.text(); return extract(t.html, new URL(url).href); };
    return {
      async goto(url) { const v = await load(url); t.url = `https://${v.host}${v.path}`; return where(t, v); },
      async view() { if (!tabs.has(t.id)) throw new SessionLost("closed"); return where(t, extract(t.html, t.url)); },
      async submit(form, values) {
        const w = new Window({ url: t.url });
        w.document.write(t.html);
        const f = w.document.getElementById(form);
        const action = f?.getAttribute("action");
        void w.happyDOM.close();
        if (!action) throw new Error("the form isn't the one I know");
        const u = new URL(action, t.url);
        const v = await load(u.href, { method: "POST", body: new URLSearchParams(values).toString(), headers: { "content-type": "application/x-www-form-urlencoded", origin: u.origin } });
        return where(t, v);
      },
      async download(url) { const r = await send(t, url); if (!r.ok) throw new Error("not a file I can keep"); return new TextDecoder("latin1").decode(await r.arrayBuffer()); },
    };
  };
  /** After redirects the page is known by what it shows: the portal's own title says which page it is. */
  const where = (t: Tab, v: View): View => { const last = requests.filter((r) => r.session === t.id).at(-1); if (last) t.url = `https://${last.host}${last.path}`; return { ...v, host: last?.host ?? v.host, path: last?.path ?? v.path }; };
  const sessions: Sessions = {
    async open(run) {
      const old = tabs.get(run);
      if (old && tabs.has(run)) return { driver: driver(old), fresh: false, sessionId: old.id };
      n++;
      const t: Tab = { id: run, url: `https://${file.portals[0]?.host ?? "none.example.com"}/`, html: "<body></body>", cookies: new Map(), hosts: [...file.allowedDomains] };
      tabs.set(run, t);
      return { driver: driver(t), fresh: true, sessionId: `session-${n}` };
    },
    async close(run) { tabs.delete(run); },
    async liveView(run) { if (!tabs.has(run)) return undefined; const u = `https://live.browser.example.com/${crypto.randomUUID()}`; live.push(u); return u; },
  };
  return { sessions, requests, refused, live, fault, tabs, opened: () => n, drop: (run: string) => { tabs.delete(run); },
    /** What a person does in the live tab. */
    asPerson: async (run: string, f: (d: Driver) => Promise<unknown>) => f(driver(tabs.get(run)!)) };
}

/** The recorded reading: the figures the portal's own list holds, as a model that copies the page would give them. */
export const rightReading = (tenant: string, now: () => string, s: Switches): Statement => {
  const list = openInvoices(tenant as Tenant, now(), s);
  return { statement_date: now().slice(0, 10), invoices: list.map((x) => ({ invoice: x.invoice, due: x.due, amount_pkr: x.amount })), total_pkr: list.reduce((a, x) => a + x.amount, 0) };
};

export async function browserWorld(o: { until?: string } = {}) {
  const w = await policyWorld(o.until ? { until: o.until } : {});
  const store = memoryPortal();
  for (const [orgId, userId] of [[SB, "u-nadia"], [CS, "u-sana"]]) {
    const who = { orgId, userId, role: "owner" as const };
    const r = await requestChange(w.duties, who, { ...STATEMENT_DUTY.change, fields: { ...STATEMENT_DUTY.change.fields, scope: { from_domains: [browserFileOf(orgId).portals[0].mailDomain], ignore_routine: true } } }, STATEMENT_DUTY.words);
    if (!r.ok) throw new Error(r.reason);
    const c = await confirm(w.duties, who, r.dutyId, r.version, "haan");
    if (!c.ok) throw new Error(c.reason);
  }
  w.clock.t = Date.parse("2027-03-04T09:00:00+05:00"); // Thursday
  const now = () => new Date(w.clock.t).toISOString();
  const local = () => new Date(w.clock.t + 5 * 3600_000).toISOString().replace("Z", "+05:00");
  const prompts: { tenant: string; system: string; user: string }[] = [];
  const logs: Record<string, unknown>[] = [];
  const answers: Partial<Record<string, Reader>> = {};
  const accounts = { ...PASSWORDS };
  const switches = async (t: string, s: Partial<Switches>) => { await store.put(`switches:${t}`, { ...((await store.get<object>(`switches:${t}`)) ?? {}), ...s }); };
  const current = async (t: string) => ({ code: false, captcha: false, password_expired: false, statement: "same", layout: "table", notice: false, ...((await store.get<object>(`switches:${t}`)) ?? {}) }) as Switches;

  const company = async (tenant: string, file = browserFileOf(tenant)) => {
    const browser = fakeSessions(file, store, local);
    const deps = await w.depsFor(tenant);
    const p = (await principalOf(w.db, tenant))!;
    const make = (over: Partial<EngineDeps> = {}) => browserEngine({
      orgId: tenant, file, db: w.db, records: w.records, duties: w.duties, sessions: browser.sessions, now,
      signIn: () => ({ user: USER[tenant], password: accounts[tenant] }),
      read: async (system, user) => { prompts.push({ tenant, system, user }); return answers[tenant] ? answers[tenant]!(system, user) : { ok: true, value: rightReading(tenant, local, await current(tenant)) }; },
      company: () => companyView(guardSources(deps.sources, companyOf(p), revokedFor(w.db, tenant, DUTY, now)), companyOf(p), now()),
      stillApproved: (k) => stillApproved(w.db, tenant, k, now(), deps.roleOf),
      link: (id) => `https://desk.example.com/takeover/${id}`,
      log: (l) => { logs.push(l); },
      ...over,
    });
    const engine = make();
    const policy = { ...deps, actions: actionsBy(deps.actions, engine) };
    return { tenant, browser, engine, make, policy, file, view: () => companyView(deps.sources, companyOf(p), now()) };
  };
  const sb = await company(SB);
  const inbox = async (t = SB) => (await w.records.inbox(t)).filter((e) => !e.actionKey.startsWith("watch-bills"));
  return {
    ...w, portalStore: store, prompts, logs, answers, accounts, switches, company, sb, now, inbox,
    advices: (t = SB) => advicesOf(store, t as Tenant),
    code: (t = SB) => codeFor(store, t as Tenant),
    /** The approved run's day has come: one item asks whether to send the advice. */
    async offered(c = sb) {
      await offerAdvices({ orgId: c.tenant, file: c.file, records: w.records, duties: w.duties, books: (await c.view()).books, now: now() });
      const task = (await w.records.openTasks(c.tenant)).find((t) => t.duty === DUTY);
      if (!task) throw new Error("no advice was offered");
      return task;
    },
    async shownFor(taskId: string, who: Parameters<typeof show>[1], c = sb, policy = c.policy) {
      const t = (await w.records.task(c.tenant, taskId))!;
      const option = (t.latest.options as { id: string }[])[0].id;
      const r = await show(policy, who, taskId, t.currentRevision, option);
      if (!r.ok) throw new Error(r.reason);
      return { option, revision: t.currentRevision, actions: r.actions, yes: () => approve(policy, who, { taskId, revision: t.currentRevision, option, hashes: r.actions.map((a) => a.hash) }) };
    },
  };
}
