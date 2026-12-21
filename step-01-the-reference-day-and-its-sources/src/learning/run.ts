// Steps 43 and 44: one weekly learning run for one shop, in order:
//   stop rules (budget, three empty runs) -> Dream and the gate -> a new name-rules candidate if the rules changed
//   -> the canary check (automatic rollback when worse) -> the run and its cost recorded.
import type { TenantContext } from "../dsor/types.ts";
import { weeklyLearning, type Complete, type LearningStore } from "./learning.ts";
import { mayDream, type ReleaseStore } from "./release.ts";

/** Approximate model prices in US dollars per million tokens (input, output). Check Groq's price page; a guess is "unknown". */
export const PRICES: Record<string, [number, number]> = {
  "llama-3.1-8b-instant": [0.05, 0.08],
  "llama-3.3-70b-versatile": [0.59, 0.79],
  "openai/gpt-oss-20b": [0.075, 0.3],
  "openai/gpt-oss-120b": [0.15, 0.6],
};

export type MeteredComplete = (model: string, system: string, user: string) => Promise<{ text: string; inputTokens: number; outputTokens: number }>;

export async function learningRun(
  ctx: TenantContext,
  deps: { learning: LearningStore; releases: ReleaseStore; complete: MeteredComplete },
  models: { proposer: string; worker: string; judge: string },
  day: string,
) {
  const runs = await deps.releases.runs(ctx);
  const may = mayDream(runs, day.slice(0, 7));
  if (!may.ok) {
    await deps.releases.recordRun(ctx, { day, proposed: 0, passed: 0, costUsd: 0, stopped: may.reason });
    return { stopped: may.reason };
  }
  let cost = 0;
  const complete: Complete = async (model, system, user) => {
    const r = await deps.complete(model, system, user);
    const [i, o] = PRICES[model] ?? [1, 1]; // an unknown model is priced high on purpose, so the budget stops early
    cost += (r.inputTokens * i + r.outputTokens * o) / 1_000_000;
    return r.text;
  };
  const now = new Date(`${day}T00:00:00Z`);
  const learned = await weeklyLearning(ctx, deps.learning, complete, models, now);
  const passed = learned.gated.filter((g) => g.verdict === "passed").length;
  const candidate = await deps.releases.propose(ctx, await deps.learning.recentExperience(ctx, new Date(now.getTime() - 180 * 86400_000).toISOString()),
    `weekly run ${day}: rules from the owner's own answers`);
  const canary = await deps.releases.checkCanary(ctx);
  await deps.releases.recordRun(ctx, { day, proposed: learned.proposed, passed, costUsd: cost, stopped: null });
  return { proposed: learned.proposed, passed, costUsd: Number(cost.toFixed(6)), candidate: candidate?.version ?? null, canary: canary.status };
}
