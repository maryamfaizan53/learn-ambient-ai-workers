// Step 10: the only way an email leaves. It goes from the worker's own address, with its signature added by code, to a
// verified address of its own company (from step 11, an approved reply to a supplier goes the same way). It never goes
// from a person's address and never signs as one. The row is written, with its activity record, before the send; a
// send whose outcome is unknown is never repeated.
import type { TenantDb } from "../db/types.ts";
import { actTx } from "./activity.ts";
import { signatureFor, workerFor, type Introduction } from "./introduction.ts";
import { principalTx, type Principal } from "./principals.ts";
import { SpendingStop, type Meter } from "./spending.ts";

/** The Email Sending binding, as far as it is used. */
export type EmailBinding = { send(m: { from: { email: string; name: string }; to: string; subject: string; text: string; replyTo?: string; headers?: Record<string, string> }): Promise<{ messageId: string }> };
export type Outgoing = { actionKey: string; orgId: string; company: string; to: string; subject: string; text: string; duty: string; taskId: string | null; revision: number | null };
export type SendResult = { status: "sent"; providerId: string } | { status: "failed" | "unknown"; error: string } | { status: "already" } | { status: "refused"; reason: string };
export type SendDeps = { db: TenantDb; binding: EmailBinding; meter: Meter; introduction: Introduction; now(): string };

/** Codes that say the provider did not accept the message. Anything else may have been sent. */
const NOT_SENT = /^E_(VALIDATION|FIELD|TOO_MANY|SENDER|EMAIL_SENDING_NOT_READY|RECIPIENT|ACCOUNT_SUSPENDED|CONTENT|RATE_LIMIT|DAILY_LIMIT|HEADER)/;

/** Text signed by a person, or claiming to be one: the worker never sends it. */
export function signsAsPerson(text: string, p: Principal): boolean {
  const names = [p.accountable.name, ...p.recipients.map((r) => r.split("@")[0])].map((x) => x.replace(/[^\p{L}\p{N} ]/gu, "")).filter(Boolean).join("|");
  const closing = new RegExp(`(^|\\n|[,.!?]\\s*)\\s*(--?\\s*|(kind |best |warm )?regards,?\\s*|sincerely,?\\s*|thanks,?\\s*|yours[\\w ]*,?\\s*|shukriya,?\\s*)(${names})\\s*[.!]?\\s*$`, "iu");
  const alone = new RegExp(`\\n\\s*(${names})\\s*$`, "iu");
  return closing.test(text) || alone.test(text) || new RegExp(`\\b(this is|i am|i'm|main) (${names})\\b`, "iu").test(text);
}

export async function sendAsWorker(d: SendDeps, m: Outgoing): Promise<SendResult> {
  const to = m.to.trim().toLowerCase();
  const p = await d.db.withTenant(m.orgId, principalTx);
  if (!p || p.status !== "on") return { status: "refused", reason: p ? "the worker is switched off" : "no principal" };
  if (d.introduction.status !== "decided") return { status: "refused", reason: "the worker's introduction is a pending design call" };
  if (!p.address) return { status: "refused", reason: "the worker has no address yet" };
  if (!p.recipients.includes(to)) return { status: "refused", reason: "not a verified address of this company" };
  if (!Object.hasOwn(d.introduction.duties, m.duty)) return { status: "refused", reason: "this duty has no name to introduce itself with" };
  if (signsAsPerson(m.text, p)) return { status: "refused", reason: "the text is signed as a person" };
  const body = `${m.text.trimEnd()}\n\n--\n${signatureFor(d.introduction, { company: m.company, person: p.accountable.name, contact: p.accountable.email }, m.duty)}`;
  const at = d.now();
  // Free to verified addresses today, and still metered: a paid send later meets the same limits.
  const room = await d.meter.room({ companyId: m.orgId, duty: m.duty, spendKey: m.taskId, kind: "service", service: "email", maxUsd: 0 });
  if (!room.ok) throw new SpendingStop(room.stop);
  const mine = await d.db.withTenant(m.orgId, async (q) => {
    const r = await q(
      `INSERT INTO worker_emails (org_id, action_key, task_id, revision, from_address, to_address, subject, body, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING RETURNING action_key`,
      [m.actionKey, m.taskId, m.revision, p.address, to, m.subject, body, at],
    );
    if (!r.rows.length) return false;
    await actTx(q, { actionKey: `email:${m.actionKey}`, action: "send-email", duty: m.duty, taskId: m.taskId, revision: m.revision, spendKey: m.taskId, detail: `${m.subject} (to ${to}, from ${p.address})` }, at);
    return true;
  });
  if (!mine) return { status: "already" };
  const settle = (status: "sent" | "failed" | "unknown", providerId: string | null, error: string | null) =>
    d.db.withTenant(m.orgId, async (q) => { await q(`UPDATE worker_emails SET status = $2, provider_id = $3, error = $4 WHERE action_key = $1`, [m.actionKey, status, providerId, error?.slice(0, 300) ?? null]); });
  try {
    const r = await d.binding.send({
      from: { email: p.address, name: `${workerFor(d.introduction, m.duty).name}, AI worker (${m.company})` }, to, subject: m.subject, text: body,
      // "both": the reply comes to the worker, which keeps it and sends her a copy (email-in.ts).
      replyTo: d.introduction.replies_to === "person" ? p.accountable.email : p.address,
      headers: { "Auto-Submitted": "auto-generated" },
    });
    await settle("sent", r.messageId, null);
    return { status: "sent", providerId: r.messageId };
  } catch (e) {
    const code = String((e as { code?: unknown }).code ?? "");
    const status = NOT_SENT.test(code) || e instanceof TypeError ? "failed" : "unknown";
    const error = code || (e as Error).name;
    await settle(status, null, error);
    return { status, error };
  }
}
