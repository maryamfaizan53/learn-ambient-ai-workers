// Step 36: a monthly contribution statement per customer and per worker, from usage rows.
// Money is exact: PKR strings with two decimals, added as integer paisa. Model and runtime costs
// arrive as small USD numbers on usage rows and are converted once, per shop, at the month's rate.
// Contribution I = revenue - model cost - runtime - review time. Contribution II = I - a share of
// platform cost, split by the share of jobs. A shop with no revenue shows a negative number.
import { fromPaisa, toPaisa } from "../src/money.ts";

export type UsageRow = { companyId: string; kind: string; worker: string; costUsd: number; runtimeUsd: number; createdAt: string };
export type Input = {
  month: string; rows: UsageRow[];
  revenue: Record<string, string>; reviewMinutes: Record<string, number>;
  reviewerCostPerHour: string; usdToPkr: string; platformCostPkr: string;
};

const usdToPaisa = (usd: number, rate: string) => BigInt(Math.round(usd * Number(rate) * 100));

export function contribution(input: Input) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.month)) throw new Error(`month must be YYYY-MM: ${input.month}`);
  const rows = input.rows.filter((r) => r.createdAt.slice(0, 7) === input.month);
  const shops = [...new Set([...rows.map((r) => r.companyId), ...Object.keys(input.revenue)])].sort();
  const perHour = toPaisa(input.reviewerCostPerHour);
  const platform = toPaisa(input.platformCostPkr);
  const totalJobs = rows.length;

  let allocated = 0n;
  const customers = shops.map((companyId, i) => {
    const mine = rows.filter((r) => r.companyId === companyId);
    const model = usdToPaisa(mine.reduce((s, r) => s + r.costUsd, 0), input.usdToPkr);
    const runtime = usdToPaisa(mine.reduce((s, r) => s + r.runtimeUsd, 0), input.usdToPkr);
    const review = (perHour * BigInt(input.reviewMinutes[companyId] ?? 0)) / 60n;
    const revenue = toPaisa(input.revenue[companyId] ?? "0.00");
    const c1 = revenue - model - runtime - review;
    // The last shop takes the rounding remainder, so the shares add up to the platform cost exactly.
    const share = totalJobs === 0 ? 0n
      : i === shops.length - 1 ? platform - allocated
      : BigInt(Math.round((Number(platform) * mine.length) / totalJobs));
    allocated += share;
    return {
      companyId, jobs: mine.length,
      revenue: fromPaisa(revenue), modelCost: fromPaisa(model), runtime: fromPaisa(runtime), review: fromPaisa(review),
      contributionI: fromPaisa(c1), platformShare: fromPaisa(share), contributionII: fromPaisa(c1 - share),
    };
  });

  const workers = [...new Set(rows.map((r) => r.worker))].sort().map((worker) => {
    const mine = rows.filter((r) => r.worker === worker);
    return { worker, jobs: mine.length,
      modelCost: fromPaisa(usdToPaisa(mine.reduce((s, r) => s + r.costUsd, 0), input.usdToPkr)),
      runtime: fromPaisa(usdToPaisa(mine.reduce((s, r) => s + r.runtimeUsd, 0), input.usdToPkr)) };
  });
  return { month: input.month, customers, workers };
}
