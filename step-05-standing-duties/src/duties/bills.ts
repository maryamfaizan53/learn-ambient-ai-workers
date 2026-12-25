// Step 4: the bills duty ("Watch my bills and deadlines"). The model proposes options as structured output, through
// the port; src/money/ checks every one and drops those that fail, with the reason kept on the task revision. Tasks,
// revisions and drafts live in Neon (src/records/), so a restart reloads the open task before any model call and
// never notifies twice. Nothing is paid or sent: the worker prepares, the owner decides.
import { z } from "zod";
import { booksFrom, type Books, type Problem, type SourceRow } from "../money/ledger.ts";
import { pakistanDate, runKeepsPayroll, show, verifyOption, weekday, type Figure, type Option, type Verdict } from "../money/index.ts";
import type { Records, Task } from "../records/index.ts";
import type { SourcesClient, SourceTool } from "../sources/client.ts";
import { covers } from "./duties.ts";
import type { DutyStore } from "./store.ts";

export const DUTY = "watch-bills";

/** What the founder decided to do when the figures can't be checked (step 4 design call). Pending = refuse. */
export type DisagreementRule = { status: "pending-design-call" | "decided"; actions: Partial<Record<Problem["kind"], "refuse" | "offer-unchecked" | "ask-owner">> };

/** The model's proposal: options and, for each "ask the supplier" option, a draft reply. */
export const Proposal = z.strictObject({
  options: z.array(
    z.strictObject({
      id: z.string().regex(/^[a-z0-9-]+$/),
      kind: z.enum(["pay_on", "ask_supplier_to_accept"]),
      invoice: z.string(),
      date: z.string(),
      draft: z.string().optional(),
    }),
  ).max(5),
});
export type Proposal = z.infer<typeof Proposal>;

export type Event = { key: string; source_id: string; kind: "message" | "bank_row"; summary: string; at: string; from?: string; routine?: boolean; amountPkr?: number };
export type Checkpoint = "after-task-written" | "after-notified" | "after-model-answered" | "after-revision-written" | "after-drafts-written";

export type BillsDeps = {
  orgId: string; // from the verified identity, never from the event
  records: Records;
  sources: SourcesClient;
  /** Asks the model for a proposal through the port; returns undefined when the port refused. */
  propose: (system: string, user: string) => Promise<{ ok: true; value: Proposal } | { ok: false; refusal: { kind: string; detail: string } }>;
  rule: DisagreementRule;
  /** Called once per notification the record claimed. */
  notify?: (n: { taskId: string; revision: number; text: string }) => void;
  /** Tests only: crash at a point, to prove the restart. */
  crashAt?: Checkpoint;
  /** The duty record (step 5). When given, the duty must be active and the event inside its scope. */
  duties?: DutyStore;
  /** Words a draft to a supplier must never hold (the private entry, internal figures). */
  privateWords?: string[];
};

class Crash extends Error {}
const at = (d: BillsDeps, c: Checkpoint) => {
  if (d.crashAt === c) throw new Crash(`crashed at ${c}`);
};
export const isCrash = (e: unknown) => e instanceof Crash;

const TOOLS: SourceTool[] = ["mail_search", "bank_transactions", "calendar_list", "documents_read"];
async function readBooks(d: BillsDeps, now: string): Promise<{ books: Books; rows: SourceRow[] }> {
  const rows = (await Promise.all(TOOLS.map((t) => d.sources.call(t, { as_of: now })))).flat() as SourceRow[];
  return { books: booksFrom(rows, now), rows };
}

export const SYSTEM = `You help a small business owner keep her bills, payroll and close on time. You propose options; code checks every
figure and date, so never compute balances yourself. Answer with one JSON object only: {"options": [...]}.
Each option: {"id": short-kebab-id, "kind": "pay_on" | "ask_supplier_to_accept", "invoice": the invoice number, "date": YYYY-MM-DD,
"draft": for ask_supplier_to_accept only, a short polite reply to the supplier proposing that date}.
Every date, also one you ask a supplier to accept, must be a bank day (Monday to Friday) that hasn't passed. Payroll comes first:
the balance on payday must still cover it, and no payment may take the balance below zero. Money that is expected can be counted from its date.
When a supplier changes its terms, look first at paying on the last listed day that meets
the date it now asks for, so the money stays with the owner as long as it can, and at asking it to keep the date already approved,
then at asking it for a later one. Code lists the days on which each bill can be paid: use only those, and when you ask for a later day,
ask for the earliest one listed, so the supplier waits no longer than it must. A payment after a bill's due date needs the supplier's yes,
so it is always an ask, never a pay_on. Use an invoice number only as it is listed under Bills.
Never change or remove anything from an approved payment run; an option only proposes. A draft to a supplier must never mention
the owner's balance, payroll, forecasts, other payments, repairs or private appointments: only the invoice and the date.`;

/** The bank days in the next two weeks on which a bill can be paid in full, by the same check an option gets: dates and balances are code's work. */
function daysFor(x: Books["bills"][number], b: Books, now: string): string[] {
  const payroll = b.payroll;
  if (!payroll) return [];
  const from = Date.parse(`${pakistanDate(now)}T00:00:00Z`);
  const days = Array.from({ length: 14 }, (_, i) => new Date(from + i * 86_400_000).toISOString().slice(0, 10));
  return days.filter((date) => verifyOption({ id: "day", kind: "pay_on", invoice: x.invoice, date }, { ledger: b.ledger, payroll, bills: b.bills, now }).ok);
}

/** Those days for every bill, for the model. No figure is shown. */
const payableDays = (b: Books, now: string): string =>
  b.bills.map((x) => `- ${x.invoice}: ${daysFor(x, b, now).slice(0, 5).map((d) => `${weekday(d)} ${d}`).join(", ") || "none in the next two weeks"}`).join("\n") || "- none";

/**
 * After the due date, the supplier decides: a later payment is never offered as if it were settled, and the supplier is asked for
 * the first day that works. A bill that is overdue already may be paid without asking. `kept`: a day she has on offer may stay.
 */
function lateReasons(o: Option, b: Books, now: string, kept: boolean): string[] {
  const bill = b.bills.find((x) => x.invoice === o.invoice);
  if (!bill || o.date <= bill.due) return [];
  if (o.kind === "pay_on") return bill.due < pakistanDate(now) ? [] : [`${bill.invoice} is due on ${weekday(bill.due)} ${bill.due}, so a later payment needs the supplier's yes: ask it, with a draft`];
  const first = kept ? undefined : daysFor(bill, b, now).find((d) => d > bill.due);
  return first && first < o.date ? [`${bill.invoice} can be paid on ${weekday(first)} ${first} already: ask for that day`] : [];
}

function userPrompt(b: Books, now: string, why: string, event: Event): string {
  const bills = b.bills.map((x) => `- ${x.invoice} (${x.supplier}), ${show(x.amount)} PKR, due ${weekday(x.due)} ${x.due} [${x.source}]`).join("\n");
  const run = b.ledger.movements.filter((m) => m.kind === "payment").map((m) => `- ${m.label} on ${m.date} [${m.source}]`).join("\n");
  const expected = b.ledger.movements.filter((m) => m.kind === "expected").map((m) => `- ${show(m.amount)} PKR, ${m.label}, on ${weekday(m.date)} ${m.date} [${m.source}]`).join("\n");
  return `Now: ${now} (Pakistan time). ${why}\nEvent [${event.source_id}]: ${event.summary}\nBills:\n${bills}\nApproved payment run:\n${run || "- none"}\nMoney expected:\n${expected || "- none"}\nPayroll: ${b.payroll ? `${show(b.payroll.amount)} PKR on ${weekday(b.payroll.date)} ${b.payroll.date}` : "unknown"}.\nSame-day transfers must be submitted by 15:00 Pakistan time on a bank day (Monday to Friday).\nDays on which a bill can be paid, checked by code (payroll covered, no balance below zero; the first five):\n${payableDays(b, now)}\nPropose up to three options for the bill this is about.`;
}

/** Checks a draft: only the option's invoice and date, and none of the words that must stay in the bakery. */
export function checkDraft(body: string, o: Option, b: Books, privateWords: string[]): string[] {
  const f: string[] = [];
  const lower = body.toLowerCase();
  for (const w of ["balance", "payroll", "salary", "forecast", "repair", "oven", "settlement", ...privateWords.map((x) => x.toLowerCase())]) if (lower.includes(w)) f.push(`the draft mentions "${w}"`);
  const internal = [b.ledger.balance, ...b.ledger.movements.filter((m) => m.kind !== "payment").map((m) => m.amount)].map((m) => show({ ...m, minor: Math.abs(m.minor) }));
  for (const n of internal) if (body.replace(/\s/g, "").includes(n)) f.push(`the draft shows an internal figure (${n})`);
  const dates = [...body.matchAll(/\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\b/gi)];
  const day = Number(o.date.slice(8, 10));
  const month = new Date(`${o.date}T00:00:00Z`).toLocaleString("en-US", { month: "long", timeZone: "UTC" });
  for (const m of dates) if (Number(m[1]) !== day || m[2].toLowerCase() !== month.toLowerCase()) f.push(`the draft proposes ${m[0]}, not the option's date`);
  for (const [iso] of body.replaceAll(o.invoice, "").matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)) if (iso !== o.date) f.push(`the draft proposes ${iso}, not the option's date`);
  if (!body.includes(o.invoice)) f.push(`the draft doesn't name ${o.invoice}`);
  return f;
}

type Checked = { offered: (Verdict & { ok: true; draft?: string })[]; rejected: { option: Option; reasons: string[] }[]; flags: string[]; problems: Problem[]; refused?: string };

/** What Nadia is asked when a figure can't be trusted (step 4, my design call). */
const QUESTION: Partial<Record<Problem["kind"], string>> = {
  "bank-feed-late": "Can you confirm today's balance or get an updated statement? I offer no payment from an old balance.",
  "amount-mismatch": "Which amount is right? Please check it, with your accountant if needed. I offer no payment until the two agree.",
};

const secondTry = (rejected: { option: Option; reasons: string[] }[]) =>
  `Code checked your options and none can be offered:\n${rejected.map((r) => `- ${r.option.kind} ${r.option.invoice} on ${r.option.date}: ${r.reasons.join("; ")}`).join("\n")}\nPropose up to three other options for the same bill that avoid these reasons. If there is none, answer {"options": []}.`;

/** The bills a task is about, from its own options, kept or refused. */
const about = (t: Task, b: Books) =>
  [...new Set([...(t.latest.options as Option[]), ...(t.latest.rejected as { option: Option }[]).map((r) => r.option)].map((o) => o.invoice))].filter((i) => b.bills.some((x) => x.invoice === i)).join(", ") || "the same bill as before";

/** Nobody has to ask a supplier to take its money before the bill is due: that option is a payment on that date, with no draft. */
const asPayment = (o: Proposal["options"][number], b: Books): Proposal["options"][number] =>
  o.kind === "ask_supplier_to_accept" && b.bills.some((x) => x.invoice === o.invoice && o.date < x.due) ? { id: `pay-${o.date}`, kind: "pay_on", invoice: o.invoice, date: o.date } : o;

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/** The one earlier date a supplier's message names for this bill, or none. It only ever chooses among days code has checked. */
function askedBy(e: { kind: string; summary: string; text?: string }, bill: Books["bills"][number], now: string): string | undefined {
  const said = `${e.summary} ${e.text ?? ""}`;
  if (e.kind !== "message" || !(said.includes(bill.invoice) || said.includes(bill.supplier))) return undefined;
  const today = pakistanDate(now);
  const named = [...said.matchAll(/\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\b/gi)]
    .map((m) => `${today.slice(0, 4)}-${String(MONTHS.indexOf(m[2].toLowerCase()) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`)
    .concat([...said.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)].map((m) => m[0]));
  const early = [...new Set(named)].filter((d) => d >= today && d < bill.due);
  return early.length === 1 ? early[0] : undefined;
}

/** A supplier that wants its money by a date gets it on the last day that keeps to it: until then the money stays with the owner. */
function onTheLastDay(o: Proposal["options"][number], b: Books, now: string, event: Event): Proposal["options"][number] {
  const bill = o.kind === "pay_on" ? b.bills.find((x) => x.invoice === o.invoice) : undefined;
  const by = bill && askedBy(event, bill, now);
  if (!bill || !by || o.date >= by) return o;
  const last = daysFor(bill, b, now).filter((d) => d <= by).at(-1);
  return last && last > o.date ? { ...o, id: `pay-${last}`, date: last } : o;
}

/** The model proposes; code decides what may be offered. */
async function proposeAndCheck(d: BillsDeps, b: Books, now: string, why: string, event: Event, keep: StoredOption[] = []): Promise<Checked> {
  const flags: string[] = [];
  const blocking = b.problems.filter((p) => d.rule.status !== "decided" || (d.rule.actions[p.kind] ?? "refuse") !== "offer-unchecked");
  if (blocking.length) {
    const how = d.rule.status !== "decided" ? "the design call on disagreeing sources is pending, so the worker refuses" : blocking.map((p) => `${p.kind}: ${d.rule.actions[p.kind] ?? "refuse"}`).join("; ");
    const ask = d.rule.status === "decided" && blocking.some((p) => d.rule.actions[p.kind] === "ask-owner");
    const flags = blocking.map((p) => (d.rule.status === "decided" && d.rule.actions[p.kind] === "ask-owner" ? `question for the owner: ${p.detail}. ${QUESTION[p.kind] ?? ""}`.trim() : `can't check: ${p.detail}`));
    return { offered: [], rejected: [], flags, problems: b.problems, refused: ask ? blocking.map((p) => `${p.detail}. ${QUESTION[p.kind] ?? ""}`.trim()).join(" ") : how };
  }
  if (!b.payroll) return { offered: [], rejected: [], flags: ["no payroll document"], problems: b.problems, refused: "payroll unknown" };
  const payroll = b.payroll;
  const prompt = userPrompt(b, now, why, event);
  const offered: Checked["offered"] = [];
  const rejected: Checked["rejected"] = [];
  const check = (options: Proposal["options"], kept = false) => options.forEach((proposed) => {
    const raw = kept ? proposed : onTheLastDay(asPayment(proposed, b), b, now, event);
    if (offered.length >= 3 || offered.some((x) => x.option.kind === raw.kind && x.option.invoice === raw.invoice && x.option.date === raw.date)) return;
    const o: Option = { id: raw.id, kind: raw.kind, invoice: raw.invoice, date: raw.date };
    const v = verifyOption(o, { ledger: b.ledger, payroll, bills: b.bills, now });
    const reasons = v.ok ? lateReasons(o, b, now, kept) : [...v.reasons];
    if (o.kind === "ask_supplier_to_accept") {
      if (!raw.draft) reasons.push("no draft for an ask-the-supplier option");
      else reasons.push(...checkDraft(raw.draft, o, b, d.privateWords ?? []));
    }
    if (v.ok && !reasons.length) offered.push({ ...v, ...(raw.draft ? { draft: raw.draft } : {}) });
    else rejected.push({ option: o, reasons });
  });
  // An option she already has stays when it still passes, with new figures, whether or not the model names it again.
  check(keep.map((o) => ({ id: o.id, kind: o.kind, invoice: o.invoice, date: o.date, ...(o.draft ? { draft: o.draft } : {}) })), true);
  rejected.length = 0; // the caller says why an earlier option was withdrawn
  const p = await d.propose(SYSTEM, prompt);
  if (!p.ok && !offered.length) return { offered: [], rejected: [], flags: [`the model gave no usable proposal (${p.refusal.kind})`], problems: b.problems, refused: p.refusal.detail };
  if (p.ok) check(p.value.options);
  else flags.push(`the model gave no usable proposal (${p.refusal.kind})`);
  // The model can't see what the code will refuse. When nothing it proposed may be offered, it hears why and answers once more.
  // The second answer passes the same checks.
  if (!offered.length && rejected.length) {
    const again = await d.propose(SYSTEM, `${prompt}\n${secondTry(rejected)}`);
    if (again.ok) check(again.value.options);
  }
  const run = runKeepsPayroll({ ledger: b.ledger, payroll: b.payroll });
  if (!run.ok) for (const inv of new Set(b.ledger.movements.filter((m) => m.kind === "payment").map((m) => m.invoice))) flags.push(`${inv} can no longer stay in ${weekday(b.payroll.date)}'s run without breaking the payroll rule (payday balance ${show(run.payday.value)}, payroll ${show(b.payroll.amount)})`);
  return { offered, rejected, flags, problems: b.problems };
}

/** Every option says where its figures come from and whether they could be checked (step 4, my design call). */
const status = (c: Checked, figures: Record<string, Figure>) =>
  `sources: ${[...new Set(Object.values(figures).flatMap((f) => f.sources))].join(", ") || "none"}; ${c.problems.length ? `NOT CHECKED: ${c.problems.map((p) => p.detail).join("; ")}` : "checked"}`;

const describe = (c: Checked) =>
  c.offered.length
    ? c.offered.map((o) => `${o.option.id}: ${o.option.kind === "pay_on" ? `pay ${o.option.invoice} on ${weekday(o.option.date)} ${o.option.date}${o.submitBy ? ` before ${o.submitBy.slice(11, 16)}` : ""}` : `ask the supplier to accept ${o.option.date}`} (${Object.entries(o.figures).map(([k, f]) => `${k} ${show(f.value)}`).join(", ")}; ${status(c, o.figures)})`).join("; ")
    : `no option can be offered${c.refused ? ` (${c.refused})` : ""}`;

const revisionOf = (c: Checked, reason: string, notify: boolean, recipient: string) => ({
  reason,
  options: c.offered.map((o) => ({ ...o.option, ...(c.problems.length ? { unchecked: c.problems.map((p) => p.kind) } : {}), figures: o.figures, ...(o.submitBy ? { submitBy: o.submitBy } : {}), ...(o.draft ? { draft: o.draft, recipient } : {}) })),
  rejected: c.rejected,
  flags: [...c.flags, ...c.problems.map((p) => `problem: ${p.kind}: ${p.detail}`)],
  notify,
});

type StoredOption = Option & { draft?: string; recipient?: string };
/** Drafts come from the revision itself, so a restart can finish writing them. Saving is idempotent. */
async function writeDrafts(d: BillsDeps, taskId: string, revision: number, options: unknown[]) {
  await d.records.withdrawDrafts(d.orgId, taskId, revision);
  for (const o of (options as StoredOption[]).filter((o) => o.draft)) await d.records.saveDraft(d.orgId, { id: `${taskId}-r${revision}-${o.id}`, taskId, revision, recipient: o.recipient ?? "supplier", body: o.draft! });
}

async function deliver(d: BillsDeps, task: Task | { id: string }, revision: number, text: string) {
  if (await d.records.claimNotification(d.orgId, task.id, revision)) d.notify?.({ taskId: task.id, revision, text });
}

export const taskIdFor = (sourceId: string) => sourceId.replace(/^[a-z]+-mail-/, "");

/**
 * On start: load the open tasks from the record, before any model call or new event, and finish what a crash left
 * half done (a revision written but not yet notified).
 */
export async function resume(d: BillsDeps): Promise<Task[]> {
  const open = (await d.records.openTasks(d.orgId)).filter((t) => t.duty === DUTY);
  for (const t of open) {
    const r = t.latest;
    if (r.notify && !r.notifiedAt) {
      await writeDrafts(d, t.id, r.revision, r.options);
      await deliver(d, t, r.revision, `${t.title}: ${r.reason}`);
    }
  }
  return open;
}

/** A material email about a bill: one task, checked options, one notification. A seen email changes nothing. */
/**
 * The duty's say over this event: undefined means go on. A paused duty or an event outside its scope creates nothing;
 * a cancelled duty stops at this event: its open tasks close, and the owner is told once.
 */
async function dutyGate(d: BillsDeps, event: Event): Promise<{ skipped: string } | { version: number } | undefined> {
  if (!d.duties) return undefined;
  const duty = await d.duties.get(d.orgId, DUTY);
  if (!duty) return { skipped: "no watch-bills duty" };
  if (duty.status === "cancelled") {
    for (const t of (await d.records.openTasks(d.orgId)).filter((t) => t.duty === DUTY)) if (await d.records.closeTask(d.orgId, t.id)) d.notify?.({ taskId: t.id, revision: t.currentRevision, text: `Stopped: "${duty.spec.title}" was cancelled, so I closed this task (${t.title}). Nothing was paid or sent.` });
    return { skipped: "the duty is cancelled" };
  }
  const c = covers(duty, event);
  return c.ok ? { version: duty.currentVersion } : { skipped: c.reason };
}

export async function onMessage(d: BillsDeps, event: Event, now: string): Promise<{ taskId: string; created: boolean; skipped?: string }> {
  const gate = await dutyGate(d, event);
  if (gate && "skipped" in gate) return { taskId: taskIdFor(event.source_id), created: false, skipped: gate.skipped };
  await resume(d);
  const id = taskIdFor(event.source_id);
  if (await d.records.seen(d.orgId, event.key)) return { taskId: id, created: false }; // a duplicate: no model call
  const { books } = await readBooks(d, now);
  const c = await proposeAndCheck(d, books, now, "A supplier's email may conflict with the approved run.", event);
  const rev = revisionOf(c, `${event.summary} [${event.source_id}]`, true, event.from ?? "supplier");
  const r = await d.records.startTask(d.orgId, event.key, { id, duty: DUTY, title: event.summary, ...(gate ? { dutyVersion: gate.version } : {}) }, rev);
  if (!r.created) return { taskId: r.taskId, created: false };
  at(d, "after-task-written");
  await writeDrafts(d, id, 1, rev.options);
  at(d, "after-drafts-written");
  await deliver(d, { id }, 1, `${event.summary}. Options: ${describe(c)}.`);
  at(d, "after-notified");
  return { taskId: id, created: true };
}

/**
 * A new bank row: re-check every open task's options against the new balance. When an offered option no longer
 * passes, ask for new options, write a new revision, withdraw the old drafts and notify once that the options changed.
 */
export async function onBankRow(d: BillsDeps, event: Event, now: string): Promise<{ revised: string[]; skipped?: string }> {
  const gate = await dutyGate(d, event);
  if (gate && "skipped" in gate) return { revised: [], skipped: gate.skipped };
  const open = await resume(d);
  const { books } = await readBooks(d, now);
  const revised: string[] = [];
  for (const t of open) {
    const still = (t.latest.options as (Option & { id: string })[]).filter((o) => books.payroll && verifyOption({ id: o.id, kind: o.kind, invoice: o.invoice, date: o.date }, { ledger: books.ledger, payroll: books.payroll, bills: books.bills, now }).ok);
    // Nothing changed for this task: the same options still pass, and what couldn't be checked is the same as before.
    const known = t.latest.flags.flatMap((f) => /^problem: ([a-z-]+): /.exec(f)?.[1] ?? []);
    if (still.length === t.latest.options.length && [...new Set(known)].sort().join() === [...new Set(books.problems.map((p) => p.kind))].sort().join()) continue;
    const c = await proposeAndCheck(d, books, now, `A new bank row changes the balance. It is not a bill: this is still about ${about(t, books)}; the earlier options were: ${(t.latest.options as Option[]).map((o) => `${o.id} (${o.kind} ${o.date})`).join(", ") || "none"}.`, event, t.latest.options as StoredOption[]);
    at(d, "after-model-answered");
    const withdrawn = (t.latest.options as Option[]).filter((o) => !c.offered.some((x) => x.option.id === o.id && x.option.date === o.date));
    const recipient = (t.latest.options as StoredOption[]).find((o) => o.recipient)?.recipient ?? "supplier";
    const rev = revisionOf(c, `${event.summary} [${event.source_id}]; withdrawn: ${withdrawn.map((o) => o.id).join(", ") || "none"}`, true, recipient);
    rev.rejected = [...withdrawn.map((o) => ({ option: o, reasons: ["withdrawn: " + ((verifyOption(o, { ledger: books.ledger, payroll: books.payroll!, bills: books.bills, now }) as any).reasons?.join("; ") || "not proposed again")] })), ...rev.rejected];
    const n = await d.records.reviseTask(d.orgId, t.id, `${event.key}#${t.id}`, rev);
    if (n === undefined) continue; // this bank row was already applied to this task
    at(d, "after-revision-written");
    await writeDrafts(d, t.id, n, rev.options);
    await deliver(d, t, n, `The options changed: ${event.summary}. Withdrawn: ${withdrawn.map((o) => o.id).join(", ") || "none"}. Now: ${describe(c)}.${c.flags.length ? ` ${c.flags.join(" ")}` : ""}`);
    revised.push(t.id);
  }
  return { revised };
}

export const pakistanDay = pakistanDate;

/** The live proposer: the bills duty's structured call through the model port (route `watch-bills`). */
export function portProposer(port: { structured: <T>(tag: { companyId: string; duty: string }, schema: z.ZodType<T>, system: string, user: string) => Promise<{ ok: true; value: T } | { ok: false; refusal: { kind: string; detail: string } }> }, companyId: string): BillsDeps["propose"] {
  return async (system, user) => {
    const r = await port.structured({ companyId, duty: DUTY }, Proposal, system, user);
    return r.ok ? { ok: true, value: r.value } : { ok: false, refusal: { kind: r.refusal.kind, detail: r.refusal.detail } };
  };
}
