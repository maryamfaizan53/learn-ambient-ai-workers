// Step 49: twelve months of shops, revenue, contribution, fixed costs, cash and runway, from labelled
// assumptions. Every input says whether it was measured or assumed, and the report carries that label
// forward. Money in exact paisa; shop counts are whole numbers (fractions are floored, monthly).
import { fromPaisa, toPaisa } from "../src/money.ts";

export type Labelled<T> = { value: T; source: "measured" | "assumed"; note: string };
export type Assumptions = {
  startMonth: string;                          // "2027-01"
  startingShops: Labelled<number>;             // paying shops at the start
  newShopsPerMonth: Labelled<number>;
  monthlyChurn: Labelled<number>;              // share of shops lost each month, 0..1
  pricePkr: Labelled<string>;                  // per shop per month
  variableCostPerShopPkr: Labelled<string>;    // model + runtime + review time per shop per month
  fixedCostsPkr: Labelled<Record<string, string>>; // founders, the expert's review, hosting, tools
  startingCashPkr: Labelled<string>;
};

function addMonths(ym: string, n: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function financialModel(a: Assumptions, months = 12) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(a.startMonth)) throw new Error(`startMonth must be YYYY-MM: ${a.startMonth}`);
  if (a.monthlyChurn.value < 0 || a.monthlyChurn.value > 1) throw new Error("monthlyChurn must be between 0 and 1");
  if (a.startingShops.value < 0 || a.newShopsPerMonth.value < 0) throw new Error("shop counts must be 0 or more");
  const price = toPaisa(a.pricePkr.value);
  const variable = toPaisa(a.variableCostPerShopPkr.value);
  const fixed = Object.values(a.fixedCostsPkr.value).reduce((s, v) => s + toPaisa(v), 0n);
  const perShop = price - variable;

  let shops = a.startingShops.value;
  let cash = toPaisa(a.startingCashPkr.value);
  let runOutMonth: string | null = null;
  const rows = [] as { month: string; shops: number; revenue: string; contribution: string; fixed: string; net: string; cash: string }[];
  for (let i = 0; i < months; i++) {
    const month = addMonths(a.startMonth, i);
    if (i > 0) shops = Math.max(0, Math.floor(shops * (1 - a.monthlyChurn.value)) + a.newShopsPerMonth.value);
    const revenue = price * BigInt(shops);
    const contribution = perShop * BigInt(shops);
    const net = contribution - fixed;
    cash += net;
    if (cash < 0n && runOutMonth === null) runOutMonth = month;
    rows.push({ month, shops, revenue: fromPaisa(revenue), contribution: fromPaisa(contribution), fixed: fromPaisa(fixed), net: fromPaisa(net), cash: fromPaisa(cash) });
  }
  // Break-even: the smallest whole number of shops whose contribution covers the fixed costs.
  const breakEvenShops = perShop <= 0n ? null : Number((fixed + perShop - 1n) / perShop);
  const labels = Object.fromEntries(Object.entries(a).filter(([k]) => k !== "startMonth").map(([k, v]) => [k, (v as Labelled<unknown>).source]));
  return { rows, contributionPerShop: fromPaisa(perShop), fixedPerMonth: fromPaisa(fixed), breakEvenShops, runOutMonth, labels };
}

export type Scenario = { name: string; change: Partial<Pick<Assumptions, "newShopsPerMonth" | "monthlyChurn" | "pricePkr">> };
export function scenarios(base: Assumptions, list: Scenario[], months = 12) {
  return list.map((s) => {
    const m = financialModel({ ...base, ...s.change }, months);
    return { name: s.name, endShops: m.rows.at(-1)!.shops, endCash: m.rows.at(-1)!.cash, runOutMonth: m.runOutMonth, breakEvenShops: m.breakEvenShops };
  });
}

/** Cap table: owners' shares before and after a priced round with a new option pool (pool taken pre-money). */
export function capTable(owners: Record<string, number>, round: { preMoneyPkr: string; raisePkr: string; poolPct: number; investor: string }) {
  const total = Object.values(owners).reduce((s, n) => s + n, 0);
  if (Math.abs(total - 100) > 1e-9) throw new Error("owners' shares must add up to 100");
  if (round.poolPct < 0 || round.poolPct >= 100) throw new Error("poolPct must be 0 to under 100");
  const pre = Number(toPaisa(round.preMoneyPkr));
  const raise = Number(toPaisa(round.raisePkr));
  const investorPct = (raise / (pre + raise)) * 100;
  const rest = 100 - investorPct - round.poolPct;
  const after: Record<string, number> = {};
  for (const [k, v] of Object.entries(owners)) after[k] = Math.round(((v / 100) * rest) * 100) / 100;
  after["option pool"] = round.poolPct;
  after[round.investor] = Math.round(investorPct * 100) / 100;
  return after;
}
