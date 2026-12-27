// Step 4: from the tenant's source rows to a ledger the money functions can check options against. Pure: it takes
// the items the sources returned (already the signed-in tenant's, as of the worker's clock) and returns the ledger,
// the bills, payroll, and every disagreement it found, each with the source IDs behind it.
import { localDate, pakistanDate, rupees, Refused, type Bill, type Ledger, type Movement, type Payroll } from "./index.ts";

export type SourceRow = { source_id: string; at: string; summary: string; content?: string; kind?: string; amount?: { amount: number; currency: string }; balance_after?: { amount: number; currency: string }; due?: string; [k: string]: unknown };

/** When the figures can't be checked. What the worker does about each is the founder's design call (step 4). */
export type Problem =
  | { kind: "bank-feed-missing"; detail: string; sources: string[] }
  | { kind: "bank-feed-late"; detail: string; sources: string[] }
  | { kind: "forecast-missing"; detail: string; sources: string[] }
  | { kind: "amount-mismatch"; detail: string; sources: string[] }
  | { kind: "payroll-missing"; detail: string; sources: string[] };

export type Books = { ledger: Ledger; bills: Bill[]; payroll?: Payroll; problems: Problem[] };

const INVOICE = /\b([A-Z]{2,4}-\d{2,5})\b/;

/** The approved run's lines, from its document: `| MF-2291 | Metro Flour | 84,000 |`. */
function runLines(content: string): { invoice: string; supplier: string; amount: number }[] {
  return [...content.matchAll(/^\|\s*([A-Z]{2,4}-\d{2,5})\s*\|\s*([^|]+?)\s*\|\s*([\d,]+)\s*\|/gm)].map((m) => ({ invoice: m[1], supplier: m[2], amount: rupees(m[3]).minor / 100 }));
}

export function booksFrom(items: SourceRow[], asOf: string): Books {
  const today = pakistanDate(asOf);
  const problems: Problem[] = [];
  const movements: Movement[] = [];
  const visible = items.filter((i) => i.at && Date.parse(i.at) <= Date.parse(asOf));

  // The balance: the latest bank row with a balance, as of now. A feed with no row today is late.
  const bank = visible.filter((i) => i.balance_after).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const last = bank.at(-1);
  if (!last) problems.push({ kind: "bank-feed-missing", detail: "no bank row with a balance", sources: [] });
  else if (pakistanDate(last.at) < today) problems.push({ kind: "bank-feed-late", detail: `the latest bank row is from ${pakistanDate(last.at)}, not today (${today})`, sources: [last.source_id] });
  const balance = last ? rupees(last.balance_after!.amount) : rupees(0);
  // The day's earlier rows, the opening balance first: the last row's balance stands on them.
  const earlierRows = last ? [...new Set(bank.slice(0, -1).filter((i) => pakistanDate(i.at) === pakistanDate(last.at)).map((i) => i.source_id))].filter((id) => id !== last.source_id) : [];

  // Bills: invoice documents with an amount and a due date.
  const copies: Bill[] = visible
    .filter((i) => /^[a-z]+-doc-/.test(i.source_id) && i.amount && i.due && INVOICE.test(i.summary) && !/payroll|forecast|payment run/i.test(i.summary))
    .map((i) => ({ invoice: INVOICE.exec(i.summary)![1], amount: rupees(i.amount!.amount, i.amount!.currency as any), due: localDate(String(i.due)), source: i.source_id, supplier: i.summary.split(" invoice")[0] }));

  // Step 6 design call: the same supplier and invoice number is one bill, however many documents carry it. A new version
  // of a document replaces the old one; two documents that disagree are a mismatch, never settled by guessing.
  const bills: Bill[] = [];
  const one = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  for (const b of copies) {
    const i = bills.findIndex((x) => x.invoice === b.invoice && one(x.supplier) === one(b.supplier));
    if (i < 0) bills.push(b);
    else if (bills[i].source === b.source) bills[i] = b;
    else if (bills[i].amount.minor !== b.amount.minor || bills[i].amount.currency !== b.amount.currency || bills[i].due !== b.due) problems.push({ kind: "amount-mismatch", detail: `two documents for ${b.supplier} ${b.invoice} disagree: ${bills[i].amount.minor / 100} due ${bills[i].due}, and ${b.amount.minor / 100} due ${b.due}`, sources: [bills[i].source, b.source] });
  }

  // The approved payment run: its lines are payments on its date. A line whose amount differs from its invoice is a mismatch.
  for (const run of visible.filter((i) => /payment-run/.test(i.source_id) && i.due)) {
    const lines = runLines(String(run.content ?? ""));
    for (const l of lines) {
      const bill = bills.find((b) => b.invoice === l.invoice);
      if (bill && bill.amount.minor !== rupees(l.amount).minor) problems.push({ kind: "amount-mismatch", detail: `${l.invoice} is ${bill.amount.minor / 100} on the invoice but ${l.amount} in the payment run`, sources: [bill.source, run.source_id] });
      movements.push({ date: localDate(String(run.due)), amount: { ...rupees(l.amount), minor: -rupees(l.amount).minor }, kind: "payment", source: run.source_id, label: `${l.invoice} in the approved run`, invoice: l.invoice });
    }
  }

  // Payroll and the forecast.
  const pay = visible.find((i) => /payroll/.test(i.source_id) && i.amount && i.due);
  const payroll: Payroll | undefined = pay ? { date: localDate(String(pay.due)), amount: rupees(pay.amount!.amount), source: pay.source_id } : undefined;
  if (!payroll) problems.push({ kind: "payroll-missing", detail: "no payroll document", sources: [] });
  else movements.push({ date: payroll.date, amount: { ...payroll.amount, minor: -payroll.amount.minor }, kind: "payroll", source: payroll.source, label: "payroll" });
  const forecast = visible.filter((i) => /cash-forecast/.test(i.source_id) && i.amount && i.due);
  if (!forecast.length) problems.push({ kind: "forecast-missing", detail: "no cash forecast: expected receipts can't be counted", sources: [] });
  for (const f of forecast) movements.push({ date: localDate(String(f.due)), amount: rupees(f.amount!.amount), kind: "expected", source: f.source_id, label: "expected card settlements" });

  return { ledger: { balance, balanceSource: last?.source_id ?? "none", ...(earlierRows.length ? { earlierRows } : {}), asOf, movements }, bills, payroll, problems };
}

export { Refused };
