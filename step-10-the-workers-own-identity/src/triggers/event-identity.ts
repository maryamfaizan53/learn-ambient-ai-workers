// Step 6: what counts as "the same event", per source. MY DESIGN CALL (NOTES.md, Decisions, option B, 23 Dec 2026): each
// source's own ID and nothing guessed from the content. The same Message-ID is the same email; two emails that only mean
// the same are not. The same bank row ID is the same transaction; the same amount on the same day is not. The same
// invoice number from the same supplier is one invoice: one bill in the books (src/money/ledger.ts) and one task
// (src/duties/bills.ts), though a second email about it is still read. An item with no ID is never judged by the worker:
// it asks the owner (src/triggers/intake.ts).
export type Source = "mail" | "bank" | "documents" | "calendar";

export type IdentityRule = {
  status: "pending-design-call" | "decided";
  /** For each source, which field of the item names the event. */
  mail: "message_id";
  bank: "source_id";
  documents: "source_id-and-version";
  calendar: "source_id-and-version";
  /** What makes two invoices the same one. */
  invoice: "supplier-and-number";
  /** An item whose source gave it no ID. */
  no_id: "ask-owner" | "refuse";
};

export const EVENT_IDENTITY: IdentityRule = {
  status: "decided",
  mail: "message_id",
  bank: "source_id",
  documents: "source_id-and-version",
  calendar: "source_id-and-version",
  invoice: "supplier-and-number",
  no_id: "ask-owner",
};

export type SourceItemLike = { kind: string; source_id: string; message_id?: string; version?: string | number; at: string };

export const sourceOf = (kind: string): Source | undefined => ({ message: "mail", bank_row: "bank", document_change: "documents", calendar_change: "calendar" }) [kind] as Source | undefined;

/** The source event ID of an item under the rule, or why it has none (an ID is never guessed). `source` is there when the item is of a known kind. */
export function sourceEventId(item: SourceItemLike, rule: IdentityRule = EVENT_IDENTITY): { ok: true; source: Source; id: string } | { ok: false; reason: string; source?: Source } {
  const source = sourceOf(item.kind);
  if (!source) return { ok: false, reason: `unknown kind "${item.kind}"` };
  if (source === "mail") {
    const id = item.message_id?.trim();
    return id && /^<[^<>\s]+@[^<>\s]+>$/.test(id) ? { ok: true, source, id: id.toLowerCase() } : { ok: false, source, reason: "a message without a Message-ID" };
  }
  if (!item.source_id) return { ok: false, source, reason: `a ${source} item without an ID` };
  const field = rule[source];
  const id = field === "source_id-and-version" ? `${item.source_id}@${item.version ?? item.at}` : item.source_id;
  return { ok: true, source, id };
}

/** The event key: duty + source + source event ID. The tenant is the row's org_id, set from identity, never from here. */
export const eventKey = (duty: string, source: Source, id: string) => `${duty}/${source}/${id}`;
