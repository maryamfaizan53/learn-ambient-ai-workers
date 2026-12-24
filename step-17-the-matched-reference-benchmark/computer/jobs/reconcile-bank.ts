// Step 14: the one job this worker's computer runs. A fixed script, reviewed like any code (my design call: the model never
// writes one). It runs inside the sandbox with no key and no network, reads the files the Worker copied into in/, and
// writes out/workbook.xlsx. Every row says which line of which file it came from. The Worker checks the result again with
// other code (src/computer/check.ts) before a person sees it, so nothing here is trusted.
//
//   node reconcile-bank.ts /work/2027-02
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { writeXlsx, type Cell, type Sheet } from "./xlsx.ts";

const root = process.argv[2];
if (!root) throw new Error("which folder?");
type Manifest = { company: string; month: string; files: { name: string; source: string; version: string; sha256: string; rows: number }[] };
const manifest = JSON.parse(readFileSync(join(root, "in/manifest.json"), "utf8")) as Manifest;

/** A plain CSV with a heading line. The reference of a row is its document and its line number in the file. */
function table(name: string, head: string): { ref: string; c: string[] }[] {
  const f = manifest.files.find((x) => x.name === name);
  if (!f) return [];
  const [first, ...lines] = readFileSync(join(root, "in", name), "utf8").trim().split(/\r?\n/);
  if (first !== head) throw new Error(`${name} doesn't have the columns I know`);
  return lines.map((l, i) => {
    const c = l.split(",");
    if (c.length !== head.split(",").length) throw new Error(`${name}, line ${i + 2} doesn't have ${head.split(",").length} fields`);
    return { ref: `${f.source}#${i + 2}`, c };
  });
}
const whole = (s: string, where: string): number => {
  if (!/^-?\d+$/.test(s)) throw new Error(`${where} has no whole amount`);
  return Number(s);
};
const days = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;

const bank = table("bank.csv", "date,description,debit,credit,balance").map(({ ref, c }) => ({ ref, date: c[0], what: c[1], amount: (c[3] ? whole(c[3], ref) : 0) - (c[2] ? whole(c[2], ref) : 0), balance: whole(c[4], ref) }));
const books = table("books.csv", "entry,date,account,description,amount").map(({ ref, c }) => ({ ref, entry: c[0], date: c[1], account: c[2], what: c[3], amount: whole(c[4], ref) }));
const [bankOpen, ...bankRows] = bank;
const [bookOpen, ...bookRows] = books;
if (!bankOpen || !bookOpen) throw new Error("an opening balance is missing");

// The nearest book entry of the same amount, at most five days away, each used once.
const used = new Set<string>();
const matched: Cell[][] = [];
const open: Cell[][] = [];
let bankOnly = 0;
for (const b of bankRows) {
  const e = bookRows.filter((x) => !used.has(x.ref) && x.amount === b.amount && days(x.date, b.date) <= 5).sort((x, y) => days(x.date, b.date) - days(y.date, b.date))[0];
  if (e) { used.add(e.ref); matched.push([b.date, b.what, b.amount, e.entry, e.account, `${b.ref}; ${e.ref}`]); }
  else { bankOnly += b.amount; open.push(["On the bank statement, not in the books", b.date, b.what, b.amount, b.ref]); }
}
let bookOnly = 0;
for (const e of bookRows) if (!used.has(e.ref)) { bookOnly += e.amount; open.push(["In the books, not on the bank statement yet", e.date, e.what, e.amount, e.ref]); }

const bankClose = bank.at(-1)!.balance;
const bookClose = books.reduce((s, e) => s + e.amount, 0);
const source = (name: string) => manifest.files.find((f) => f.name === name)?.source ?? "";
const summary: Cell[][] = [
  ["Company", manifest.company, ""],
  ["Month", manifest.month, ""],
  ["Bank: opening balance", bankOpen.balance, bankOpen.ref],
  ["Bank: money in", bankRows.reduce((s, b) => s + Math.max(0, b.amount), 0), source("bank.csv")],
  ["Bank: money out", bankRows.reduce((s, b) => s + Math.max(0, -b.amount), 0), source("bank.csv")],
  ["Bank: closing balance", bankClose, bank.at(-1)!.ref],
  ["In the books, not on the bank statement yet", bookOnly, source("books.csv")],
  ["On the bank statement, not in the books", bankOnly, source("bank.csv")],
  ["Bank balance after both", bankClose + bookOnly - bankOnly, `${source("bank.csv")}; ${source("books.csv")}`],
  ["Books: closing balance", bookClose, source("books.csv")],
  ["Difference", bankClose + bookOnly - bankOnly - bookClose, `${source("bank.csv")}; ${source("books.csv")}`],
];

const settlements = table("settlements.csv", "date,gross,fee,net").map(({ ref, c }): Cell[] => {
  const [gross, fee, net] = c.slice(1).map((x) => whole(x, ref));
  const b = bankRows.find((x) => x.date === c[0] && x.amount === net);
  return [c[0], gross, fee, net, b ? "In the bank" : "Not in the bank", b ? `${ref}; ${b.ref}` : ref];
});
const payroll = table("payroll.csv", "date,run,total").map(({ ref, c }): Cell[] => {
  const total = whole(c[2], ref);
  const b = bankRows.find((x) => x.date === c[0] && x.amount === -total);
  return [c[0], c[1], total, b ? "Paid from the bank" : "Not in the bank", b ? `${ref}; ${b.ref}` : ref];
});
const bills = table("bills.csv", "invoice,supplier,due,amount,source");
const statement = table("statement.csv", "invoice,due,amount").map(({ ref, c }): Cell[] => {
  const amount = whole(c[2], ref);
  const b = bills.find((x) => x.c[0] === c[0]);
  const mine = b ? whole(b.c[3], b.ref) : 0;
  return [c[0], c[1], amount, mine, amount - mine, b ? `${ref}; ${b.c[4]}` : ref];
});

const sheets: Sheet[] = [
  { name: "Summary", rows: [["Line", "Amount", "Source"], ...summary] },
  { name: "Matched", rows: [["Date", "Bank description", "Amount", "Book entry", "Account", "Source"], ...matched] },
  { name: "Open items", rows: [["What", "Date", "Description", "Amount", "Source"], ...open] },
  { name: "Card settlements", rows: [["Date", "Gross", "Fee", "Net", "Bank", "Source"], ...settlements] },
  { name: "Payroll", rows: [["Date", "Run", "Total", "Bank", "Source"], ...payroll] },
  { name: "Supplier statement", rows: [["Invoice", "Due", "On the statement", "In the books", "Difference", "Source"], ...statement] },
  { name: "Sources", rows: [["File", "Source", "Version", "SHA-256", "Rows"], ...manifest.files.map((f): Cell[] => [f.name, f.source, f.version, f.sha256, f.rows])] },
];
writeFileSync(join(root, "out/workbook.xlsx"), writeXlsx(sheets));
console.log(JSON.stringify({ ok: true, matched: matched.length, open: open.length }));
