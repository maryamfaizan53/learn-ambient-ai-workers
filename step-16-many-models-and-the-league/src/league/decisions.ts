// Step 16: what was decided about each route, as data in evals/league/decisions.yaml. A route in evals/routes.yaml must be
// the one the last decision left there, so a model can't take work by an edit nobody can explain. A restore needs no
// league: one critical error in live use brings the old model back and ends the new one's testing.
import { z } from "zod";
import { Provider } from "../models/catalog.ts";
import type { ModelRef } from "../models/port.ts";

const Ref = z.strictObject({ provider: Provider, modelId: z.string().min(1) });
export const LeagueDecision = z.strictObject({
  duty: z.string(), date: z.iso.date(), decision: z.enum(["promote", "keep", "restore"]),
  from: Ref, to: Ref,
  evidence: z.string().min(1), // the league table, or the record of the live error
  why: z.string().min(1),
  /** Set by a restore: this model is not tried again until I open it. */
  testing_stopped: Ref.optional(),
});
export type LeagueDecision = z.infer<typeof LeagueDecision>;
export const Decisions = z.strictObject({ start: z.record(z.string(), Ref), decisions: z.array(LeagueDecision) });
export type Decisions = z.infer<typeof Decisions>;

const same = (a: ModelRef, b: ModelRef) => a.provider === b.provider && a.modelId === b.modelId;
export const incumbentOf = (d: Decisions, duty: string): ModelRef | undefined => d.decisions.filter((x) => x.duty === duty).at(-1)?.to ?? d.start[duty];
export const testingStopped = (d: Decisions, duty: string, ref: ModelRef) => d.decisions.some((x) => x.duty === duty && x.testing_stopped && same(x.testing_stopped, ref));

/** A critical error in live use: the model before the last promotion comes back, and the one that erred is stopped. */
export function restore(d: Decisions, duty: string, error: { what: string; evidence: string; date: string }): LeagueDecision {
  const last = d.decisions.filter((x) => x.duty === duty && x.decision !== "keep").at(-1);
  if (!last || last.decision !== "promote") throw new Error(`${duty} has no earlier approved model to go back to: stop the duty instead`);
  return { duty, date: error.date, decision: "restore", from: last.to, to: last.from, evidence: error.evidence, why: `a critical error in live use: ${error.what}`, testing_stopped: last.to };
}
