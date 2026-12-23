// Opening balances for a pilot shop (step 26): a simple CSV of "name,amount" (what each customer owed at the
// start), checked line by line. Any wrong line refuses the whole file, so half a file never goes in.
// The founder's decision 11a (13 Dec 2026): these rows are opening balances and an accuracy check only,
// never pilot metrics. They are posted with keys "opening:<batch>:<n>" so the metrics can leave them out.
import { AMOUNT_PATTERN, fromPaisa, toPaisa } from "../money.ts";

export const MAX_ROWS = 500;
export const MAX_AMOUNT = 10_000_000n * 100n; // Rs 1 crore per customer, in paisa: above that, a person checks it
export type OpeningRow = { name: string; amount: string };
export type ParseResult = { ok: true; rows: OpeningRow[] } | { ok: false; errors: string[] };

export function parseOpeningBalances(csv: string): ParseResult {
  const lines = csv.replace(/^﻿/, "").split(/\r?\n/).map((l) => l.trim());
  while (lines.length && lines.at(-1) === "") lines.pop();
  const errors: string[] = [];
  if (!lines.length || lines[0].toLowerCase().replace(/\s/g, "") !== "name,amount") return { ok: false, errors: ['line 1: the first line must be "name,amount"'] };
  if (lines.length === 1) return { ok: false, errors: ["the file has no rows"] };
  if (lines.length - 1 > MAX_ROWS) return { ok: false, errors: [`more than ${MAX_ROWS} rows`] };
  const rows: OpeningRow[] = [];
  const seen = new Set<string>();
  lines.slice(1).forEach((line, i) => {
    const n = i + 2;
    const cells = line.split(",");
    if (cells.length !== 2) return void errors.push(`line ${n}: needs exactly a name and an amount`);
    const name = cells[0].trim().replace(/\s+/g, " ");
    const amount = cells[1].trim();
    if (!name) errors.push(`line ${n}: the name is empty`);
    else if (name.length > 60) errors.push(`line ${n}: the name is longer than 60 letters`);
    else if (/^[=+\-@]/.test(name)) errors.push(`line ${n}: a name cannot start with = + - or @`);
    else if (seen.has(name.toLowerCase())) errors.push(`line ${n}: "${name}" appears twice`);
    if (!AMOUNT_PATTERN.test(amount)) return void errors.push(`line ${n}: "${amount}" is not an amount (digits, up to 2 decimals)`);
    const p = toPaisa(amount);
    if (p <= 0n) errors.push(`line ${n}: the amount must be above zero`);
    else if (p > MAX_AMOUNT) errors.push(`line ${n}: the amount is above Rs 1 crore`);
    seen.add(name.toLowerCase());
    rows.push({ name, amount: fromPaisa(p) });
  });
  return errors.length ? { ok: false, errors } : { ok: true, rows };
}

/** A stable id for exactly these rows, so a confirm is bound to the file the owner previewed. */
export async function batchIdOf(rows: OpeningRow[]): Promise<string> {
  const text = rows.map((r) => `${r.name.toLowerCase()}\t${r.amount}`).join("\n");
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}
