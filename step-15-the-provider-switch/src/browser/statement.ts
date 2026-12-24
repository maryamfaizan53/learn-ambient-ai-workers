// Step 13: a supplier's statement, from a page to checked figures. The page is untrusted: the model turns its text into
// this shape, and code then finds every figure again in the page's own table, under a heading it knows. A figure it
// can't find is not a figure. Nothing here can change a bill, a payee or a task.
import { z } from "zod";
import type { Books } from "../money/ledger.ts";
import { pakistanDate } from "../money/index.ts";
import { dataBlock, DATA_RULE } from "../quarantine/data-block.ts";
import type { View } from "./driver.ts";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const Statement = z.strictObject({
  statement_date: day,
  invoices: z.array(z.strictObject({ invoice: z.string().regex(/^[A-Z]{2,4}-\d{2,5}$/), due: day, amount_pkr: z.number().int().positive() })).max(100),
  total_pkr: z.number().int().nonnegative(),
});
export type Statement = z.infer<typeof Statement>;

export const READ_SYSTEM = `You read a supplier's statement of account and copy its figures. Answer with one JSON object only:
{"statement_date": "YYYY-MM-DD", "invoices": [{"invoice": the invoice number, "due": "YYYY-MM-DD", "amount_pkr": the amount due in whole rupees}], "total_pkr": the total due}.
Copy every open invoice on the page and nothing else. Never add up, correct or guess a figure.
${DATA_RULE}`;
export type Reader = (system: string, user: string) => Promise<{ ok: true; value: Statement } | { ok: false; why: string }>;
export const readPrompt = (text: string) => dataBlock("the statement page", text.slice(0, 12_000));

/** Headings this worker knows. A redesign that renames or moves them stops the duty; it is never read by position. */
const HEADS = { invoice: /^invoice( (no\.?|number))?$/i, due: /^due( date)?$/i, amount: /^(amount due|balance due)( \(PKR\))?$/i };
const rupees = (s: string) => (/^(PKR |Rs\.? ?)?\d{1,3}(,\d{3})*$|^\d+$/.test(s.trim()) ? Number(s.replace(/[^\d]/g, "")) : undefined);

/** Every reason the model's reading doesn't stand on the page. Empty: it does. */
export function checkReading(s: Statement, v: View): string[] {
  const table = v.tables.find((t) => Object.values(HEADS).every((h) => t.head.filter((x) => h.test(x)).length === 1));
  if (!table) return ["the page has no table with the headings I know (invoice, due, amount due)"];
  const col = { invoice: table.head.findIndex((h) => HEADS.invoice.test(h)), due: table.head.findIndex((h) => HEADS.due.test(h)), amount: table.head.findIndex((h) => HEADS.amount.test(h)) };
  const out: string[] = [];
  const rows = table.rows.map((r) => ({ invoice: r[col.invoice] ?? "", due: r[col.due] ?? "", amount: rupees(r[col.amount] ?? "") }));
  for (const r of rows) {
    if (r.amount === undefined) { out.push(`${r.invoice || "a line"} has no amount I can read`); continue; }
    const mine = s.invoices.filter((x) => x.invoice === r.invoice);
    if (mine.length !== 1 || mine[0].due !== r.due || mine[0].amount_pkr !== r.amount) out.push(`${r.invoice || "a line"} was not read as the page shows it`);
  }
  for (const x of s.invoices) if (!rows.some((r) => r.invoice === x.invoice)) out.push(`${x.invoice} isn't in the page's table`);
  if (new Set(rows.map((r) => r.invoice)).size !== rows.length) out.push("the page lists one invoice twice");
  const sum = rows.reduce((n, r) => n + (r.amount ?? 0), 0);
  const total = /\btotal due:?\s*((?:PKR |Rs\.? ?)?[\d,]+)/i.exec(v.text);
  if (!total || rupees(total[1]) !== s.total_pkr || sum !== s.total_pkr) out.push("the total isn't the sum of the lines");
  const at = /\bstatement date:?\s*(\d{4}-\d{2}-\d{2})/i.exec(v.text);
  if (!at || at[1] !== s.statement_date) out.push("the statement's date isn't the one on the page");
  return out;
}

export type Difference = { invoice: string; what: "amount" | "due" | "not-in-books" | "not-on-statement" | "paid-in-books"; statement: string; books: string; source: string | null };
const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;

/** The statement against this company's own bills from that supplier. Pure: it reports, it changes nothing. */
export function reconcile(s: Statement, b: Books, supplier: string, now: string): Difference[] {
  const today = pakistanDate(now);
  const bills = b.bills.filter((x) => x.supplier.trim().toLowerCase() === supplier.trim().toLowerCase());
  const paid = (invoice: string) => b.ledger.movements.find((m) => m.kind === "payment" && m.invoice === invoice && m.date < today);
  const out: Difference[] = [];
  for (const x of s.invoices) {
    const bill = bills.find((y) => y.invoice === x.invoice);
    if (!bill) { out.push({ invoice: x.invoice, what: "not-in-books", statement: `${rs(x.amount_pkr)}, due ${x.due}`, books: "no such bill", source: null }); continue; }
    const amount = bill.amount.minor / 100;
    if (bill.amount.currency !== "PKR" || amount !== x.amount_pkr) out.push({ invoice: x.invoice, what: "amount", statement: rs(x.amount_pkr), books: `${bill.amount.currency === "PKR" ? rs(amount) : `${bill.amount.currency} ${amount}`}`, source: bill.source });
    if (bill.due !== x.due) out.push({ invoice: x.invoice, what: "due", statement: `due ${x.due}`, books: `due ${bill.due}`, source: bill.source });
    const p = paid(x.invoice);
    if (p) out.push({ invoice: x.invoice, what: "paid-in-books", statement: `${rs(x.amount_pkr)} still open`, books: `paid on ${p.date}`, source: p.source });
  }
  for (const y of bills) if (!paid(y.invoice) && !s.invoices.some((x) => x.invoice === y.invoice)) out.push({ invoice: y.invoice, what: "not-on-statement", statement: "not listed", books: `${rs(y.amount.minor / 100)}, due ${y.due}`, source: y.source });
  return out;
}

export const differenceLines = (d: Difference[]) => d.map((x) => `- ${x.invoice}: ${x.statement} on the statement; ${x.books} in your books${x.source ? ` [${x.source}]` : ""}`);
