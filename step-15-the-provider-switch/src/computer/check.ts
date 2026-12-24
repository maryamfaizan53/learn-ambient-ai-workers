// Step 14: the workbook is untrusted until this passes. Other code than the script's, working from the inputs the Worker
// itself read, never from anything the computer says about them. Every row must be a line of a source, every line of the
// bank and the books must be there once, and every total must be the one the books give. Empty means it stands.
import { readXlsx, type Cell, type Sheet } from "../../computer/jobs/xlsx.ts";
import type { InputFile } from "./inputs.ts";

const HEADS: Record<string, string[]> = {
  Summary: ["Line", "Amount", "Source"],
  Matched: ["Date", "Bank description", "Amount", "Book entry", "Account", "Source"],
  "Open items": ["What", "Date", "Description", "Amount", "Source"],
  "Card settlements": ["Date", "Gross", "Fee", "Net", "Bank", "Source"],
  Payroll: ["Date", "Run", "Total", "Bank", "Source"],
  "Supplier statement": ["Invoice", "Due", "On the statement", "In the books", "Difference", "Source"],
  Sources: ["File", "Source", "Version", "SHA-256", "Rows"],
};
export const NOT_IN_BOOKS = "On the bank statement, not in the books";
export const NOT_IN_BANK = "In the books, not on the bank statement yet";
export type Totals = { bankClose: number; bookClose: number; matched: number; open: { what: string; date: string; words: string; amount: number; source: string }[]; supplierDifferences: { invoice: string; statement: number; books: number }[] };
export type Verdict = { ok: true; sheets: Sheet[]; totals: Totals } | { ok: false; wrong: string[] };

export function checkWorkbook(bytes: Uint8Array, inputs: InputFile[], company: string, month: string): Verdict {
  const sheets = readXlsx(bytes);
  if (!sheets) return { ok: false, wrong: ["the file isn't a plain workbook of cells"] };
  const wrong: string[] = [];
  const no = (s: string) => { if (wrong.length < 10) wrong.push(s); };
  const names = Object.keys(HEADS);
  if (sheets.map((s) => s.name).join("|") !== names.join("|") || sheets.some((s) => s.rows[0]?.join("|") !== HEADS[s.name].join("|"))) return { ok: false, wrong: ["the sheets or their headings aren't the ones I asked for"] };
  const rowsOf = (name: string) => sheets.find((s) => s.name === name)!.rows.slice(1);

  const input = (name: string) => {
    const f = inputs.find((x) => x.name === name);
    return f ? f.text.trim().split("\n").slice(1).map((l, i) => ({ ref: `${f.source}#${i + 2}`, c: l.split(",") })) : [];
  };
  const same = (a: Cell[], b: Cell[]) => a.length === b.length && a.every((x, i) => x === b[i]);

  // The bank and the books, line by line.
  const [bankOpen, ...bank] = input("bank.csv");
  const [bookOpen, ...books] = input("books.csv");
  if (!bankOpen || !bookOpen) return { ok: false, wrong: ["the bank or the books have no opening balance"] };
  const paid = (c: string[]) => Number(c[3]) - Number(c[2]); // an empty field is 0
  let running = Number(bankOpen.c[4]);
  for (const b of bank) { running += paid(b.c); if (running !== Number(b.c[4])) { no(`the bank's own balance doesn't add up at ${b.ref}`); break; } }
  const seen = new Map<string, number>();
  const see = (ref: string) => seen.set(ref, (seen.get(ref) ?? 0) + 1);
  for (const r of rowsOf("Matched")) {
    const [bankRef, bookRef] = String(r[5]).split("; ");
    const b = bank.find((x) => x.ref === bankRef), e = books.find((x) => x.ref === bookRef);
    if (!b || !e) { no(`a matched row names a source that isn't there: ${r[5]}`); continue; }
    see(b.ref); see(e.ref);
    if (!same(r, [b.c[0], b.c[1], paid(b.c), e.c[0], e.c[2], `${b.ref}; ${e.ref}`])) no(`a matched row doesn't say what ${b.ref} and ${e.ref} say`);
    if (paid(b.c) !== Number(e.c[4]) || Math.abs(Date.parse(b.c[0]) - Date.parse(e.c[1])) > 5 * 86_400_000) no(`${b.ref} and ${e.ref} aren't the same payment`);
  }
  const open: Totals["open"] = [];
  for (const r of rowsOf("Open items")) {
    const ref = String(r[4]);
    const b = bank.find((x) => x.ref === ref), e = books.find((x) => x.ref === ref);
    const want = b ? [NOT_IN_BOOKS, b.c[0], b.c[1], paid(b.c), ref] : e ? [NOT_IN_BANK, e.c[1], e.c[3], Number(e.c[4]), ref] : undefined;
    if (!want || !same(r, want)) { no(`an open item doesn't say what its source says: ${ref}`); continue; }
    see(ref);
    open.push({ what: String(r[0]), date: String(r[1]), words: String(r[2]), amount: Number(r[3]), source: ref });
  }
  for (const x of [...bank, ...books]) if (seen.get(x.ref) !== 1) no(`${x.ref} is in the workbook ${seen.get(x.ref) ?? 0} times, not once`);

  // The totals, from the sources alone.
  const bankClose = Number(bank.at(-1)?.c[4] ?? bankOpen.c[4]);
  const bookClose = [bookOpen, ...books].reduce((s, e) => s + Number(e.c[4]), 0);
  const sum = (what: string) => open.filter((o) => o.what === what).reduce((s, o) => s + o.amount, 0);
  const after = bankClose + sum(NOT_IN_BANK) - sum(NOT_IN_BOOKS);
  const want: Record<string, Cell> = {
    Company: company, Month: month,
    "Bank: opening balance": Number(bankOpen.c[4]),
    "Bank: money in": bank.reduce((s, b) => s + Number(b.c[3]), 0),
    "Bank: money out": bank.reduce((s, b) => s + Number(b.c[2]), 0),
    "Bank: closing balance": bankClose,
    [NOT_IN_BANK]: sum(NOT_IN_BANK), [NOT_IN_BOOKS]: sum(NOT_IN_BOOKS),
    "Bank balance after both": after, "Books: closing balance": bookClose, Difference: 0,
  };
  const summary = rowsOf("Summary");
  if (summary.map((r) => r[0]).join("|") !== Object.keys(want).join("|")) no("the summary doesn't have the lines I asked for");
  const known = new Set([...bank, ...books, bankOpen, bookOpen].map((x) => x.ref).concat(inputs.map((f) => f.source)));
  for (const r of summary) {
    if (r[1] !== want[String(r[0])]) no(`"${r[0]}" is ${r[1]} in the workbook and ${want[String(r[0])]} by the sources`);
    if (r[0] !== "Company" && r[0] !== "Month" && !String(r[2]).split("; ").every((x) => known.has(x))) no(`"${r[0]}" has no source`);
  }
  if (after !== bookClose) no(`the bank after its open items is ${after} and the books say ${bookClose}`);

  // The other sheets: each row against its own line.
  const against = (sheet: string, name: string, row: (c: string[], ref: string) => Cell[]) => {
    const lines = input(name), rows = rowsOf(sheet);
    if (rows.length !== lines.length) no(`"${sheet}" has ${rows.length} rows for ${lines.length} lines`);
    lines.forEach((l, i) => { if (rows[i] && !same(rows[i], row(l.c, l.ref))) no(`"${sheet}" doesn't say what ${l.ref} says`); });
  };
  const inBank = (date: string, amount: number) => bank.find((b) => b.c[0] === date && paid(b.c) === amount)?.ref;
  against("Card settlements", "settlements.csv", (c, ref) => { const b = inBank(c[0], Number(c[3])); if (Number(c[1]) - Number(c[2]) !== Number(c[3])) no(`${ref} doesn't add up`); return [c[0], Number(c[1]), Number(c[2]), Number(c[3]), b ? "In the bank" : "Not in the bank", b ? `${ref}; ${b}` : ref]; });
  against("Payroll", "payroll.csv", (c, ref) => { const b = inBank(c[0], -Number(c[2])); return [c[0], c[1], Number(c[2]), b ? "Paid from the bank" : "Not in the bank", b ? `${ref}; ${b}` : ref]; });
  const bills = input("bills.csv");
  const supplierDifferences: Totals["supplierDifferences"] = [];
  against("Supplier statement", "statement.csv", (c, ref) => {
    const b = bills.find((x) => x.c[0] === c[0]), mine = b ? Number(b.c[3]) : 0, said = Number(c[2]);
    if (said !== mine) supplierDifferences.push({ invoice: c[0], statement: said, books: mine });
    return [c[0], c[1], said, mine, said - mine, b ? `${ref}; ${b.c[4]}` : ref];
  });
  if (JSON.stringify(rowsOf("Sources")) !== JSON.stringify(inputs.map((f) => [f.name, f.source, f.version, f.sha256, f.rows]))) no("the sources sheet isn't the list of files I put in");
  return wrong.length ? { ok: false, wrong } : { ok: true, sheets, totals: { bankClose, bookClose, matched: rowsOf("Matched").length, open, supplierDifferences } };
}
