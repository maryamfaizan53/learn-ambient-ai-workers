// The founder's "a" (17 Dec 2026): where an AI app can't show the owner a yes/no form (Claude.ai), confirm_udhaar
// gives a signed link for that one entry. The owner opens it in a browser, signs in, sees the entry and presses
// Haan or Nahi. The model can't press it: it needs the owner's own sign-in in a browser, not the AI app's token.
// Checks on every open and every answer, in order: signature -> expiry -> action is confirm_udhaar -> signed-in
// person is the link's person -> that person's role in the link's company allows confirm_udhaar NOW -> the entry is
// still waiting (and, to answer, the link is used once). The company comes from the signed link, never from input.
import { may } from "../auth/roles.ts";
import type { Authority } from "../dsor/authority.ts";
import type { SessionSource } from "../tenant/tenant.ts";
import { readApprovalToken, type LinkClaims } from "./links.ts";

export const ENTRY_LINK_TTL_SECONDS = 24 * 3600;

type Ctx = { companyId: string; userId: string };
export type EntryLinkDeps = {
  secret: string;
  sessions: SessionSource;
  authority: Authority;
  pending(ctx: Ctx): Promise<{ proposalId: string; question: string }[]>;
  confirm(ctx: Ctx, proposalId: string, answer: "yes" | "no"): Promise<{ status: string }>;
  useOnce(companyId: string, nonce: string): Promise<boolean>;
  audit(ctx: Ctx, detail: Record<string, string>): Promise<void>;
  now?: () => number;
};

export type EntryView =
  | { kind: "sign_in" }
  | { kind: "ask"; question: string }
  | { kind: "done"; posted: boolean }
  | { kind: "refused"; status: number; reason: string };

/** Whether a token is an entry link (so the /approve route sends it here, not to the month-end close). */
export async function isEntryLink(secret: string, token: string, now = Date.now()): Promise<boolean> {
  const r = await readApprovalToken(secret, token, now);
  return r.ok && r.claims.action === "confirm_udhaar";
}

async function check(deps: EntryLinkDeps, req: Request, token: string): Promise<{ ok: true; claims: LinkClaims; ctx: Ctx; question: string } | { ok: false; view: EntryView }> {
  const read = await readApprovalToken(deps.secret, token, deps.now?.() ?? Date.now());
  if (!read.ok) return { ok: false, view: { kind: "refused", status: 403, reason: read.reason } };
  const { claims } = read;
  if (claims.action !== "confirm_udhaar") return { ok: false, view: { kind: "refused", status: 403, reason: "not an entry link" } };
  const s = await deps.sessions.verify(req);
  if (!s) return { ok: false, view: { kind: "sign_in" } };
  if (s.userId !== claims.userId) return { ok: false, view: { kind: "refused", status: 403, reason: "this link is for another person" } };
  const role = await deps.authority.roleOf(claims.companyId, s.userId); // fresh from the database, now
  if (!may(role, "confirm_udhaar")) return { ok: false, view: { kind: "refused", status: 403, reason: "only the shop's owner can answer this" } };
  const ctx = { companyId: claims.companyId, userId: s.userId };
  const waiting = (await deps.pending(ctx)).find((p) => p.proposalId === claims.ref);
  if (!waiting) return { ok: false, view: { kind: "refused", status: 409, reason: "this entry is not waiting any more (already answered)" } };
  return { ok: true, claims, ctx, question: waiting.question };
}

/** GET: opening the link changes nothing (link previewers open links too). */
export async function showEntryLink(deps: EntryLinkDeps, req: Request, token: string): Promise<EntryView> {
  const c = await check(deps, req, token);
  return c.ok ? { kind: "ask", question: c.question } : c.view;
}

/** POST: the owner's own answer, once. */
export async function answerEntryLink(deps: EntryLinkDeps, req: Request, token: string, answer: string): Promise<EntryView> {
  if (answer !== "yes" && answer !== "no") return { kind: "refused", status: 400, reason: "answer must be Haan or Nahi" };
  const c = await check(deps, req, token);
  if (!c.ok) return c.view;
  if (!(await deps.useOnce(c.claims.companyId, c.claims.nonce))) return { kind: "refused", status: 409, reason: "this link was already used" };
  const r = await deps.confirm(c.ctx, c.claims.ref, answer);
  await deps.audit(c.ctx, { action: "confirm_udhaar", via: "entry_link", ref: c.claims.ref, answer, result: r.status });
  return { kind: "done", posted: r.status === "posted" };
}

const STYLE = `body{font-family:system-ui,sans-serif;max-width:26rem;margin:3rem auto;padding:0 1rem;color:#1d1d1f}
h1{font-size:1.3rem}label{display:block;margin:.8rem 0 .2rem}input{width:100%;padding:.5rem;font-size:1rem;box-sizing:border-box}
button{margin-top:1rem;padding:.6rem 1.2rem;font-size:1.1rem;margin-right:.5rem}.q{font-size:1.15rem;padding:.8rem;border:1px solid #ccc;border-radius:6px}
.err{color:#b00020;min-height:1.2rem}`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The page for a view. Text from the books is escaped; the token travels only in this page's own form actions. */
export function entryLinkPage(view: EntryView, token: string): Response {
  const action = `/approve?t=${encodeURIComponent(token)}`;
  let body = "";
  let script = "";
  let status = 200;
  if (view.kind === "sign_in") {
    body = `<h1>Ledger Desk</h1><p>Ek entry aap ki "haan" ka intezar kar rahi hai. Pehle sign in karein.</p>
<form id="f"><label for="email">Email</label><input id="email" type="email" autocomplete="username" required>
<label for="password">Password</label><input id="password" type="password" autocomplete="current-password" required>
<button type="submit">Sign in</button></form><p id="err" class="err" role="alert"></p>`;
    script = `document.getElementById("f").addEventListener("submit",async(e)=>{e.preventDefault();try{
const r=await fetch("/api/auth/sign-in/email",{method:"POST",credentials:"include",headers:{"content-type":"application/json"},
body:JSON.stringify({email:document.getElementById("email").value,password:document.getElementById("password").value})});
if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.message||"Sign in nahi ho saka");}location.reload();}
catch(err){document.getElementById("err").textContent=err.message}});`;
  } else if (view.kind === "ask") {
    body = `<h1>Ye entry sahi hai?</h1><p class="q">${esc(view.question)}</p>
<form method="post" action="${esc(action)}"><button name="answer" value="yes">Haan</button><button name="answer" value="no">Nahi</button></form>`;
  } else if (view.kind === "done") {
    body = view.posted ? `<h1>Shukriya</h1><p>Entry record ho gayi.</p>` : `<h1>Theek hai</h1><p>Entry record nahi ki gayi.</p>`;
  } else {
    status = view.status;
    body = `<h1>Nahi ho saka</h1><p>${esc(view.reason)}</p>`;
  }
  const html = `<!doctype html><html lang="ur"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ledger Desk</title><style>${STYLE}</style></head><body>${body}${script ? `<script>${script}</script>` : ""}</body></html>`;
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-frame-options": "DENY",
      "content-security-policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      "referrer-policy": "no-referrer",
    },
  });
}
