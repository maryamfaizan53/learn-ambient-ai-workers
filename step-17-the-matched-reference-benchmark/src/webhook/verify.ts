// Signed web events (simulated wallet webhook): HMAC-SHA256 over "<timestamp>.<body>", compared in constant
// time, with a 5-minute window so an old request can't be replayed. Checked FIRST, before anything acts.
// The event id is then accepted once (src/events/accept-once.ts); the shop comes from our own mapping of the
// sender's account, never from the body alone (step 20).
const enc = new TextEncoder();
const WINDOW_S = 300;

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const sign = (secret: string, timestamp: string, body: string) => hmac(secret, `${timestamp}.${body}`);

function sameHex(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyWebhook(
  secret: string,
  headers: { timestamp: string | null; signature: string | null },
  body: string,
  nowMs = Date.now(),
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!headers.timestamp || !headers.signature) return { ok: false, reason: "unsigned" };
  const ts = Number(headers.timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowMs / 1000 - ts) > WINDOW_S) return { ok: false, reason: "stale" };
  const expected = await sign(secret, headers.timestamp, body);
  return sameHex(expected, headers.signature.toLowerCase()) ? { ok: true } : { ok: false, reason: "bad signature" };
}
