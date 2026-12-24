// Step 11 (and 13, the remittance advice): the worker's consequential actions, and what the owner is shown before she approves one. Code writes every
// parameter from the task's own records (the option, the draft as she left it, the approved run), never from a request.
// The hash covers the company, duty, task, revision, option, action, every parameter and the version of every source
// behind it, so any change to any of them is a different hash.
import { z } from "zod";
import { checkDraft } from "../duties/bills.ts";
import { signatureFor, type Introduction } from "../identity/introduction.ts";
import { signsAsPerson } from "../identity/email-out.ts";
import type { Principal } from "../identity/principals.ts";
import { booksFrom, type Books, type SourceRow } from "../money/ledger.ts";
import { pakistanDate, show, verifyOption, weekday, type Option } from "../money/index.ts";
import type { Draft, Task } from "../records/index.ts";
import type { SourcesClient, SourceTool } from "../sources/client.ts";
import { ADVICE, adviceFor, AdviceParams } from "../browser/advice.ts";
import { browserFileOf } from "../browser/company-file.ts";
import { canonical, sha256 } from "./hash.ts";

export { canonical, sha256 };

export const Params = {
  "send-supplier-reply": z.strictObject({ from: z.email(), to: z.email(), subject: z.string().min(1).max(200), body: z.string().min(1).max(4000), invoice: z.string() }),
  "change-payment-run": z.strictObject({ run: z.string(), run_date: z.string(), change: z.literal("remove"), invoice: z.string(), supplier: z.string(), amount_pkr: z.number().int().positive() }),
  [ADVICE]: AdviceParams,
} as const;
export type ActionName = keyof typeof Params;
export const isAction = (a: string): a is ActionName => Object.hasOwn(Params, a);

export type SourceVersions = [id: string, digest: string][];
export type Prepared = { action: ActionName; params: Record<string, unknown>; amountPkr: number; hash: string; sources: SourceVersions; say: string };
/** Step 13: tell a supplier, on its own portal, that the approved run paid its bill. It moves no money. */
export type AdviceOption = { id: string; kind: "advice"; invoice: string; date: string; portal: string; supplier: string };
export type Preparation = { ok: true; option: Option | AdviceOption; actions: Prepared[] } | { ok: false; reason: string };

export type Bound = { tenant: string; duty: string; task: string; revision: number; option: string; action: string; params: unknown; sources: SourceVersions };
export const revisionHash = (b: Bound) => sha256(canonical(b));

const TOOLS: SourceTool[] = ["bank_transactions", "documents_read", "mail_search"];
const domain = (a: string) => a.split("@")[1]?.toLowerCase() ?? "";

/**
 * The sources behind a decision about a bill: every bank row and document (the balance, the bills, the run, payroll, the
 * forecast) and every email from the supplier. A copy delivered twice is one version. Calendar entries and other
 * people's mail aren't behind it, so a newsletter doesn't cost her a second approval.
 */
export async function versionsOf(rows: SourceRow[], supplier: string): Promise<SourceVersions> {
  const behind = rows.filter((r) => r.kind !== "message" || (!!supplier && domain(String(r.from ?? "")) === domain(supplier)));
  const seen = new Map<string, [string, string]>();
  for (const { at: _at, ...r } of behind) {
    const d = (await sha256(canonical(r))).slice(0, 16);
    seen.set(`${r.source_id} ${d}`, [r.source_id, d]);
  }
  return [...seen.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, x]) => x);
}

/** What changed between two sets of versions, in words. */
export function changedSince(then: SourceVersions, now: SourceVersions): string[] {
  const has = (s: SourceVersions, [id, d]: [string, string]) => s.some(([i, x]) => i === id && x === d);
  const ids = new Set([...now.filter((x) => !has(then, x)), ...then.filter((x) => !has(now, x))].map(([id]) => id));
  return [...ids].sort();
}

const CLOSING = /[\s,.]*\n?\s*(?:(?:kind |best |warm )?regards|sincerely|thanks|yours[\w ]*|shukriya),?\s*\n?\s*[\p{L} .'-]{2,40}\s*$/iu;

type StoredOption = Option & { draft?: string; recipient?: string; unchecked?: string[] };
export type PrepareDeps = { sources: SourcesClient; now(): string; introduction: Introduction; company: string; privateWords?: string[] };

/** The actions one option means, from the records and the sources as they are now; or why it can't be approved. */
export async function prepare(d: PrepareDeps, p: Principal, t: Task, drafts: Draft[], optionId: string): Promise<Preparation> {
  const no = (reason: string): Preparation => ({ ok: false, reason });
  const o = (t.latest.options as (StoredOption | AdviceOption)[]).find((x) => x.id === optionId);
  if (!o) return no("that isn't one of this revision's options");
  const now = d.now();
  const rows = (await Promise.all(TOOLS.map((x) => d.sources.call(x, { as_of: now })))).flat() as SourceRow[];
  const books = booksFrom(rows, now);
  if (o.kind === "advice") return advicePrepared(p, t, o, books, await versionsOf(rows, ""), now);
  const surprise = books.problems.filter((x) => !o.unchecked?.includes(x.kind));
  if (surprise.length || !books.payroll) return no(`the figures can't be checked now: ${surprise.map((x) => x.detail).join("; ") || "no payroll document"}`);
  const option: Option = { id: o.id, kind: o.kind, invoice: o.invoice, date: o.date };
  const v = verifyOption(option, { ledger: books.ledger, payroll: books.payroll, bills: books.bills, now });
  if (!v.ok) return no(`this option no longer passes the checks: ${v.reasons.join("; ")}`);
  if (o.kind === "pay_on") return no(`I can't make a payment. ${books.ledger.movements.some((m) => m.kind === "payment" && m.invoice === o.invoice && m.date === o.date) ? `${o.invoice} is already in that day's approved run.` : `If you pay ${o.invoice} yourself on ${o.date}, take it out of the approved run too, or it is paid twice.`}`);

  const bill = books.bills.find((b) => b.invoice === o.invoice)!;
  const draft = drafts.find((x) => x.status === "draft" && x.revision === t.currentRevision && x.id === `${t.id}-r${t.currentRevision}-${o.id}`);
  if (!draft) return no("there is no draft to send for this option");
  if (!p.address) return no("the worker has no email address of its own yet");
  if (d.introduction.status !== "decided") return no("how the worker introduces itself isn't decided yet (step 10), so it sends nothing");
  // A closing in a person's name goes: the message is the worker's, and its own signature says so. She approves the result.
  const text = draft.body.trim().replace(CLOSING, "").trimEnd();
  const closed = /[.!?]$/.test(text) ? text : `${text}.`;
  if (signsAsPerson(closed, p)) return no("the draft is signed as a person; take the name off and I'll sign as the worker");
  const wrong = checkDraft(closed, option, books, d.privateWords ?? []);
  if (wrong.length) return no(`the draft can't go out: ${wrong.join("; ")}`);
  const body = `${closed}\n\n--\n${signatureFor(d.introduction, { company: d.company, person: p.accountable.name, contact: p.accountable.email }, t.duty)}`;

  const sources = await versionsOf(rows, draft.recipient);
  const amountPkr = bill.amount.minor / 100;
  const list: Omit<Prepared, "hash" | "sources">[] = [
    { action: "send-supplier-reply", amountPkr, params: { from: p.address, to: draft.recipient, subject: `Invoice ${o.invoice}`, body, invoice: o.invoice }, say: `Send this reply to ${draft.recipient}, from ${p.address}` },
  ];
  // The approved run still pays the bill on the old date: taking it out is a second action, with its own approval.
  for (const m of books.ledger.movements.filter((m) => m.kind === "payment" && m.invoice === o.invoice && m.date !== o.date)) {
    list.push({ action: "change-payment-run", amountPkr, params: { run: m.source, run_date: m.date, change: "remove", invoice: o.invoice, supplier: bill.supplier, amount_pkr: amountPkr }, say: `Take ${o.invoice} (${bill.supplier}, Rs ${show(bill.amount)}) out of ${weekday(m.date)} ${m.date}'s payment run` });
  }
  const actions: Prepared[] = [];
  for (const a of list) {
    const params = Params[a.action].parse(a.params) as Record<string, unknown>;
    actions.push({ ...a, params, sources, hash: await revisionHash({ tenant: p.orgId, duty: t.duty, task: t.id, revision: t.currentRevision, option: o.id, action: a.action, params, sources }) });
  }
  return { ok: true, option, actions };
}

/** Step 13: the advice for one line of the approved run, from the records and the sources as they are now. */
async function advicePrepared(p: Principal, t: Task, o: AdviceOption, books: Books, sources: SourceVersions, now: string): Promise<Preparation> {
  const no = (reason: string): Preparation => ({ ok: false, reason });
  const portal = browserFileOf(p.orgId).portals.find((x) => x.id === o.portal && x.supplier === o.supplier && x.submits.includes("remittance-advice"));
  if (!portal) return no("this company has no such portal to send an advice to");
  const paid = books.ledger.movements.filter((m) => m.kind === "payment" && m.invoice === o.invoice && m.date === o.date);
  const bill = books.bills.find((b) => b.invoice === o.invoice && b.supplier === o.supplier);
  if (paid.length !== 1 || !bill) return no(`the approved run no longer pays ${o.invoice} on ${o.date}`);
  if (o.date > pakistanDate(now)) return no(`${o.invoice} isn't paid until ${o.date}`);
  const amountPkr = -paid[0].amount.minor / 100;
  if (bill.amount.currency !== "PKR" || bill.amount.minor / 100 !== amountPkr || !Number.isInteger(amountPkr)) return no(`the run and the invoice give different amounts for ${o.invoice}`);
  const params = AdviceParams.parse(await adviceFor({ orgId: p.orgId, task: t.id, revision: t.currentRevision, portal: portal.id, account: portal.account, invoice: o.invoice, amount_pkr: amountPkr, paid_on: o.date })) as Record<string, unknown>;
  const hash = await revisionHash({ tenant: p.orgId, duty: t.duty, task: t.id, revision: t.currentRevision, option: o.id, action: ADVICE, params, sources });
  return { ok: true, option: o, actions: [{ action: ADVICE, params, amountPkr, hash, sources, say: `Upload this payment advice to ${o.supplier}'s portal, once: ${o.invoice}, Rs ${amountPkr.toLocaleString("en-US")}, paid on ${o.date}` }] };
}
