// Step 10: mail to the worker's own address becomes an event on the queue, like any other. The company comes from the
// address the mail was delivered to (the envelope recipient), never from its text or its headers. The event is signed
// here, deduplicated by Message-ID in intake, and what it says stays data. My design call: the message is kept in the
// worker's record, and a verified sender's message is also forwarded to the person who answers for the worker.
import PostalMime from "postal-mime";
import { sign, type Envelope } from "../triggers/envelope.ts";
import type { TenantDb } from "../db/types.ts";
import type { Introduction } from "./introduction.ts";
import type { Principal } from "./principals.ts";
import { keepReceived, markCopied } from "./received.ts";

/** What Email Routing hands the Worker's email() handler (the fields used here). */
export type InboundMessage = { from: string; to: string; raw: ReadableStream | ArrayBuffer | string; rawSize: number; setReject(reason: string): void; /** Sends it on, unchanged, to an address verified in Email Routing. */ forward(to: string): Promise<unknown> };
export type InboundDeps = {
  db: TenantDb;
  introduction: Pick<Introduction, "replies_to">;
  /** Worker address -> company. The company's own principal must confirm the address. */
  routes: Record<string, string>;
  principalOf(tenant: string): Promise<Principal | undefined>;
  publish(e: Envelope): Promise<void>;
  signingKey: string;
  now(): string;
};
export type InboundResult = { ok: true; tenant: string; messageId: string; verified: boolean; copied: boolean; copyFailed?: string } | { ok: false; reason: string };

const MAX_BYTES = 1024 * 1024;
const MAX_TEXT = 20_000;

async function sha(text: string): Promise<string> {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const oneLine = (s: string, max: number) => s.replace(/[\p{Cc}\s]+/gu, " ").trim().slice(0, max);

/** DMARC passed, by Cloudflare's own check: only the first Authentication-Results field, and only if Cloudflare wrote it. */
export function dmarcPassed(headers: { key: string; value: string }[]): boolean {
  const first = headers.find((h) => h.key.toLowerCase() === "authentication-results")?.value ?? "";
  return /^\s*mx\.cloudflare\.net\s*;/i.test(first) && /;\s*dmarc=pass\b/i.test(first);
}

export async function receiveEmail(m: InboundMessage, d: InboundDeps): Promise<InboundResult> {
  const refuse = (reason: string): InboundResult => (m.setReject(reason), { ok: false, reason });
  const to = m.to.trim().toLowerCase();
  const tenant = Object.hasOwn(d.routes, to) ? d.routes[to] : undefined;
  if (!tenant) return refuse("no such address");
  const p = await d.principalOf(tenant);
  if (p?.address !== to) return refuse("no such address"); // the route and the principal must agree
  if (m.rawSize > MAX_BYTES) return refuse("the message is too large");
  const raw = typeof m.raw === "string" ? m.raw : await new Response(m.raw).text();
  const mail = await PostalMime.parse(raw);
  const header = (k: string) => mail.headers.find((h) => h.key.toLowerCase() === k)?.value ?? "";
  // An auto-reply or a bounce would answer the worker's own mail for ever; it is dropped, and never answered.
  if (!m.from.trim() || /^auto-replied/i.test(header("auto-submitted"))) return { ok: false, reason: "an automatic reply or a bounce" };
  const given = mail.messageId?.trim() ?? "";
  const messageId = /^<[^<>\s]+@[^<>\s]+>$/.test(given) ? given : `<${(await sha(raw)).slice(0, 32)}@no-message-id.invalid>`;
  const verified = dmarcPassed(mail.headers);
  const address = mail.from && "address" in mail.from ? mail.from.address?.toLowerCase() : undefined;
  const text = (mail.text ?? (mail.html ?? "").replace(/<(style|script)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).slice(0, MAX_TEXT);
  const at = d.now(); // when it arrived here, never the date the sender wrote
  const item = {
    source_id: `email-${(await sha(`${tenant}\n${messageId.toLowerCase()}`)).slice(0, 16)}`,
    message_id: messageId,
    at,
    summary: `Email${address ? ` from ${address}` : ""}${verified ? "" : " (sender not verified)"}: ${oneLine(mail.subject ?? "", 200) || "no subject"}`,
    content: text,
    // Only a verified sender is treated as a sender: the rules that trust a supplier's domain never see a forged one.
    ...(verified && address ? { from: address } : {}),
  };
  const subject = oneLine(mail.subject ?? "", 200);
  const uncopied = await keepReceived(d.db, tenant, { sourceId: item.source_id, messageId, from: address ?? null, verified, subject, body: text, at });
  await d.publish(await sign({ v: 1, tenant, duty: null, source_event_id: messageId, kind: "message", arrived_at: at, request_id: crypto.randomUUID(), item }, d.signingKey));
  // Her copy, once. A forged sender's mail is never passed on to her with our name on the way, and her own never comes back.
  if (!uncopied || !verified || !address || p.recipients.includes(address) || d.introduction.replies_to === "worker") return { ok: true, tenant, messageId, verified, copied: false };
  try {
    await m.forward(p.accountable.email);
  } catch (e) {
    // The message is safe in the record and on the queue; the row without copied_at says her copy didn't go.
    return { ok: true, tenant, messageId, verified, copied: false, copyFailed: e instanceof Error ? e.name : "error" };
  }
  await markCopied(d.db, tenant, messageId, at);
  return { ok: true, tenant, messageId, verified, copied: true };
}
