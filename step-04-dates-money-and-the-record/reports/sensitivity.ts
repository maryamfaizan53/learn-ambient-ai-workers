// Step 36: what happens to one shop's monthly contribution when the review rate, the model mix or the
// context length changes. Pure arithmetic on a base case (from a contribution statement), money in exact
// paisa. Each scenario changes one thing; the founder chooses the base and the ranges.
import { fromPaisa, toPaisa } from "../src/money.ts";

export type Base = {
  revenuePkr: string;          // per shop per month, e.g. "500.00"
  jobs: number;                // entries handled per month
  modelCostPerJobPkr: string;  // at today's model and context length
  runtimePerJobPkr: string;
  reviewMinutesPerJob: number; // the founder's minutes per entry today
  reviewerCostPerHourPkr: string;
  reviewRate: number;          // share of jobs a person reviews (0 to 1)
};

export type Change =
  | { kind: "review_rate"; to: number }
  | { kind: "model_cost"; factor: number } // e.g. 0.3 for a cheaper model on most jobs
  | { kind: "context_length"; factor: number }; // model cost scales with input length

function contributionOf(b: Base, modelFactor = 1, reviewRate = b.reviewRate): bigint {
  const jobs = BigInt(b.jobs);
  const model = BigInt(Math.round(Number(toPaisa(b.modelCostPerJobPkr)) * modelFactor)) * jobs;
  const runtime = toPaisa(b.runtimePerJobPkr) * jobs;
  const reviewPaisa = Math.round((Number(toPaisa(b.reviewerCostPerHourPkr)) * b.reviewMinutesPerJob * b.jobs * reviewRate) / 60);
  return toPaisa(b.revenuePkr) - model - runtime - BigInt(reviewPaisa);
}

export function sensitivity(base: Base, changes: Change[]) {
  if (base.reviewRate < 0 || base.reviewRate > 1) throw new Error("reviewRate must be between 0 and 1");
  const baseC = contributionOf(base);
  const rows = changes.map((c) => {
    const after = c.kind === "review_rate" ? contributionOf(base, 1, c.to)
      : contributionOf(base, c.factor);
    const label = c.kind === "review_rate" ? `review rate ${Math.round(base.reviewRate * 100)}% -> ${Math.round(c.to * 100)}%`
      : c.kind === "model_cost" ? `model cost x${c.factor}` : `context length x${c.factor}`;
    return { change: label, contribution: fromPaisa(after), difference: fromPaisa(after - baseC), marginPct: Math.round((Number(after) / Number(toPaisa(base.revenuePkr))) * 1000) / 10 };
  });
  return { base: fromPaisa(baseC), baseMarginPct: Math.round((Number(baseC) / Number(toPaisa(base.revenuePkr))) * 1000) / 10, rows };
}

/** The price at which contribution reaches a target margin, at the base costs. */
export function priceFloor(base: Base, margin: number): string {
  const costs = toPaisa(base.revenuePkr) - contributionOf(base);
  return fromPaisa(BigInt(Math.ceil(Number(costs) / (1 - margin))));
}
