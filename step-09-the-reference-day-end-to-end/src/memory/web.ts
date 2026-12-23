// Step 9: what the worker remembers, as a page the owner can read and clear (/memory). The person comes from their own
// sign-in, never from the URL or the form. Every text is escaped and the page holds no script. A correction is made
// from choices here, so no model has to read her words; her words are kept beside it as where it came from.
import type { Identity } from "../duties/schema.ts";
import { esc } from "../inbox/web.ts";
import { pakistanDate } from "../money/index.ts";
import { scopeText } from "./apply.ts";
import { ALERT_TIME_DAYS, alertTime, alertTimeEnds, alertTimeText, hasOwnAlertTime, keepAlertTime, renewAlertTime } from "../duties/alert-time.ts";
import type { DutyStore } from "../duties/store.ts";
import { choose, forget, listMine, propose, renew, type MemoryDeps, type Outcome } from "./corrections.ts";
import type { Scope } from "./schema.ts";

const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", "cache-control": "no-store" };

export async function handleMemory(req: Request, d: MemoryDeps & { duties?: DutyStore }, who: Identity | undefined): Promise<Response> {
  const url = new URL(req.url);
  if (!who) return new Response("Sign in first.", { status: 401 });
  if (who.role !== "owner") return new Response("Only the owner can see or change what the worker remembers.", { status: 403 });
  let r: Outcome | undefined;
  let asked: { dutyId: string; version: number; readBack: string } | undefined; // an alert time read back, waiting for her yes
  let kept: string | undefined;
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    const f = await req.formData();
    const s = (k: string) => String(f.get(k) ?? "").trim();
    if (url.pathname === "/memory/say") {
      const kind = s("kind");
      r = await propose(d, who, { rule: kind === "no-phrase" ? { kind, phrase: s("phrase") } : { kind }, words: s("words"), via: "inbox", messageId: `memory-page:${crypto.randomUUID()}`, ...(s("invoice") ? { invoice: s("invoice") } : {}), ...(s("supplier") ? { supplier: s("supplier") } : {}) });
    } else if (url.pathname === "/memory/choose") {
      const scope = (["invoice", "supplier", "always"] as const).find((x) => x === s("scope"));
      r = scope ? await choose(d, who, s("id"), scope, { ...(s("until") ? { until: s("until") } : {}), acceptEffect: s("accept") === "yes" }) : { ok: false, say: "Choose how widely you mean it. Nothing was remembered." };
      if (r.ok && r.kind === "needs-second-yes") return new Response(page(await listMine(d, who), r, { scope: s("scope") as Scope["type"], until: s("until") }), { headers: HEADERS });
    } else if (url.pathname === "/memory/renew") r = await renew(d, who, s("id"));
    else if (url.pathname === "/memory/forget") r = await forget(d, who, s("id"));
    else if (d.duties && url.pathname === "/memory/alert-time") {
      const o = await renewAlertTime(d.duties, who, s("duty"));
      if (o.ok && o.kind === "pending") asked = o;
      else kept = o.ok ? "Nothing changed." : o.reason;
    } else if (d.duties && url.pathname === "/memory/alert-time-yes") {
      const o = await keepAlertTime(d.duties, who, s("duty"), Number(s("version")), d.now());
      kept = o.ok ? `Kept for another ${ALERT_TIME_DAYS} days.` : o.reason;
    } else return new Response("Not found", { status: 404 });
  } else if (req.method !== "GET" || url.pathname !== "/memory") return new Response("Not found", { status: 404 });
  return new Response(page(await listMine(d, who), r, undefined, d.duties ? await alertTimes(d.duties, who, d.now(), asked, kept) : ""), { headers: HEADERS });
}

/** The alert times she set, when each ends, and the button that asks her again. */
async function alertTimes(duties: DutyStore, who: Identity, now: string, asked?: { dutyId: string; version: number; readBack: string }, kept?: string): Promise<string> {
  const mine = (await duties.list(who.orgId)).filter((x) => x.owner === who.userId && x.status === "active" && hasOwnAlertTime(x.spec));
  if (!mine.length && !kept) return "";
  const li = mine.map((x) => `<li><b>${esc(x.spec.title)}</b>: ${esc(alertTimeText(x.spec))} (${alertTime(x, now).ended ? "ended" : "holds"}, ${pakistanDate(alertTimeEnds(x)!)})${form("alert-time", `${hidden("duty", x.id)}<button>Still right? Confirm it again</button>`)}</li>`).join("");
  const ask = asked ? `<p role="status">${esc(asked.readBack)} Is that right? Nothing changes until you say yes.</p>${form("alert-time-yes", `${hidden("duty", asked.dutyId)}${hidden("version", String(asked.version))}<button>Yes</button>`)}` : "";
  return `<h2>When I may alert you</h2>${kept ? `<p role="status">${esc(kept)}</p>` : ""}${ask}<ul>${li}</ul>`;
}

const form = (action: string, inner: string) => `<form method="post" action="/memory/${action}">${inner}</form>`;
const hidden = (k: string, v: string) => `<input type="hidden" name="${k}" value="${esc(v)}">`;

export function page(mine: Awaited<ReturnType<typeof listMine>>, r?: Outcome, chosen?: { scope: Scope["type"]; until: string }, alerts = ""): string {
  const items = mine.map((c) => `<li><b>${esc(c.text)}</b> (${c.state}${c.expiresAt ? `, until ${pakistanDate(c.expiresAt)}` : ""})<br>You said: "${esc(c.provenance.words)}" on ${pakistanDate(c.provenance.saidAt)}${c.state === "active" ? "" : form("renew", `${hidden("id", c.id)}<button>${c.state === "expired" ? "Still true? Confirm it again" : "Choose now"}</button>`)}${form("forget", `${hidden("id", c.id)}<button>Delete</button>`)}</li>`).join("");
  let next = "";
  if (r?.ok && r.kind === "question") next = form("choose", `${hidden("id", r.id)}${r.scopes.map((s) => `<label><input type="radio" name="scope" value="${s.type}" required> ${esc(scopeText(s))}</label><br>`).join("")}<label>Until (or as long as I keep this) <input type="date" name="until"></label> <button>Keep it</button>`);
  if (r?.ok && r.kind === "needs-second-yes" && chosen) next = form("choose", `${hidden("id", r.id)}${hidden("scope", chosen.scope)}${hidden("until", chosen.until)}${hidden("accept", "yes")}<button>Yes, keep it anyway</button>`);
  const say = form("say", `<label>In your words <input name="words" maxlength="500" required></label><br>
<label><input type="radio" name="kind" value="no-late-payment" required> Never offer to pay late</label><br>
<label><input type="radio" name="kind" value="no-asking-supplier"> Never offer to ask the supplier for other terms</label><br>
<label><input type="radio" name="kind" value="no-phrase"> Never write this in a draft:</label> <input name="phrase" maxlength="80"><br>
<label>Invoice <input name="invoice" maxlength="60"></label> <label>Supplier <input name="supplier" maxlength="120"></label><br><button>Tell the worker</button>`);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>What the worker remembers</title><style>body{font-family:system-ui;max-width:40rem;margin:auto;padding:1rem}button{min-height:44px}</style><h1>What the worker remembers</h1>${r ? `<p role="status">${esc(r.say)}</p>${next}` : ""}${items ? `<ul>${items}</ul>` : "<p>Nothing.</p>"}${alerts}<h2>Correct the worker</h2>${say}<p>Payroll and the approval rules always come first, whatever is written here.</p></html>`;
}
