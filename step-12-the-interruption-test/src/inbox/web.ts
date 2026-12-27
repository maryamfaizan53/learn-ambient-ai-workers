// Step 8: the same inbox as a web page, for a person outside an AI app (and the link a WhatsApp alert carries). The
// person comes from their own sign-in (the tenant module), never from the URL. Every text is escaped; the page holds
// no script. Actions are same-origin form posts, checked exactly like the MCP App's.
import { doneLines, itemView, lastBrief, workList, type Brief, type InboxDeps, type ItemView, type ListItem, type Viewer } from "./inbox.ts";
import { approveItem, confirmChange, decide, disconnectSource, editDraft, narrowDuty, pauseDuty, type ActionResult } from "./actions.ts";
import { SOURCES } from "../duties/schema.ts";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type ResolveViewer = (req: Request) => Promise<Viewer | undefined>;

export async function handleInbox(req: Request, d: InboxDeps, resolve: ResolveViewer): Promise<Response> {
  const url = new URL(req.url);
  const m = /^\/inbox(?:\/([A-Za-z0-9._-]{1,200}))?(?:\/(decide|approve|edit-draft|pause|narrow|disconnect|confirm))?\/?$/.exec(url.pathname);
  if (!m) return new Response("Not found", { status: 404 });
  const who = await resolve(req);
  if (!who) return new Response("Sign in first.", { status: 401 });
  const [, taskId, action] = m;
  let say = "";
  let pending: Pending;
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    if (!taskId || !action) return new Response("Not found", { status: 404 });
    const f = await req.formData();
    const s = (k: string) => String(f.get(k) ?? "");
    const source = SOURCES.find((x) => x === s("source"));
    const amount = Number(s("minAmountPkr"));
    const r: ActionResult =
      action === "decide" ? await decide(d, who, taskId, Number(s("revision")), s("choice")) :
      action === "approve" ? await approveItem(d, who, taskId, Number(s("revision")), s("choice"), s("hashes").split(",").filter((x) => /^[0-9a-f]{64}$/.test(x))) :
      action === "edit-draft" ? await editDraft(d, who, taskId, s("draftId"), s("body")) :
      action === "narrow" ? (Number.isInteger(amount) && amount >= 0 ? await narrowDuty(d, who, s("dutyId"), { min_amount_pkr: amount }) : { ok: false, say: "Give the amount in whole rupees. Nothing changed." }) :
      action === "disconnect" ? (source ? await disconnectSource(d, who, s("dutyId"), source) : { ok: false, say: "No such source. Nothing changed." }) :
      action === "confirm" ? await confirmChange(d, who, s("dutyId"), Number(s("version"))) :
      await pauseDuty(d, who, s("dutyId"));
    say = r.say;
    pending = r.ok ? r.pending : undefined;
  } else if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const list = await workList(d, who);
  const item = taskId ? await itemView(d, who, taskId) : undefined;
  if (taskId && !item) return new Response("No such item in your inbox.", { status: 404 });
  return new Response(page(list, item, say, pending, await lastBrief(d, who)), { headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", "cache-control": "no-store" } });
}

type Pending = { dutyId: string; version: number } | undefined;

export function page(list: ListItem[], v: ItemView | undefined, say: string, pending?: Pending, brief?: Brief): string {
  const li = list.map((x) => `<li>[${esc(x.state)}] ${x.kind === "task" ? `<a href="/inbox/${encodeURIComponent(x.id)}">${esc(x.headline)}</a>` : esc(x.headline)}</li>`).join("");
  let item = "";
  if (v) {
    const can = (a: string) => v.actions.includes(a as never);
    const parts: string[] = [`<h2>${esc(v.headline)}</h2><p>${esc(v.state)} · revision ${v.revision}</p>`];
    for (const s of v.sections) {
      if (s === "approved" && v.approved) parts.push(`<p><b>Approved: ${esc(v.approved.label)}</b></p>`);
      if (s === "figures" && v.figures) {
        parts.push("<h3>The calculation</h3>");
        for (const b of v.figures.bills) parts.push(`<p>${esc(b.supplier)}, ${esc(b.invoice)}: ${esc(b.amount)}, due ${esc(b.due)} [${esc(b.source)}]</p>`);
        for (const o of v.figures.options) parts.push(`<div><p><b>${esc(o.label)}</b>${o.unchecked ? " (NOT CHECKED)" : " (checked)"}${o.submitBy ? `, before ${esc(o.submitBy.slice(0, 16).replace("T", " "))}` : ""}</p><ul>${o.figures.map((f) => `<li>${esc(f.name.replaceAll("_", " "))}: ${esc(f.value)} (${esc(f.how)}; from ${esc(f.sources.join(", "))})</li>`).join("")}</ul></div>`);
      }
      if (s === "reason" && v.reason) {
        parts.push(`<h3>Why</h3><p>${esc(v.reason.text)}</p>`);
        for (const r of v.reason.notOffered) parts.push(`<p>Not offered: ${esc(r.id)} (${esc(r.why)})</p>`);
        for (const f of v.reason.flags) parts.push(`<p>${esc(f)}</p>`);
      }
      if (s === "decision" && v.decision) {
        parts.push(`<h3>${esc(v.decision.question)}</h3>`);
        for (const o of v.decision.options) {
          parts.push(`<p><b>${esc(o.label)}</b>${o.unchecked ? " (NOT CHECKED)" : " (checked)"}</p>`);
          for (const w of o.will ?? []) parts.push(`<p>Approving does this: ${esc(w.say)}</p>${w.text ? `<pre>${esc(w.text)}</pre>` : ""}`);
          if (o.cannot) parts.push(`<p>I can't do this one myself: ${esc(o.cannot)}</p>`);
          const hashes = v.approve?.[o.id];
          if (can("decide")) parts.push(hashes ? form(v.taskId, "approve", { revision: String(v.revision), choice: o.id, hashes: hashes.join(",") }, "Approve") : form(v.taskId, "decide", { revision: String(v.revision), choice: o.id }, o.cannot ? "Note this choice" : "Approve"));
        }
        if (can("decide") && v.decision.options.length) parts.push(form(v.taskId, "decide", { revision: String(v.revision), choice: "none" }, "No"));
      }
      if (s === "draft") parts.push(v.draft ? `<h3>Draft to ${esc(v.draft.recipient)} (not sent)</h3>${can("edit-draft") ? `<form method="post" action="/inbox/${encodeURIComponent(v.taskId)}/edit-draft"><input type="hidden" name="draftId" value="${esc(v.draft.id)}"><textarea name="body" rows="5" cols="60">${esc(v.draft.body)}</textarea><button>Save the draft</button></form>` : `<pre>${esc(v.draft.body)}</pre>`}` : "<p>No draft.</p>");
      if (s === "sources" && v.sources) parts.push(`<h3>Sources</h3><ul>${v.sources.map((x) => `<li>${esc(x.summary)} [${esc(x.id)}]</li>`).join("")}</ul>`);
      if (s === "history") for (const x of doneLines(v)) parts.push(`<p><b>${esc(x)}</b></p>`);
      if (s === "history" && v.history) parts.push(`<h3>History</h3><ol>${v.history.map((x) => `<li>${esc(x.reason)}</li>`).join("")}</ol>`);
    }
    if (pending) parts.push(form(v.taskId, "confirm", { dutyId: pending.dutyId, version: String(pending.version) }, "Yes, apply this change"));
    if (v.duty?.status === "active") {
      const dutyId = v.duty.id;
      if (can("pause")) parts.push(form(v.taskId, "pause", { dutyId }, `Pause ${v.duty.title}`));
      if (can("narrow")) parts.push(`<form method="post" action="/inbox/${encodeURIComponent(v.taskId)}/narrow"><input type="hidden" name="dutyId" value="${esc(dutyId)}"><label>Only bills of at least Rs <input type="number" min="0" name="minAmountPkr" value="${v.duty.minAmountPkr ?? 0}"></label><button>Narrow</button></form>`);
      if (can("disconnect")) for (const s of v.duty.sources ?? []) parts.push(form(v.taskId, "disconnect", { dutyId, source: s }, `Disconnect ${s}`));
    }
    item = `<section>${parts.join("")}</section>`;
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ledger Desk inbox</title></head><body><main><h1>What needs you</h1>${say ? `<p role="status">${esc(say)}</p>` : ""}<ul>${li || "<li>Nothing is running or waiting.</li>"}</ul>${brief ? `<section><h2>Your last brief</h2><p>${esc(brief.text).replace(/\n/g, "<br>")}</p></section>` : ""}${item}</main></body></html>`;
}

const form = (taskId: string, action: string, fields: Record<string, string>, label: string) =>
  `<form method="post" action="/inbox/${encodeURIComponent(taskId)}/${action}">${Object.entries(fields).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join("")}<button>${esc(label)}</button></form>`;
