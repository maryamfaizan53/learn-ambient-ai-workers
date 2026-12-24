// Meta signs every WhatsApp webhook POST with the app secret: header X-Hub-Signature-256 = "sha256=<hex>"
// HMAC-SHA256 of the raw body. Checked FIRST, on the raw bytes, before anything is parsed or acted on.
// Meta adds no timestamp, so replays are stopped by handling each message id once (handler.ts).
const enc = new TextEncoder();
export async function metaSignature(appSecret: string, rawBody: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(appSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(rawBody)));
  return "sha256=" + [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function verifyMetaSignature(appSecret: string, header: string | null, rawBody: string): Promise<boolean> {
  if (!appSecret || !header) return false;
  const expected = await metaSignature(appSecret, rawBody);
  const got = header.trim().toLowerCase();
  if (got.length !== expected.length) return false;
  let d = 0;
  for (let i = 0; i < got.length; i++) d |= got.charCodeAt(i) ^ expected.charCodeAt(i);
  return d === 0;
}
