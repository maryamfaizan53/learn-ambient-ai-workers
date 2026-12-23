// Sealed requestState (step 23). When a tool asks the person to confirm, the state it hands the client is
// sealed with HMAC and bound to: company, person, tool, the exact arguments, and an expiry. A replay by
// another person, for another company, with changed arguments, or after expiry, is refused.
const enc = new TextEncoder();
const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

async function mac(key: string, data: string) {
  if (!key || key.length < 32) throw new Error("seal key must be at least 32 characters");
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const canonical = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));

export type SealBinding = { companyId: string; userId: string; tool: string; args: unknown };

export async function seal(key: string, b: SealBinding, ttlSeconds: number, nowMs = Date.now()) {
  const body = b64(canonical({ c: b.companyId, u: b.userId, t: b.tool, a: b.args, exp: Math.floor(nowMs / 1000) + ttlSeconds }));
  return `${body}.${await mac(key, body)}`;
}

export async function unseal(key: string, state: string, b: SealBinding, nowMs = Date.now()): Promise<{ ok: true } | { ok: false; reason: string }> {
  const [body, sig, extra] = String(state).split(".");
  if (!body || !sig || extra !== undefined) return { ok: false, reason: "malformed" };
  const want = await mac(key, body);
  if (want.length !== sig.length) return { ok: false, reason: "bad seal" };
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  if (d !== 0) return { ok: false, reason: "bad seal" };
  const s = JSON.parse(unb64(body));
  if (!(s.exp > nowMs / 1000)) return { ok: false, reason: "expired" };
  if (s.c !== b.companyId) return { ok: false, reason: "another company" };
  if (s.u !== b.userId) return { ok: false, reason: "another person" };
  if (s.t !== b.tool) return { ok: false, reason: "another tool" };
  if (canonical(s.a) !== canonical(b.args)) return { ok: false, reason: "changed arguments" };
  return { ok: true };
}
