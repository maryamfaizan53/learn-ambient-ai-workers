// Step 18: what one shop's month of watching costs, and what a price leaves. Pure arithmetic: the inputs are what
// `npm run workload` counted on the made-up days and the labelled numbers in benchmarks/workload.yaml.
import { fromPaisa, toPaisa } from "../src/money.ts";

/** What one kind of day asked of the worker. `sort`, `draft` and `brief` are model requests. */
export type Day = { events: number; sort: number; draft: number; brief: number; email: number; monitoring: number; tasks: number; alerts: number };
export type Tokens = { in: number; out: number };
export type Inputs = {
  busy: Day; quiet: Day; busyDays: number; quietDays: number;
  tokens: Record<"sort" | "draft" | "brief", Tokens>; usdIn: number; usdOut: number; retries: number;
  runtimeUsd: number; founderMinutes: number; founderRatePkr: string; ownerMinutes: number; ownerRatePkr: string; usdToPkr: string;
};
export type Month = { volume: number; events: number; requests: number; email: number; monitoring: number; tasks: number; alerts: number; briefs: number; billsUsd: number; briefUsd: number; modelPkr: string; runtimePkr: string; founderPkr: string; costPkr: string };

const KEYS = ["events", "sort", "draft", "brief", "email", "monitoring", "tasks", "alerts"] as const;
export const requestUsd = (i: Inputs, k: keyof Inputs["tokens"]) => ((i.tokens[k].in * i.usdIn + i.tokens[k].out * i.usdOut) / 1e6) * i.retries;
export const pkr = (usd: number, rate: string) => BigInt(Math.round(usd * Number(rate) * 100));
const minutes = (m: number, rate: string) => BigInt(Math.round((Number(toPaisa(rate)) * m) / 60));

/** A busier shop has more mail and bank rows, but one morning brief a day. `cap` is the month's allowance, all of it used. */
export function month(i: Inputs, volume: number, cap?: { email: number; monitoring: number }): Month {
  const sum = (k: keyof Day) => i.busy[k] * i.busyDays + i.quiet[k] * i.quietDays;
  const t = Object.fromEntries(KEYS.map((k) => [k, sum(k) * (k === "brief" ? 1 : volume)])) as Day;
  const briefs = t.brief, rows = (sum("monitoring") - briefs) * volume; // the brief is a monitoring check that doesn't grow with the shop
  const email = cap ? Math.min(t.email, cap.email) : t.email, bank = cap ? Math.min(rows, Math.max(0, cap.monitoring - briefs)) : rows;
  // Past the limit code decides what is urgent, and that is still drafted; the sorting of the rest is what waits.
  const sort = t.email + rows ? t.sort * ((email + bank) / (t.email + rows)) : 0, draft = t.draft;
  const billsUsd = sort * requestUsd(i, "sort") + draft * requestUsd(i, "draft"), briefUsd = briefs * requestUsd(i, "brief");
  const model = pkr(billsUsd + briefUsd, i.usdToPkr), runtime = pkr(i.runtimeUsd * volume, i.usdToPkr), founder = minutes(i.founderMinutes, i.founderRatePkr);
  return {
    volume, events: t.events, requests: Math.round(sort + draft + briefs), email, monitoring: briefs + bank, tasks: t.tasks, alerts: t.alerts, briefs, billsUsd, briefUsd,
    modelPkr: fromPaisa(model), runtimePkr: fromPaisa(runtime), founderPkr: fromPaisa(founder), costPkr: fromPaisa(model + runtime + founder),
  };
}
/** Cost of one accepted result: model, and the owner's minutes on it. A duty that opened nothing has no such cost. */
export function perAccepted(i: Inputs, m: Month) {
  const one = (usd: number, n: number, owner: number) => (n ? { count: n, modelPkr: fromPaisa(pkr(usd / n, i.usdToPkr)), modelUsd: usd / n, ownerPkr: fromPaisa(minutes(owner, i.ownerRatePkr)) } : null);
  return { bills: one(m.billsUsd, m.tasks, i.ownerMinutes), brief: one(m.briefUsd, m.briefs, 0) };
}
export const contribution = (price: string, m: Month) => fromPaisa(toPaisa(price) - toPaisa(m.costPkr));
/** How many times the 1x volume a price can carry before it leaves nothing. Null when it can't even carry the fixed part. */
export function breakEvenVolume(i: Inputs, price: string): number | null {
  const at = (v: number) => Number(toPaisa(price)) - Number(toPaisa(month(i, v).costPkr));
  if (at(0.0001) <= 0) return null;
  const perUnit = at(1) - at(2);
  return perUnit <= 0 ? null : 1 + at(1) / perUnit;
}
/** Shops needed for their contribution to cover the bills that don't depend on how many there are. */
export function shopsToCover(i: Inputs, price: string, fixedUsd: number): number | null {
  const each = Number(toPaisa(contribution(price, month(i, 1))));
  return each <= 0 ? null : Math.ceil(Number(pkr(fixedUsd, i.usdToPkr)) / each);
}
