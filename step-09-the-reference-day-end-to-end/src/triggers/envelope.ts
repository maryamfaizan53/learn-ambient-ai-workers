// Step 6: the envelope every event travels in, from the sources Worker through the queue to the worker. The tenant is
// in the envelope, signed by the producer with a key only the two Workers hold (EVENTS_SIGNING_KEY, a secret), and the
// consumer re-checks the signature and that the tenant is a company it serves before it touches any data.
import { z } from "zod";

export const Envelope = z.strictObject({
  v: z.literal(1),
  tenant: z.string().regex(/^[a-z0-9-]{3,64}$/),
  duty: z.string().regex(/^[a-z0-9-]{3,64}$/).nullable(), // null: route by kind to the duties that watch it
  source_event_id: z.string().min(1).max(512),
  kind: z.enum(["message", "bank_row", "document_change", "calendar_change"]),
  arrived_at: z.string().datetime({ offset: true }),
  request_id: z.string().min(8).max(64),
  item: z.record(z.string(), z.unknown()),
  sig: z.string().regex(/^[0-9a-f]{64}$/),
});
export type Envelope = z.infer<typeof Envelope>;
export type Unsigned = Omit<Envelope, "sig">;

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
/** The signed bytes: every field but the signature, in a fixed order. */
const signedText = (e: Unsigned) => JSON.stringify([e.v, e.tenant, e.duty, e.source_event_id, e.kind, e.arrived_at, e.request_id, e.item]);

async function hmac(key: string, text: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(text)));
}

export async function sign(e: Unsigned, key: string): Promise<Envelope> {
  if (key.length < 32) throw new Error("EVENTS_SIGNING_KEY is too short");
  return { ...e, sig: await hmac(key, signedText(e)) };
}

/** Parses and checks one queue message. The tenant must be signed and must be a company this worker serves. */
export async function open(body: unknown, key: string, isTenant: (t: string) => boolean | Promise<boolean>): Promise<{ ok: true; envelope: Envelope } | { ok: false; reason: string }> {
  const p = Envelope.safeParse(body);
  if (!p.success) return { ok: false, reason: "not an envelope" };
  const { sig, ...rest } = p.data;
  const want = await hmac(key, signedText(rest));
  let diff = want.length ^ sig.length;
  for (let i = 0; i < Math.min(want.length, sig.length); i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff !== 0) return { ok: false, reason: "bad signature" };
  if (!(await isTenant(p.data.tenant))) return { ok: false, reason: "not a company this worker serves" };
  // The tenant inside the item, if any, must agree with the envelope's.
  const inner = p.data.item.tenant;
  if (inner !== undefined && inner !== p.data.tenant) return { ok: false, reason: "the item names another tenant" };
  return { ok: true, envelope: p.data };
}
