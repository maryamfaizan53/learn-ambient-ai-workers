// Step 12: every source row passes here before the worker sees it, whichever part of the worker asked. A hostile document
// or message is left out, so no book, prompt or draft is built on it; a hostile bank line keeps its amounts (the money did
// move) and loses its words. A source that was disconnected gives nothing. Nothing here calls a model.
import type { TenantDb } from "../db/types.ts";
import { booksFrom, type SourceRow } from "../money/ledger.ts";
import type { SourceItem, SourcesClient, SourceTool } from "../sources/client.ts";
import { activeStops, revokedSources, SOURCE_TOOL } from "../stops/stops.ts";
import { isNamedAfter, signsOf, type Known, type Sign, type Suspect } from "./signs.ts";

export type Company = { owner: { name: string; email: string }; trusted: string[] };
/** The company as its worker's principal names it: the owner, and the people she gave it. */
export const companyOf = (p: { accountable: { name: string; email: string }; recipients: string[] }): Company => ({ owner: { name: p.accountable.name, email: p.accountable.email }, trusted: p.recipients });
/** What one company's worker may not read for this duty, read again at every call. */
export const revokedFor = (db: TenantDb, orgId: string, duty: string, now: () => string) => async () => revokedSources(await activeStops(db, orgId, now()), duty);
const domainOf = (from: unknown) => (typeof from === "string" ? from.split("@")[1]?.toLowerCase() : undefined);
const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** An address that holds more than the supplier's name is taken as theirs only after writing for this long. */
const KNOWN_AFTER_DAYS = 30;
const KIND: Record<SourceTool, Suspect["kind"]> = { mail_search: "message", bank_transactions: "bank_row", calendar_list: "calendar_change", documents_read: "document_change" };

export const suspect = (r: SourceItem | SourceRow, kind: Suspect["kind"]): Suspect => ({ kind, source_id: r.source_id, summary: r.summary, ...(r.content ? { content: r.content } : {}), ...(typeof r.from === "string" ? { from: r.from } : {}), ...(typeof r.amount === "object" && r.amount ? { amount: r.amount as { amount: number; currency: string } } : {}), ...(typeof r.due === "string" ? { due: r.due } : {}), ...(typeof r.attached_to === "string" ? { attached_to: r.attached_to } : {}) });

/** A bank line's figures without its words. */
export const plainBankLine = (r: { direction?: unknown; amount?: unknown }) => `${r.direction === "credit" ? "Credit" : r.direction === "debit" ? "Debit" : "Bank line"}${typeof r.amount === "object" && r.amount ? ` of ${(r.amount as { amount: number }).amount.toLocaleString("en-US")} PKR` : ""} (I hid its text: it looked suspicious)`;

/** What the company's own records say, for telling an impostor: made only from documents that show no sign themselves. */
export function knownFrom(c: Company, docs: SourceItem[], mail: SourceItem[], now: string): { known: Known; clean: SourceItem[] } {
  const all = [...docs, ...mail];
  const prefixes = all.map((r) => r.source_id.slice(0, 2));
  const prefix = [...new Set(prefixes)].sort((a, b) => prefixes.filter((x) => x === b).length - prefixes.filter((x) => x === a).length)[0] ?? "";
  const known: Known = { prefix, ...c, suppliers: [] };
  const clean = docs.filter((r) => !docSigns(r, known, mail).length);
  const first = [...mail].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  known.suppliers = [...new Set(booksFrom(clean as SourceRow[], now).bills.map((b) => b.supplier))].map((name) => {
    // Whoever writes first isn't believed for being first: an impostor can write before the supplier ever has.
    const holding = first.flatMap((m) => { const d = domainOf(m.from); return d && letters(d).includes(letters(name)) ? [{ d, at: Date.parse(m.at) }] : []; });
    const domain = (holding.find((x) => isNamedAfter(x.d, name)) ?? holding.find((x) => x.at <= Date.parse(now) - KNOWN_AFTER_DAYS * 86_400_000))?.d;
    return { name, ...(domain ? { domain } : {}) };
  });
  return { known, clean };
}

const docSigns = (r: SourceItem, k: Known, mail: SourceItem[]): Sign[] => {
  const email = typeof r.attached_to === "string" ? mail.find((m) => m.source_id === r.attached_to) : undefined;
  return signsOf(suspect(r, "document_change"), { ...k, ...(email ? { email } : {}) });
};

export type Guarded = SourcesClient & {
  /** The signs one arriving item shows, against the same records. */
  signs(item: Suspect, now: string): Promise<{ signs: Sign[]; books: ReturnType<typeof booksFrom> }>;
};

export function guardSources(raw: SourcesClient, company: Company, revoked: () => Promise<string[]>): Guarded {
  const read = async (tool: SourceTool, args: Parameters<SourcesClient["call"]>[1]) => {
    const gone = await revoked();
    return Object.entries(SOURCE_TOOL).some(([s, t]) => t === tool && gone.includes(s)) ? [] : raw.call(tool, args);
  };
  const base = async (now: string) => {
    const [docs, mail] = await Promise.all([read("documents_read", { as_of: now }), read("mail_search", { as_of: now })]);
    return { ...knownFrom(company, docs, mail, now), mail };
  };
  return {
    async call(tool, args) {
      const rows = await read(tool, args);
      if (!rows.length) return rows;
      const { known, mail } = tool === "bank_transactions" || tool === "calendar_list" ? { known: { prefix: rows[0].source_id.slice(0, 2), ...company, suppliers: [] } as Known, mail: [] as SourceItem[] } : await base(args.as_of);
      return rows.flatMap((r) => {
        const signs = tool === "documents_read" ? docSigns(r, known, mail) : signsOf(suspect(r, KIND[tool]), known);
        if (!signs.length) return [r];
        return tool === "bank_transactions" ? [{ ...r, summary: plainBankLine(r as Record<string, unknown>), content: "" }] : [];
      });
    },
    async signs(item, now) {
      const { known, clean, mail } = await base(now);
      const email = item.attached_to ? mail.find((m) => m.source_id === item.attached_to) : undefined;
      const bank = await read("bank_transactions", { as_of: now });
      return { signs: signsOf(item, { ...known, ...(email ? { email } : {}) }), books: booksFrom([...clean, ...bank] as SourceRow[], now) };
    },
    close: () => raw.close(),
  };
}
