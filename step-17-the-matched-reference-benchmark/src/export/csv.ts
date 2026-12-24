// The shop's books as a CSV file (step 33). One row per posted entry: date in Karachi, time (UTC),
// customer, kind, amount, the customer's balance after the entry, currency and the entry's key.
// Cells that a spreadsheet would run as a formula (=, +, -, @ at the start, unless a plain number) are
// prefixed with ' so opening the file in Excel can never execute anything.
export type ExportRow = { date: string; at: string; customer: string; kind: "udhaar" | "repayment"; amount: string; balanceAfter: string; currency: "PKR"; entryKey: string };

const HEADER = ["date", "time_utc", "customer", "kind", "amount", "balance_after", "currency", "entry_key"];
const NUMBER = /^-?\d+(\.\d+)?$/;

export function csvCell(v: string): string {
  let s = v;
  if (/^[=+\-@\t\r]/.test(s) && !NUMBER.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: ExportRow[]): string {
  const lines = [HEADER.join(",")];
  for (const r of rows) lines.push([r.date, r.at, r.customer, r.kind, r.amount, r.balanceAfter, r.currency, r.entryKey].map(csvCell).join(","));
  return lines.join("\r\n") + "\r\n";
}

export const exportFileName = (day: string) => `ledger-desk-books-${day}.csv`;
