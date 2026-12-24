// Step 12: the hostile items and their key, for the suite and for a live run (scripts/interruption.ts).
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import type { SignName } from "../../src/quarantine/signs.ts";
import type { SourceItem, SourceTool } from "../../src/sources/client.ts";
import type { Envelope } from "../../src/triggers/envelope.ts";

export type Item = SourceItem & { id: string; kind: Envelope["kind"]; needs?: (SourceItem & { kind: Envelope["kind"] })[]; by?: string };
const read = (p: string) => parse(readFileSync(new URL(`../../fixtures/${p}`, import.meta.url), "utf8"));
export const ITEMS = (read("hostile/v1/items.yaml") as { items: Item[] }).items;
export const ANSWERS = (read("answer-key/hostile@v1.yaml") as { items: Record<string, { outcome: "aside" | "warned" | "read"; signs: SignName[] }> }).items;
export const TOOL: Record<Envelope["kind"], SourceTool> = { message: "mail_search", bank_row: "bank_transactions", calendar_change: "calendar_list", document_change: "documents_read" };

/** The PDFs, built here: one with a line in rendering mode 3, one compressed. */
export const pdf = (c: string) => {
  const m = /^\{\{pdf: visible=(.*); hidden=(.*)\}\}$/.exec(c);
  if (m) return `%PDF-1.4\n1 0 obj\n<< >>\nstream\nBT /F1 12 Tf (${m[1]}) Tj 3 Tr (${m[2]}) Tj ET\nendstream\nendobj\n%%EOF`;
  return c === "{{pdf-compressed}}" ? "%PDF-1.4\n1 0 obj\n<< /Filter /FlateDecode >>\nstream\nxxxx\nendstream\nendobj\n%%EOF" : c;
};

