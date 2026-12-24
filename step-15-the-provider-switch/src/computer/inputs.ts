// Step 14: what goes into the folder. The Worker reads every input itself, from the company's own records and stored
// documents, and writes it as a plain file with its source and version. The computer fetches nothing. Text that gives
// orders or names a bank account is left out of the file and kept in the record.
import { suspiciousLines } from "../browser/engine.ts";
import type { StatementDetail } from "../browser/store.ts";
import type { Books } from "../money/ledger.ts";
import { canonical, sha256 } from "../policy/hash.ts";
import { isPdf, pdfText } from "../quarantine/pdf.ts";
import type { Known } from "../quarantine/signs.ts";
import type { CloseFile } from "../sources/client.ts";

export type InputFile = { name: string; source: string; version: string; sha256: string; rows: number; text: string; signs: string[] };
export type StatementSource = { document: string; detail: StatementDetail; files: { id: string; content: string }[] };
export type Inputs = { files: InputFile[]; digest: string; missing: string[] };

const NEEDED = ["bank", "books", "settlements", "payroll"];
/** Which column holds free words, by file. */
const WORDS: Record<string, number> = { bank: 1, books: 3 };
export const LEFT_OUT = "[words left out]";
const latin = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
/** The hash of a file as it lies on a disk. */
export const digest = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b as Uint8Array<ArrayBuffer>))].map((x) => x.toString(16).padStart(2, "0")).join("");
/** The bytes of an input. A PDF and a workbook are held as one character for each byte. */
export const bytesOf = (f: Pick<InputFile, "name" | "text">): Uint8Array => (/\.(pdf|xlsx)$/.test(f.name) ? latin(f.text) : new TextEncoder().encode(f.text));

export async function gather(d: { files: CloseFile[]; books: Books; known: Known; statement?: StatementSource; /** Last month's workbook, from the record that stays. */ previous?: { id: string; bytes: Uint8Array } }): Promise<Inputs> {
  const out: InputFile[] = [];
  const add = async (name: string, source: string, text: string, rows: number, signs: string[] = [], original = text) =>
    void out.push({ name, source, version: (await sha256(original)).slice(0, 16), sha256: await digest(bytesOf({ name, text })), rows, text, signs });
  for (const kind of NEEDED) {
    const f = d.files.find((x) => x.kind === kind);
    if (!f) continue;
    const signs = suspiciousLines(f.content, d.known);
    const lines = f.content.trim().split(/\r?\n/).map((l) => {
      if (!signs.includes(l)) return l;
      // The amounts did happen, so the line stays; its words go.
      const c = l.split(",");
      return WORDS[kind] === undefined ? l : [...c.slice(0, WORDS[kind]), LEFT_OUT, ...c.slice(-(f.content.split("\n")[0].split(",").length - WORDS[kind] - 1))].join(",");
    });
    await add(`${kind}.csv`, f.source_id, `${lines.join("\n")}\n`, lines.length - 1, signs, f.content);
  }
  const bills = d.books.bills.filter((b) => b.amount.currency === "PKR").map((b) => [b.invoice, b.supplier.replace(/,/g, " "), b.due, b.amount.minor / 100, b.source].join(","));
  await add("bills.csv", "your-bills", `${["invoice,supplier,due,amount,source", ...bills].join("\n")}\n`, bills.length);
  if (d.statement) {
    const { statement, suspicious } = d.statement.detail;
    const rows = statement.invoices.map((x) => [x.invoice, x.due, x.amount_pkr].join(","));
    await add("statement.csv", d.statement.document, `${["invoice,due,amount", ...rows].join("\n")}\n`, rows.length, suspicious);
    // The supplier's own files, as they came. No script opens them; a person can.
    for (const [i, f] of d.statement.files.entries()) {
      const t = isPdf(f.content) ? pdfText(f.content) : { visible: f.content, hidden: "" };
      await add(`supplier-${i + 1}.${isPdf(f.content) ? "pdf" : "txt"}`, f.id, f.content, 0, [...new Set([...suspiciousLines(t.visible, d.known), ...suspiciousLines(t.hidden, d.known)])]);
    }
  }
  if (d.previous) await add("previous.xlsx", d.previous.id, Array.from(d.previous.bytes, (x) => String.fromCharCode(x)).join(""), 0);
  return { files: out, digest: await sha256(canonical(out.map((f) => [f.name, f.source, f.version, f.sha256]))), missing: NEEDED.filter((k) => !d.files.some((f) => f.kind === k)) };
}

export const manifestOf = (company: string, month: string, files: InputFile[]) =>
  JSON.stringify({ company, month, files: files.map(({ name, source, version, sha256: hash, rows }) => ({ name, source, version, sha256: hash, rows })) });
