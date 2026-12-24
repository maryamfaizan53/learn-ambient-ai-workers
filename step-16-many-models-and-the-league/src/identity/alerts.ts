// Step 10: alerts by email, from the worker's own address. An alert says a decision is waiting and links to the item
// (step 8's text and guard), never a figure, a supplier or a draft. Only what is due now, only for a task's newest revision, and each one once.
import type { Records } from "../records/index.ts";
import { alertText, assertSafeAlert } from "../inbox/whatsapp.ts";
import { sendAsWorker, type SendDeps, type SendResult } from "./email-out.ts";
import { principalOf } from "./principals.ts";

const DAY = 86_400_000;

/** Step 15: she is told by email too when another model takes over a duty. */
const changed = (e: { actionKey: string }) => e.actionKey.startsWith("model-change:");

export async function sendDueAlerts(d: SendDeps & { records: Records }, orgId: string, o: { company: string; link(taskId: string | null): string; outside?: string[]; privateWords?: string[] }): Promise<{ actionKey: string; result: SendResult }[]> {
  if (d.introduction.status !== "decided") return []; // nothing leaves until she says how it introduces itself
  const p = await principalOf(d.db, orgId);
  if (!p?.address || p.status !== "on") return [];
  const now = Date.parse(d.now());
  const out: { actionKey: string; result: SendResult }[] = [];
  for (const e of await d.records.inbox(orgId)) {
    const due = Date.parse(e.deliverAt);
    if ((e.kind !== "notification" && e.kind !== "stopped" && e.kind !== "warning" && !changed(e)) || due > now || due < now - DAY) continue;
    const task = e.taskId ? await d.records.task(orgId, e.taskId) : undefined;
    if (e.kind === "notification" && (!task || task.currentRevision !== e.revision)) continue; // an older revision's alert says something no longer true
    const link = o.link(e.taskId);
    const text = changed(e) ? `Ledger Desk: another model now does part of my work. I took no action. What is open is in your inbox: ${link}` : e.kind === "notification" ? alertText(link) : e.kind === "warning" ? `Ledger Desk: I put a suspicious item aside and did not follow it. No payment was made. The details are in your inbox: ${link}` : `Ledger Desk: I stopped and need you. The reason is in your inbox: ${link}`;
    const drafts = e.taskId ? (await d.records.drafts(orgId, e.taskId)).map((x) => x.body) : [];
    assertSafeAlert(text, { outside: o.outside ?? [], drafts, privateWords: o.privateWords ?? [], link });
    const result = await sendAsWorker(d, { actionKey: e.actionKey, orgId, company: o.company, to: p.accountable.email, subject: changed(e) ? "Another model now does part of my work" : e.kind === "notification" ? "One decision is waiting" : e.kind === "warning" ? "I put a suspicious item aside" : "I stopped and need you", text, duty: task?.duty ?? "watch-bills", taskId: e.taskId, revision: e.revision });
    if (result.status !== "already") out.push({ actionKey: e.actionKey, result });
  }
  return out;
}
