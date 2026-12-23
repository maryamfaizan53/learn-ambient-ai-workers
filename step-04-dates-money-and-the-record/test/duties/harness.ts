// Test harness for the bills duty: sandbox sources read from the generated bundle for one tenant (the token decides
// the tenant, as in the sources Worker), recorded model proposals, and a notification log. No key, no network.
import bundle from "../../sources/src/bundle.generated.json" with { type: "json" };
import { DISAGREEMENT_RULE } from "../../src/duties/disagreement-rule.ts";
import type { BillsDeps, DisagreementRule, Event, Proposal } from "../../src/duties/bills.ts";
import type { Records } from "../../src/records/index.ts";
import type { SourcesClient, SourceItem, SourceTool } from "../../src/sources/client.ts";

const KIND: Record<SourceTool, string> = { mail_search: "message", bank_transactions: "bank_row", calendar_list: "calendar_change", documents_read: "document_change" };
type BundleItem = SourceItem & { tenant: string; kind: string; scenario?: string };

/** Sources for one tenant, with optional changes to the items (a late feed, a missing forecast...). */
export function fakeSources(tenant: string, edit: (items: BundleItem[]) => BundleItem[] = (i) => i): SourcesClient & { calls: number } {
  const items = edit(structuredClone((bundle as { items: BundleItem[] }).items).filter((i) => i.tenant === tenant));
  const s = {
    calls: 0,
    async call(tool: SourceTool, args: { as_of: string }) {
      s.calls++;
      return items.filter((i) => i.kind === KIND[tool] && Date.parse(i.at) <= Date.parse(args.as_of)).map(({ tenant: _t, scenario: _s, ...i }) => ({ ...i, kind: i.kind }) as SourceItem);
    },
    async close() {},
  };
  return s;
}

/** Returns the recorded proposals in order; counts the calls. */
export function recordedModel(answers: (Proposal | "refuse")[]) {
  const m = {
    calls: 0,
    prompts: [] as string[],
    propose: async (_system: string, user: string) => {
      m.prompts.push(user);
      const a = answers[Math.min(m.calls++, answers.length - 1)];
      return a === "refuse" ? ({ ok: false, refusal: { kind: "schema", detail: "recorded refusal" } } as const) : ({ ok: true, value: structuredClone(a) } as const);
    },
  };
  return m;
}

export const DRAFT_KEEP_FRIDAY = "Dear Asif, thank you for letting us know. Could Metro Flour keep the current terms for invoice MF-2291, so that it is paid on 5 March as planned? Kind regards, Nadia";
export const DRAFT_MONDAY = "Dear Asif, thank you for your note. Could Metro Flour accept payment of invoice MF-2291 on 8 March? Kind regards, Nadia";

/** What a good model proposes at 08:00, plus one option that must be dropped (a Saturday). */
export const AT_0800: Proposal = {
  options: [
    { id: "pay-thursday", kind: "pay_on", invoice: "MF-2291", date: "2027-03-04" },
    { id: "ask-keep-friday", kind: "ask_supplier_to_accept", invoice: "MF-2291", date: "2027-03-05", draft: DRAFT_KEEP_FRIDAY },
    { id: "pay-saturday", kind: "pay_on", invoice: "MF-2291", date: "2027-03-06" },
  ],
};
/** At 08:30, after the oven repair: the old options again, and the Monday ask. */
export const AT_0830: Proposal = {
  options: [
    { id: "pay-thursday", kind: "pay_on", invoice: "MF-2291", date: "2027-03-04" },
    { id: "pay-friday-in-run", kind: "pay_on", invoice: "MF-2291", date: "2027-03-05" },
    { id: "ask-pay-monday-8-march", kind: "ask_supplier_to_accept", invoice: "MF-2291", date: "2027-03-08", draft: DRAFT_MONDAY },
  ],
};

export const TERMS: Event = { key: "<terms-2027-03-03@metroflour.example.com>", source_id: "sb-mail-metro-flour-terms", kind: "message", at: "2027-03-03T08:00:00+05:00", summary: "Metro Flour: invoices must be paid by Thursday 4 March or the next delivery is cash on delivery", from: "asif.raza@metroflour.example.com" };
export const OVEN: Event = { key: "sb-bank-row-oven-repair", source_id: "sb-bank-row-oven-repair", kind: "bank_row", at: "2027-03-03T08:30:00+05:00", summary: "Debit of 60,000 for an oven repair" };

export const PENDING: DisagreementRule = { status: "pending-design-call", actions: {} };

export function deps(over: Partial<BillsDeps> & { records: Records; propose: BillsDeps["propose"] }, notes: { taskId: string; revision: number; text: string }[]): BillsDeps {
  return { orgId: "sunrise-bakery", sources: fakeSources("sunrise-bakery"), rule: DISAGREEMENT_RULE, notify: (n) => notes.push(n), privateWords: ["Dr. Haroon", "Haroon"], ...over };
}
