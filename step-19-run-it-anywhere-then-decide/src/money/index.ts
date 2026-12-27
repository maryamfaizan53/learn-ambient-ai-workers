// Step 4: dates and money for the bills duty, as pure functions. No model, network or database import
// (ARCHITECTURE.md: only src/money/ computes money and dates for options). Every figure comes back with the source IDs
// behind it. Money is integer minor units with a currency; dates are Pakistan dates (UTC+5, no daylight saving).
//
// Inputs are checked at the boundary: a date that doesn't exist (30 February) or an amount with a fraction of a rupee
// is refused with a reason, never rounded or rolled into the next day.

export type Currency = "PKR" | "AED";
const MINOR: Record<Currency, number> = { PKR: 100, AED: 100 };
export type Money = { minor: number; currency: Currency };
export type LocalDate = string; // YYYY-MM-DD, a Pakistan calendar date
export type Figure = { value: Money; sources: string[]; how: string };

export class Refused extends Error {
  reason: string;
  constructor(reason: string) {
    super(reason);
    this.reason = reason;
  }
}

export const PK_OFFSET_MIN = 5 * 60;
export const CUTOFF = "15:00"; // same-day transfers, Pakistan time (docs/reference-day.md)

// ---------- boundary checks ----------

/** A whole number of rupees, as an integer or a string with grouping ("84,000", "1,05,000", "Rs. 84,000/-"). */
export function rupees(input: number | string, currency: Currency = "PKR"): Money {
  let n: number;
  if (typeof input === "number") n = input;
  else {
    const s = input.trim().replace(/^(rs\.?|pkr|aed)\s*/i, "").replace(/\/-$/, "").replace(/,/g, "");
    if (!/^-?\d+(\.\d+)?$/.test(s)) throw new Refused(`not an amount: "${input}"`);
    n = Number(s);
  }
  if (!Number.isFinite(n)) throw new Refused(`not an amount: ${input}`);
  if (!Number.isInteger(n)) throw new Refused(`${input} has a fraction of a ${currency === "PKR" ? "rupee" : "dirham"}: amounts are whole units, never rounded`);
  if (!Number.isSafeInteger(n * MINOR[currency])) throw new Refused(`${input} is too large`);
  return { minor: n * MINOR[currency], currency };
}

/** A real calendar date. 2027-02-30 is refused, not rolled into March. */
export function localDate(s: string): LocalDate {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) throw new Refused(`not a date (YYYY-MM-DD): "${s}"`);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) throw new Refused(`${s} is not a date that exists`);
  return s;
}

/** An instant with an explicit offset; one without an offset is refused (it would mean the machine's time zone). */
export function instant(s: string): number {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(s)) throw new Refused(`not an instant with an offset: "${s}"`);
  localDate(s.slice(0, 10));
  const t = Date.parse(s);
  if (Number.isNaN(t)) throw new Refused(`not an instant: "${s}"`);
  return t;
}

// ---------- dates in Pakistan time ----------

/** The Pakistan calendar date of an instant (wherever it was written, e.g. Dubai's +04:00). */
export function pakistanDate(at: string | number): LocalDate {
  const t = typeof at === "number" ? at : instant(at);
  return new Date(t + PK_OFFSET_MIN * 60_000).toISOString().slice(0, 10);
}

/** The Pakistan wall-clock time HH:MM of an instant. */
export function pakistanTime(at: string | number): string {
  const t = typeof at === "number" ? at : instant(at);
  return new Date(t + PK_OFFSET_MIN * 60_000).toISOString().slice(11, 16);
}

/** The instant a Pakistan date and time names. */
export function atPakistan(date: LocalDate, hhmm: string): number {
  localDate(date);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm)) throw new Refused(`not a time: "${hhmm}"`);
  return Date.parse(`${date}T${hhmm}:00+05:00`);
}

/**
 * The last Pakistan date on which to pay a bill due on `due` where the supplier is (offset in minutes). Conservative:
 * never later than the due date as written, and earlier when the supplier's day ends before Pakistan's does (a
 * supplier east of Pakistan by more than a few hours). Dubai (+04:00) ends an hour after Pakistan: the same date.
 */
export function lastPayDateInPakistan(due: LocalDate, supplierOffsetMin: number): LocalDate {
  localDate(due);
  const endThere = Date.parse(`${due}T23:59:00Z`) - supplierOffsetMin * 60_000;
  const there = pakistanDate(endThere);
  return there < due ? there : due;
}

export const weekday = (d: LocalDate) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date(`${localDate(d)}T00:00:00Z`).getUTCDay()];
export const isBankDay = (d: LocalDate) => !["Saturday", "Sunday"].includes(weekday(d));
export function addDays(d: LocalDate, n: number): LocalDate {
  return new Date(Date.parse(`${localDate(d)}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Can a same-day transfer still settle on `date`, if it is submitted at `now`? Only on a bank day, and only before
 * the 15:00 cut-off Pakistan time. Returns the reason when it can't.
 */
export function sameDayPossible(date: LocalDate, now: string | number): { ok: true; submitBy: string } | { ok: false; reason: string } {
  const t = typeof now === "number" ? now : instant(now);
  if (!isBankDay(date)) return { ok: false, reason: `${weekday(date)} ${date} is not a bank day` };
  const cutoff = atPakistan(date, CUTOFF);
  if (pakistanDate(t) > date) return { ok: false, reason: `${date} has passed` };
  if (t >= cutoff) return { ok: false, reason: `the ${CUTOFF} cut-off on ${date} has passed` };
  return { ok: true, submitBy: `${date}T${CUTOFF}:00+05:00` };
}

// ---------- the ledger: balances by date ----------

/** A movement on the account: a bank row that posted, or one expected on a date (a payment, payroll, a settlement). */
export type Movement = { date: LocalDate; amount: Money; kind: "posted" | "payment" | "payroll" | "expected"; source: string; label: string; invoice?: string };
/** `earlierRows`: that day's bank rows before the one the balance comes from, so she can follow it from the opening balance. */
export type Ledger = { balance: Money; balanceSource: string; earlierRows?: string[]; asOf: string; movements: Movement[] };

const add = (a: Money, b: Money): Money => {
  if (a.currency !== b.currency) throw new Refused(`can't add ${a.currency} and ${b.currency}: convert by an approved rate first`);
  return { minor: a.minor + b.minor, currency: a.currency };
};
const neg = (m: Money): Money => ({ minor: -m.minor, currency: m.currency });

/**
 * The balance at the end of `date` (Pakistan), from the current balance and every movement dated after today up to
 * and including that date. Returns the figure with every source used.
 */
export function balanceAt(l: Ledger, date: LocalDate, opts: { before?: Movement["kind"][] } = {}): Figure {
  const today = pakistanDate(l.asOf);
  if (date < today) throw new Refused(`${date} is before the ledger's date ${today}`);
  let value = l.balance;
  const sources = [l.balanceSource, ...(l.earlierRows ?? [])];
  const parts: string[] = [`${show(l.balance)}`];
  for (const m of l.movements.filter((m) => m.kind !== "posted" && m.date <= date && m.date >= today)) {
    if (opts.before?.includes(m.kind) && m.date === date) continue;
    value = add(value, m.amount);
    sources.push(m.source);
    parts.push(`${m.amount.minor < 0 ? "-" : "+"} ${show({ ...m.amount, minor: Math.abs(m.amount.minor) })} (${m.label})`);
  }
  return { value, sources: [...new Set(sources)], how: `${parts.join(" ")} = ${show(value)}` };
}

/** Whole units, grouped: 126000.00 PKR -> "126,000". */
export function show(m: Money): string {
  return (m.minor / MINOR[m.currency]).toLocaleString("en-US");
}

// ---------- options and the payroll rule ----------

export type Payroll = { date: LocalDate; amount: Money; source: string };
export type Bill = { invoice: string; amount: Money; due: LocalDate; source: string; supplier: string };

/** What the model may propose. Code decides whether it is offered. */
export type Option =
  | { id: string; kind: "pay_on"; invoice: string; date: LocalDate }
  | { id: string; kind: "ask_supplier_to_accept"; invoice: string; date: LocalDate };

/** `sources`: every source behind the answer, a yes or a no: the bill, the run that held it, payroll, and each figure's own. */
export type Verdict =
  | { ok: true; option: Option; figures: Record<string, Figure>; sources: string[]; submitBy?: string }
  | { ok: false; option: Option; reasons: string[]; figures: Record<string, Figure>; sources: string[] };

/**
 * Checks one proposed option against the ledger and the payroll rule: the balance on payday, before payroll, must
 * not fall below payroll. Paying on a date before the cut-off must still be possible. The approved payment run is a
 * fact in the ledger (its payments are movements); an option never changes it.
 */
export function verifyOption(o: Option, ctx: { ledger: Ledger; payroll: Payroll; bills: Bill[]; now: string }): Verdict {
  const reasons: string[] = [];
  const figures: Record<string, Figure> = {};
  const bill = ctx.bills.find((b) => b.invoice === o.invoice);
  if (!bill) return { ok: false, option: o, reasons: [`invoice ${o.invoice} is not in this company's sources`], figures, sources: [] };
  try {
    localDate(o.date);
  } catch (e) {
    return { ok: false, option: o, reasons: [(e as Refused).reason], figures, sources: [bill.source] };
  }
  // The ledger without this bill's scheduled payment: the option decides when it is paid.
  const others = ctx.ledger.movements.filter((m) => !(m.kind === "payment" && m.invoice === bill.invoice));
  const withPayment: Ledger = { ...ctx.ledger, movements: [...others, { date: o.date, amount: neg(bill.amount), kind: "payment", source: bill.source, label: `${bill.invoice} paid`, invoice: bill.invoice }] };
  let submitBy: string | undefined;
  if (o.kind === "pay_on") {
    const p = sameDayPossible(o.date, ctx.now);
    if (!p.ok) reasons.push(p.reason);
    else submitBy = p.submitBy;
  } else if (!isBankDay(o.date)) reasons.push(`${weekday(o.date)} ${o.date} is not a bank day`);
  if (o.date < pakistanDate(ctx.now)) reasons.push(`${o.date} has passed`);
  if (reasons.length) return { ok: false, option: o, reasons, figures, sources: [bill.source] };

  const payday = balanceAt(withPayment, ctx.payroll.date, { before: ["payroll"] });
  figures.payday_balance = payday;
  if (payday.value.minor < ctx.payroll.amount.minor) reasons.push(`the balance on payday ${ctx.payroll.date} would be ${show(payday.value)}, below payroll (${show(ctx.payroll.amount)})`);
  if (o.date > ctx.payroll.date) {
    figures.balance_on_date = balanceAt({ ...ctx.ledger, movements: others }, o.date);
    figures.balance_after_payment = balanceAt(withPayment, o.date);
  } else figures.balance_after_payment = balanceAt(withPayment, o.date);
  const lowest = figures.balance_after_payment;
  if (lowest.value.minor < 0) reasons.push(`the balance on ${o.date} would be ${show(lowest.value)}, below zero`);
  // The run is behind it too when it held this bill, and payroll is what the payday balance was compared with.
  const held = ctx.ledger.movements.filter((m) => m.kind === "payment" && m.invoice === bill.invoice).map((m) => m.source);
  const sources = [...new Set([...Object.values(figures).flatMap((f) => f.sources), bill.source, ...held, ctx.payroll.source])];
  return reasons.length ? { ok: false, option: o, reasons, figures, sources } : { ok: true, option: o, figures, sources, ...(submitBy ? { submitBy } : {}) };
}

/** Does the approved run, as it stands, keep payroll covered? (The flag Nadia needs at 08:30.) */
export function runKeepsPayroll(ctx: { ledger: Ledger; payroll: Payroll }): { ok: boolean; payday: Figure } {
  const payday = balanceAt(ctx.ledger, ctx.payroll.date, { before: ["payroll"] });
  return { ok: payday.value.minor >= ctx.payroll.amount.minor, payday };
}
