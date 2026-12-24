// Step 8: what a person can do from an item. Each action acts as the person who clicked, in their company, and goes
// through the same checks as from anywhere else: duty changes through src/duties/ (only the duty's owner pauses or
// applies a change; a narrowing is read back and needs her yes), drafts through src/records/. A decision here records
// the choice only, bound to the revision on screen. Step 11: approveItem is the one that acts, on the exact hashes of what
// the screen showed, through src/policy/.
import { confirm, requestChange } from "../duties/duties.ts";
import type { Identity } from "../duties/schema.ts";
import { SOURCES } from "../duties/schema.ts";
import { approve, takeBack } from "../policy/approve.ts";
import { actionsOf } from "../policy/carry-on.ts";
import { ITEM_VIEW } from "./views.ts";
import type { InboxDeps, Viewer } from "./inbox.ts";

export type ActionResult = { ok: true; say: string; pending?: { dutyId: string; version: number; readBack: string } } | { ok: false; say: string };

const identity = (who: Viewer): Identity => ({ orgId: who.companyId, userId: who.userId, role: who.role === "viewer" ? "staff" : who.role });
const allowed = (d: InboxDeps, who: Viewer, a: (typeof ITEM_VIEW)["roles"]["owner"]["actions"][number]) => (d.rules ?? ITEM_VIEW).roles[who.role].actions.includes(a);
const refused = (what: string): ActionResult => ({ ok: false, say: `Not allowed: ${what}. Nothing changed.` });

export async function editDraft(d: InboxDeps, who: Viewer, taskId: string, draftId: string, body: string): Promise<ActionResult> {
  if (!allowed(d, who, "edit-draft")) return refused("only the owner edits a draft");
  const t = await d.records.task(who.companyId, taskId);
  if (!t || t.status !== "open") return refused("that task isn't open");
  const draft = (await d.records.drafts(who.companyId, taskId)).find((x) => x.id === draftId);
  if (!draft || draft.status !== "draft" || draft.revision !== t.currentRevision) return { ok: false, say: "That draft was replaced by a newer revision; open the item again. Nothing changed." };
  if (d.policy && (await actionsOf(d.policy, who.companyId, taskId, t.currentRevision)).some((a) => a.action === "send-supplier-reply")) return { ok: false, say: "You already approved this reply and I acted on it, so it can't be edited. Nothing changed." };
  const text = body.trim();
  if (!text || text.length > 2000) return { ok: false, say: "A draft needs 1 to 2,000 characters. Nothing changed." };
  const ok = await d.records.editDraft(who.companyId, draftId, text, who.userId, d.now());
  return ok ? { ok: true, say: "Draft saved. Nothing was sent." } : { ok: false, say: "That draft can't be edited now. Nothing changed." };
}

/** Pause the item's duty: applies at once for the duty's owner (it makes the duty do less). */
export async function pauseDuty(d: InboxDeps, who: Viewer, dutyId: string): Promise<ActionResult> {
  if (!allowed(d, who, "pause")) return refused("only the duty's owner pauses it");
  const r = await requestChange(d.duties, identity(who), { op: "pause", duty_id: dutyId, fields: {}, unmapped: [] }, "Pause (from the inbox)");
  return r.ok ? { ok: true, say: r.readBack } : { ok: false, say: r.reason };
}

/** Narrow the duty: a higher amount, or fewer senders. Read back first; it applies only on her yes (confirmChange). */
export async function narrowDuty(d: InboxDeps, who: Viewer, dutyId: string, narrow: { min_amount_pkr?: number; from_domains?: string[] }): Promise<ActionResult> {
  if (!allowed(d, who, "narrow")) return refused("only the duty's owner narrows it");
  const duty = await d.duties.get(who.companyId, dutyId);
  if (!duty) return refused("no such duty");
  const s = duty.spec.scope;
  if (narrow.min_amount_pkr !== undefined && narrow.min_amount_pkr < (s.min_amount_pkr ?? 0)) return { ok: false, say: "That widens the duty, it doesn't narrow it. Nothing changed." };
  if (narrow.from_domains && !(s.from_domains.includes("*") || narrow.from_domains.every((x) => s.from_domains.includes(x)))) return { ok: false, say: "That adds senders, it doesn't narrow the duty. Nothing changed." };
  const r = await requestChange(d.duties, identity(who), { op: "change", duty_id: dutyId, fields: { scope: { ...s, ...narrow } }, unmapped: [] }, "Narrow (from the inbox)");
  return pendingOrRefused(r);
}

/** Disconnect one source from the duty: it stops reading it. Read back first; applies on her yes. */
export async function disconnectSource(d: InboxDeps, who: Viewer, dutyId: string, source: (typeof SOURCES)[number]): Promise<ActionResult> {
  if (!allowed(d, who, "disconnect")) return refused("only the duty's owner disconnects a source");
  const duty = await d.duties.get(who.companyId, dutyId);
  if (!duty) return refused("no such duty");
  if (!duty.spec.sources.includes(source)) return { ok: false, say: `${source} isn't connected to this duty. Nothing changed.` };
  const sources = duty.spec.sources.filter((x) => x !== source);
  if (!sources.length) return { ok: false, say: "A duty needs at least one source; pause it instead. Nothing changed." };
  const r = await requestChange(d.duties, identity(who), { op: "change", duty_id: dutyId, fields: { sources }, unmapped: [] }, `Disconnect ${source} (from the inbox)`);
  return pendingOrRefused(r);
}

/** Her yes to a read-back shown in the inbox: the same confirm as everywhere, by her verified identity. */
export async function confirmChange(d: InboxDeps, who: Viewer, dutyId: string, version: number): Promise<ActionResult> {
  const r = await confirm(d.duties, identity(who), dutyId, version, "haan");
  return r.ok ? { ok: true, say: r.readBack } : { ok: false, say: r.reason };
}

/** The decision on the revision she is looking at. Records the choice and the review time; pays and sends nothing. */
export async function decide(d: InboxDeps, who: Viewer, taskId: string, revision: number, choice: string): Promise<ActionResult & { reviewMs?: number }> {
  if (!allowed(d, who, "decide")) return refused("only the owner decides");
  const t = await d.records.task(who.companyId, taskId);
  if (!t || t.status !== "open") return refused("that task isn't open");
  if (t.currentRevision !== revision) return { ok: false, say: `The options changed (now revision ${t.currentRevision}); open the item again. Nothing changed.` };
  const ids = (t.latest.options as { id: string }[]).map((o) => o.id);
  if (choice !== "none" && !ids.includes(choice)) return { ok: false, say: "That isn't one of this revision's options. Nothing changed." };
  const r = await d.records.decideReview(who.companyId, who.userId, taskId, revision, choice, d.now());
  if (!r) return { ok: false, say: "Open the item before deciding. Nothing changed." };
  if (choice === "none" && d.policy) {
    await takeBack(d.policy, who, taskId);
    // What already happened stays true, and she is told so.
    if ((await actionsOf(d.policy, who.companyId, taskId, revision)).length) return { ok: false, say: "I had already acted on your approval; the item says what was done. Nothing more will be done." };
  }
  return { ok: true, say: choice === "none" ? "Noted: none of the options. Nothing was paid or sent." : `Noted: ${choice}. Nothing was paid or sent.`, ...(r.reviewMs !== null ? { reviewMs: r.reviewMs } : {}) };
}

/**
 * Step 11: her Approve on exactly what the screen showed. `hashes` come from that screen; code prepares it all again and
 * compares. Says done only for what has a receipt.
 */
export async function approveItem(d: InboxDeps, who: Viewer, taskId: string, revision: number, choice: string, hashes: string[]): Promise<ActionResult> {
  if (!allowed(d, who, "decide")) return refused("only the owner approves");
  if (!d.policy) return { ok: false, say: "I can't act for this company yet: it has no key for actions. Nothing was done." };
  const r = await approve(d.policy, who, { taskId, revision, option: choice, hashes });
  if (!r.ok) return { ok: false, say: `Not approved: ${r.reason}. Nothing was done.` };
  await d.records.decideReview(who.companyId, who.userId, taskId, revision, choice, d.now());
  const name = (a: string) => (a === "send-supplier-reply" ? "Send the reply" : a === "change-payment-run" ? "Change the payment run" : "Send the payment advice");
  const say = r.steps.map((s) => (s.outcome.ok ? `Done: ${s.say || name(s.action)}. Receipt ${s.outcome.receipt.receipt_id}.` : `Not confirmed: ${s.say || name(s.action)}: ${s.outcome.reason}.`)).join("\n");
  return r.steps.every((s) => s.outcome.ok) ? { ok: true, say } : { ok: false, say };
}

function pendingOrRefused(r: Awaited<ReturnType<typeof requestChange>>): ActionResult {
  if (!r.ok) return { ok: false, say: r.reason };
  if (r.kind === "pending") return { ok: true, say: `${r.readBack}\nSay yes to apply it.`, pending: { dutyId: r.dutyId, version: r.version, readBack: r.readBack } };
  return { ok: true, say: r.readBack };
}
