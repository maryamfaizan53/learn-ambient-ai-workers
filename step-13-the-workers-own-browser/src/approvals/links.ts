// Signed approval links (step 20). An approval never comes from a chat reply: the owner opens a link,
// is signed in, and presses a button. The link is bound to one company, one person, one action and one
// thing (e.g. a close's Workflow instance), and it expires. On use we still re-check, in order:
// signature -> expiry -> signed-in person is the named person -> session's company is the link's company
// -> that person's role allows the action NOW -> used once.
import { may, type Action } from "../auth/roles.ts";
import type { Authority } from "../dsor/authority.ts";
import type { SessionSource } from "../tenant/tenant.ts";

const enc = new TextEncoder();
const b64url = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s: string) => atob(s.replace(/-/g, "+").replace(/_/g, "/"));

async function hmacHex(secret: string, data: string) {
  if (!secret || secret.length < 32) throw new Error("approval link secret must be at least 32 characters");
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export type LinkClaims = { companyId: string; userId: string; action: Action; ref: string; exp: number; nonce: string };

export async function mintApprovalToken(secret: string, c: Omit<LinkClaims, "nonce" | "exp">, ttlSeconds: number, nowMs = Date.now()) {
  const claims: LinkClaims = { ...c, exp: Math.floor(nowMs / 1000) + ttlSeconds, nonce: crypto.randomUUID() };
  const body = b64url(JSON.stringify(claims));
  return `${body}.${await hmacHex(secret, body)}`;
}

export async function readApprovalToken(secret: string, token: string, nowMs = Date.now()): Promise<{ ok: true; claims: LinkClaims } | { ok: false; reason: string }> {
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return { ok: false, reason: "malformed" };
  if (!same(await hmacHex(secret, body), sig)) return { ok: false, reason: "bad signature" };
  let claims: LinkClaims;
  try { claims = JSON.parse(unb64url(body)); } catch { return { ok: false, reason: "malformed" }; }
  if (!(claims.exp > nowMs / 1000)) return { ok: false, reason: "expired" };
  return { ok: true, claims };
}

export type UseLinkDeps = {
  secret: string;
  sessions: SessionSource;
  authority: Authority;
  /** Marks the link's nonce used; returns false if it was already used. */
  useOnce(companyId: string, nonce: string): Promise<boolean>;
  /** Carries out the approval (e.g. sends the owner-check event to the waiting Workflow). */
  approve(claims: LinkClaims): Promise<void>;
  now?: () => number;
};

export async function useApprovalLink(deps: UseLinkDeps, req: Request, token: string): Promise<{ status: number; reason: string }> {
  const read = await readApprovalToken(deps.secret, token, deps.now?.() ?? Date.now());
  if (!read.ok) return { status: 403, reason: read.reason };
  const { claims } = read;
  const s = await deps.sessions.verify(req);
  if (!s) return { status: 401, reason: "sign in first" };
  if (s.userId !== claims.userId) return { status: 403, reason: "this link is for another person" };
  if (s.activeCompanyId !== claims.companyId) return { status: 403, reason: "this link is for another company" };
  const role = await deps.authority.roleOf(claims.companyId, s.userId); // authority at the moment of use
  if (!may(role, claims.action)) return { status: 403, reason: "not allowed now" };
  if (!(await deps.useOnce(claims.companyId, claims.nonce))) return { status: 409, reason: "already used" };
  await deps.approve(claims);
  return { status: 200, reason: "approved" };
}
