// Step 6: the morning brief as a scheduled run. It asks the level-0 answer (step 2) as of the tick, inside the duty's
// budget, and puts it in the owner's inbox with an action key for the tick, so a retried run writes it once. A brief
// never notifies the phone; one written during quiet hours waits for their end.
import type { Records } from "../records/index.ts";
import { SpendingStop } from "../identity/spending.ts";
import { stoppedEntry } from "../identity/stopped.ts";
import type { DutySpec } from "../duties/schema.ts";
import type { AllowanceStop } from "../allowance/allowance.ts";
import { deliverAfterQuietHours } from "./quiet-hours.ts";

export type AskBrief = (asOf: string, budget: DutySpec["budget"], about?: { spendKey: string; check?: string }) => Promise<{ text: string }>;

export async function runBrief(d: { records: Records; ask: AskBrief; ended?: (now: string) => Promise<string | undefined>; /** Step 18: the brief's own check, and what waits because the month's are used up. */ allowance?: { take: (key: string, now: string) => Promise<AllowanceStop | undefined>; deferred: () => Promise<string | undefined> }; /** Step 12: what was put aside since the last brief, and what I can no longer read. */ safety?: (since: string | undefined, now: string) => Promise<string | undefined> }, r: { tenant: string; duty: string; spec: DutySpec; tick: number; missed: number; budget: DutySpec["budget"]; now: number }): Promise<{ written: boolean }> {
  const asOf = new Date(r.now).toISOString(); // a catch-up brief is as of now, and says it is late
  const by = { duty: r.duty, spendKey: `${r.duty}@${new Date(r.tick).toISOString()}` };
  let text: string;
  const used = await d.allowance?.take(by.spendKey, asOf);
  try {
    // At the limit the brief still comes: what code kept for it, what waits for her and what I put off need no model.
    if (used) text = "Morning brief, without today's summary: this month's checks are used up, so I asked no model.";
    else ({ text } = await d.ask(asOf, r.budget, { spendKey: by.spendKey, check: by.spendKey }));
  } catch (e) {
    if (!(e instanceof SpendingStop)) throw e;
    // Step 10: no brief on a guess. What was kept for it stays kept, and the next brief has it.
    await d.records.stopWork(r.tenant, { duty: r.duty, spendKey: by.spendKey, at: asOf, why: e.message, entry: stoppedEntry(e.stop, "your morning brief", asOf) });
    return { written: false };
  }
  const late = r.now - r.tick > 15 * 60_000 ? ` (late: due ${new Date(r.tick).toISOString()}${r.missed ? `, standing in for ${r.missed} missed` : ""})` : "";
  // Step 7: what arrived since the last brief and can wait (the rule's "brief" classes) goes in here, never on its own.
  const waiting = (await d.records.briefItems(r.tenant, { waiting: true })).filter((b) => Date.parse(b.arrivedAt) <= r.now);
  const kept = waiting.length ? `\nAlso since the last brief: ${waiting.map((b) => `${b.summary} [${b.sourceId}]`).join("; ")}.` : "";
  // Step 9: on a duty she set to "brief only", what waits for her decision is said here, never as an alert.
  const quiet = new Map((await d.records.inbox(r.tenant)).filter((e) => e.kind === "brief" && e.taskId).map((e) => [e.taskId!, e.revision]));
  const decided = new Set((await d.records.reviews(r.tenant)).filter((x) => x.decidedAt).map((x) => `${x.taskId}#${x.revision}`));
  const open = quiet.size ? (await d.records.openTasks(r.tenant)).filter((t) => quiet.get(t.id) === t.currentRevision && !decided.has(`${t.id}#${t.currentRevision}`)) : [];
  const toDecide = open.length ? `\nWaiting for your decision: ${open.map((t) => t.title).join("; ")}.` : "";
  const again = await d.ended?.(asOf); // step 9: what she told the worker and must confirm again
  const last = (await d.records.inbox(r.tenant)).filter((e) => e.kind === "brief" && e.actionKey.startsWith(`${r.duty}:`)).map((e) => e.actionKey.slice(r.duty.length + 1)).filter((t) => Date.parse(t) < r.tick).sort().at(-1);
  const safety = await d.safety?.(last, asOf);
  const deferred = await d.allowance?.deferred();
  const written = await d.records.addInboxEntry(r.tenant, { actionKey: `${r.duty}:${new Date(r.tick).toISOString()}`, taskId: null, revision: null, kind: "brief", text: text + kept + toDecide + (deferred ? `\n${deferred}` : "") + (safety ? `\n${safety}` : "") + (again ? `\n${again}` : "") + late, deliverAt: deliverAfterQuietHours(asOf, r.spec.quiet_hours, false) }, by);
  // A crash between the two repeats these items in the next brief: once too often, never lost.
  if (written && waiting.length) await d.records.markBriefed(r.tenant, waiting.map((b) => b.eventKey), asOf);
  return { written };
}
