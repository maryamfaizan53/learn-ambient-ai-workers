// Step 6: the morning brief as a scheduled run. It asks the level-0 answer (step 2) as of the tick, inside the duty's
// budget, and puts it in the owner's inbox with an action key for the tick, so a retried run writes it once. A brief
// never notifies the phone; one written during quiet hours waits for their end.
import type { Records } from "../records/index.ts";
import type { DutySpec } from "../duties/schema.ts";
import { deliverAfterQuietHours } from "./quiet-hours.ts";

export type AskBrief = (asOf: string, budget: DutySpec["budget"]) => Promise<{ text: string }>;

export async function runBrief(d: { records: Records; ask: AskBrief }, r: { tenant: string; duty: string; spec: DutySpec; tick: number; missed: number; budget: DutySpec["budget"]; now: number }): Promise<{ written: boolean }> {
  const asOf = new Date(r.now).toISOString(); // a catch-up brief is as of now, and says it is late
  const { text } = await d.ask(asOf, r.budget);
  const late = r.now - r.tick > 15 * 60_000 ? ` (late: due ${new Date(r.tick).toISOString()}${r.missed ? `, standing in for ${r.missed} missed` : ""})` : "";
  // Step 7: what arrived since the last brief and can wait (the rule's "brief" classes) goes in here, never on its own.
  const waiting = (await d.records.briefItems(r.tenant, { waiting: true })).filter((b) => Date.parse(b.arrivedAt) <= r.now);
  const kept = waiting.length ? `\nAlso since the last brief: ${waiting.map((b) => `${b.summary} [${b.sourceId}]`).join("; ")}.` : "";
  const written = await d.records.addInboxEntry(r.tenant, { actionKey: `${r.duty}:${new Date(r.tick).toISOString()}`, taskId: null, revision: null, kind: "brief", text: text + kept + late, deliverAt: deliverAfterQuietHours(asOf, r.spec.quiet_hours, false) });
  // A crash between the two repeats these items in the next brief: once too often, never lost.
  if (written && waiting.length) await d.records.markBriefed(r.tenant, waiting.map((b) => b.eventKey), asOf);
  return { written };
}
