// Step 4: the bills duty ("Watch my bills and deadlines"). The model proposes options as structured output, through
// the port; src/money/ checks every one and drops those that fail, with the reason kept on the task revision. Tasks,
// revisions and drafts live in Neon (src/records/), so a restart reloads the open task before any model call and
// never notifies twice. Nothing is paid or sent: the worker prepares, the owner decides.
import { z } from "zod";
import { booksFrom, type Books, type Problem, type SourceRow } from "../money/ledger.ts";
import { atPakistan, pakistanDate, runKeepsPayroll, show, verifyOption, weekday, type Figure, type Option, type Verdict, type Bill } from "../money/index.ts";
import type { Records, Task } from "../records/index.ts";
import { calendarEntry } from "../sources/broken.ts";
import { SourceBroken, type SourcesClient, type SourceTool } from "../sources/client.ts";
import { covers } from "./duties.ts";
import { LEASE_MS, type EventDecision } from "../triggers/dedupe.ts";
import { deliverAfterQuietHours } from "../triggers/quiet-hours.ts";
import { alertTime } from "./alert-time.ts";
import type { DutyStore } from "./store.ts";
import { CALENDAR_UNREAD, type Classified } from "../interrupt/classify.ts";
import { handoffLine, handoffOf } from "./handoff.ts";
import { BRIEF, type EventClass } from "../interrupt/classes.ts";
import { actionFor, mayBreakQuietHours, type DutyRule } from "../interrupt/rules.ts";
import type { OutputsFor } from "../records/index.ts";
import { correctionReasons, promptLines } from "../memory/apply.ts";
import type { ActiveCorrection } from "../memory/schema.ts";
import type { PutAside } from "../quarantine/hold.ts";
import { dataBlock, DATA_RULE } from "../quarantine/data-block.ts";
import { plainBankLine } from "../quarantine/guard.ts";
import { asksForNewAccount } from "../quarantine/signs.ts";
import { SpendingStop, spendKeyOf, type LimitStop } from "../identity/spending.ts";
import { leavesNoModel, NoModelStop } from "../switch/stop.ts";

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

export type Event = { key: string; source_id: string; kind: "message" | "bank_row"; summary: string; at: string; from?: string; routine?: boolean; amountPkr?: number; text?: string; /** Step 18: set when the item is done past the month's allowance, and why. */ over?: string };
export type Checkpoint = "after-task-written" | "after-notified" | "after-model-answered" | "after-revision-written" | "after-drafts-written";

export type BillsDeps = {
  orgId: string; // from the verified identity, never from the event
  records: Records;
  sources: SourcesClient;
  /** Asks the model for a proposal through the port; returns undefined when the port refused. */
  propose: (system: string, user: string, about?: { spendKey: string; check?: string }) => Promise<{ ok: true; value: Proposal } | { ok: false; refusal: { kind: string; detail: string } }>;
  rule: DisagreementRule;
  /** Called once per notification the record claimed. */
  notify?: (n: { taskId: string; revision: number; text: string; deliverAt?: string }) => void;
  /** Tests only: crash at a point, to prove the restart. */
  crashAt?: Checkpoint;
  /** The duty record (step 5). When given, the duty must be active and the event inside its scope. */
  duties?: DutyStore;
  /** The lease on a claimed event (step 6), on the worker's clock. */
  leaseMs?: number;
  /** The worker's clock, for a restart that finishes a half-done revision (simulated in tests). */
  clock?: () => string;
  /**
   * Step 7: when the worker may interrupt. The classifier proposes a class (model, then code's checks); the duty's rule
   * decides: notify now, wait for the brief (a task with no alert), or never mention (no task). Without it, every
   * event inside the duty's scope notifies, as in steps 4 to 6.
   */
  interrupt?: { classify: (event: Event, books: Books, now: string, rows: SourceRow[]) => Promise<Classified>; rule: DutyRule };
  /**
   * Step 9: the duty owner's confirmed corrections, active now. Read-only here: a duty can apply them and has no way to
   * write one, so nothing an email says can become a correction.
   */
  corrections?: (now: string) => Promise<ActiveCorrection[]>;
  /** Step 12: puts a suspicious item aside and warns her. It runs after the claim and before anything reads the item. */
  putAside?: PutAside;
  /**
   * Step 18: one of the month's checks, taken after the claim and before any model call. It throws when the checks are used
   * up and code finds nothing urgent: the event waits. For an urgent item past the limit it returns the flag to keep.
   */
  allowance?: (event: Event, w: { books: Books; rows: SourceRow[]; openTasks: number; now: string }) => Promise<string | undefined>;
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
  let noCalendar = false;
  // Step 19, my decision of 26 December 2026: no figure on a bill comes from the calendar, so a calendar that can't be read
  // doesn't stop a bill. She is told, once a day. Any other source still stops it. The month's close dates do come from it,
  // so a marker row says it wasn't read, and a message about the close stays urgent.
  const read = (t: SourceTool) => d.sources.call(t, { as_of: now }).catch((e) => {
    if (t !== "calendar_list" || !(e instanceof SourceBroken) || e.tool !== t) throw e;
    noCalendar = true;
    return [{ source_id: CALENDAR_UNREAD, at: now, summary: "" }] as Awaited<ReturnType<SourcesClient["call"]>>;
  });
  const rows = (await Promise.all(TOOLS.map(read))).flat() as SourceRow[];
  if (noCalendar) await d.records.addInboxEntry(d.orgId, calendarEntry(now));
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
the owner's balance, payroll, forecasts, other payments, repairs or private appointments: only the invoice and the date. Don't sign a draft as anyone: the sender's signature is added by code.
${DATA_RULE}`;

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

function userPrompt(b: Books, now: string, why: string, event: Event, corrections: ActiveCorrection[] = [], sorted?: Classified): string {
  const kept = promptLines(corrections, now);
  const bills = b.bills.map((x) => `- ${x.invoice} (${x.supplier}), ${show(x.amount)} PKR, due ${weekday(x.due)} ${x.due} [${x.source}]`).join("\n");
  const run = b.ledger.movements.filter((m) => m.kind === "payment").map((m) => `- ${m.label} on ${m.date} [${m.source}]`).join("\n");
  const expected = b.ledger.movements.filter((m) => m.kind === "expected").map((m) => `- ${show(m.amount)} PKR, ${m.label}, on ${weekday(m.date)} ${m.date} [${m.source}]`).join("\n");
  return `Now: ${now} (Pakistan time). ${why}\n${sorted ? `${handoffLine(handoffOf(event.source_id, sorted, b.bills.map((x) => x.invoice)))}\n` : ""}${dataBlock(`event ${event.source_id}`, event.summary)}\nBills:\n${bills}\nApproved payment run:\n${run || "- none"}\nMoney expected:\n${expected || "- none"}\nPayroll: ${b.payroll ? `${show(b.payroll.amount)} PKR on ${weekday(b.payroll.date)} ${b.payroll.date}` : "unknown"}.\nSame-day transfers must be submitted by 15:00 Pakistan time on a bank day (Monday to Friday).${kept ? `\n${kept}` : ""}\nDays on which a bill can be paid, checked by code (payroll covered, no balance below zero; the first five):\n${payableDays(b, now)}\nPropose up to three options for the bill this is about.`;
}

/**
 * What a prompt says about the options offered before: what code checked, never the name a model gave an option. The next
 * request may go to another model, and a name is another model's words (step 15).
 */
const earlier = (os: Option[]) => os.map((o) => `${o.kind} ${o.invoice} ${o.date}`).join(", ") || "none";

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

type Checked = { offered: (Verdict & { ok: true; draft?: string })[]; rejected: { option: Option; reasons: string[]; sources: string[] }[]; flags: string[]; problems: Problem[]; refused?: string };

/** What Nadia is asked when a figure can't be trusted (step 4, my design call). */
const QUESTION: Partial<Record<Problem["kind"], string>> = {
  "bank-feed-late": "Can you confirm today's balance or get an updated statement? I offer no payment from an old balance.",
  "amount-mismatch": "Which amount is right? Please check it, with your accountant if needed. I offer no payment until the two agree.",
};

const secondTry = (rejected: { option: Option; reasons: string[] }[]) =>
  `Code checked your options and none can be offered:\n${rejected.map((r) => `- ${r.option.kind} ${r.option.invoice} on ${r.option.date}: ${r.reasons.join("; ")}`).join("\n")}\nPropose up to three other options for the same bill that avoid these reasons. If there is none, answer {"options": []}.`;

const NOTHING = `You proposed nothing, and code listed days on which this bill can be paid. Propose an option for one of them. If there is none, answer {"options": []}.`;

/**
 * The one option code would choose from the days it checked: the last day that still keeps to the due date, or else the first day
 * after it, which the supplier must accept. On 27 December 2026 a model was only told that days existed, and at 08:30 it proposed
 * nothing twice, on both providers. Now the second question names the option; the answer passes the same checks as any other.
 */
function dayThatWorks(b: Books, now: string, asked: string): string {
  const bill = b.bills.find((x) => (asked.includes(x.invoice) || asked.includes(x.supplier)) && daysFor(x, b, now).length > 0);
  if (!bill) return "";
  const days = daysFor(bill, b, now), day = days.filter((x) => x <= bill.due).at(-1) ?? days[0];
  const kind = day > bill.due && bill.due >= pakistanDate(now) ? "ask_supplier_to_accept" : "pay_on";
  return `\nThis one passes every check of dates and balances: ${kind}, ${bill.invoice}, ${day}${kind === "pay_on" ? "" : ", with a draft that names only the invoice and that date"}. Propose it.`;
}

/** The bills a task is about, from its own options, kept or refused. */
const about = (t: Task, b: Books) =>
  [...new Set([...(t.latest.options as Option[]), ...(t.latest.rejected as { option: Option }[]).map((r) => r.option)].map((o) => o.invoice))].filter((i) => b.bills.some((x) => x.invoice === i)).join(", ") || "the same bill as before";

/** Nobody has to ask a supplier to take its money before the bill is due: that option is a payment on that date, with no draft. */
const asPayment = (o: Proposal["options"][number], b: Books): Proposal["options"][number] =>
  o.kind === "ask_supplier_to_accept" && b.bills.some((x) => x.invoice === o.invoice && o.date < x.due) ? { id: `pay-${o.date}`, kind: "pay_on", invoice: o.invoice, date: o.date } : o;

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/** The dates before the due date that a supplier's message names for this bill. */
function earlierDays(e: { kind: string; summary: string; text?: string }, bill: Books["bills"][number], now: string): string[] {
  // A mail's own Date and Message-ID lines hold dates too, and they are no deadline.
  const said = `${e.summary} ${e.text ?? ""}`.replace(/^(Date|Message-ID|In-Reply-To|References|Received):.*$/gim, "");
  if (e.kind !== "message" || !(said.includes(bill.invoice) || said.includes(bill.supplier))) return [];
  const today = pakistanDate(now);
  const named = [...said.matchAll(/\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\b/gi)]
    .map((m) => `${today.slice(0, 4)}-${String(MONTHS.indexOf(m[2].toLowerCase()) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`)
    .concat([...said.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)].map((m) => m[0]));
  return [...new Set(named)].filter((d) => d >= today && d < bill.due);
}

/** The one earlier date it names, or none. It only ever chooses among days code has checked. */
function askedBy(e: { kind: string; summary: string; text?: string }, bill: Books["bills"][number], now: string): string | undefined {
  const early = earlierDays(e, bill, now);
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
async function proposeAndCheck(d: BillsDeps, b: Books, now: string, why: string, event: Event, spendKey: string, sorted?: Classified, keep: StoredOption[] = []): Promise<Checked> {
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
  const corrections = (await d.corrections?.(now)) ?? [];
  const prompt = userPrompt(b, now, why, event, corrections, sorted);
  const offered: Checked["offered"] = [];
  const rejected: Checked["rejected"] = [];
  const ruledOut = new Set<string>();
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
    // Corrections come last, on options that already passed every check: they can only take one away.
    const corrected = correctionReasons({ ...o, ...(raw.draft ? { draft: raw.draft } : {}) }, b.bills, corrections, now);
    if (v.ok && !reasons.length) for (const r of corrected) ruledOut.add(r);
    reasons.push(...corrected);
    if (v.ok && !reasons.length) offered.push({ ...v, ...(raw.draft ? { draft: raw.draft } : {}) });
    else rejected.push({ option: o, reasons, sources: v.sources });
  });
  // An option she already has stays when it still passes, with new figures, whether or not the model names it again.
  check(keep.map((o) => ({ id: o.id, kind: o.kind, invoice: o.invoice, date: o.date, ...(o.draft ? { draft: o.draft } : {}) })), true);
  rejected.length = 0; // the caller says why an earlier option was withdrawn
  const p = await d.propose(SYSTEM, prompt, { spendKey, check: event.key });
  if (!p.ok && !offered.length) return { offered: [], rejected: [], flags: [`the model gave no usable proposal (${p.refusal.kind})`], problems: b.problems, refused: p.refusal.detail };
  if (p.ok) check(p.value.options);
  else flags.push(`the model gave no usable proposal (${p.refusal.kind})`);
  // The model can't see what the code will refuse. When nothing it proposed may be offered, it hears why and answers once more.
  // The second answer passes the same checks. An option her own correction ruled out is never asked for again.
  // The same when it proposed nothing although code found days on which the bill in question can be paid.
  const asked = `${why} ${event.summary} ${event.text ?? ""}`;
  const works = p.ok && !ruledOut.size ? dayThatWorks(b, now, asked) : "";
  const payable = p.ok && !p.value.options.length && !!works;
  if (!offered.length && (rejected.length || payable) && !ruledOut.size) {
    const again = await d.propose(SYSTEM, `${prompt}\n${rejected.length ? secondTry(rejected) : NOTHING}${works}`, { spendKey, check: event.key });
    if (again.ok) check(again.value.options);
  }
  // A supplier that wants its money sooner is first asked to keep the day already agreed. When that day works and the model
  // left it out, the model is asked for it once. Its answer passes the same checks.
  const sooner = b.bills.find((x) => earlierDays(event, x, now).length);
  const agreed = (o: { kind: string; invoice: string; date: string }) => o.kind === "ask_supplier_to_accept" && o.invoice === sooner?.invoice && o.date === sooner.due;
  if (sooner && offered.length && !ruledOut.size && daysFor(sooner, b, now).includes(sooner.due) && !offered.some((x) => agreed(x.option)) && !rejected.some((x) => agreed(x.option))) {
    const more = await d.propose(SYSTEM, `${prompt}\nYou left out one option: asking the supplier to keep ${sooner.invoice} on ${weekday(sooner.due)} ${sooner.due}, the day already agreed. Propose only that option, with its draft.`, { spendKey, check: event.key });
    if (more.ok) check(more.value.options.filter(agreed));
  }
  // Nobody asks a supplier to wait longer while the bill can still be paid by its due date.
  for (const late of offered.filter((x) => x.option.kind === "ask_supplier_to_accept" && !keep.some((k) => k.kind === x.option.kind && k.invoice === x.option.invoice && k.date === x.option.date))) {
    const bill = b.bills.find((x) => x.invoice === late.option.invoice);
    if (!bill || late.option.date <= bill.due || !offered.some((x) => x.option.invoice === bill.invoice && x.option.date <= bill.due)) continue;
    offered.splice(offered.indexOf(late), 1);
    rejected.push({ option: late.option, reasons: [`${bill.invoice} can still be paid by ${weekday(bill.due)} ${bill.due}, so there is no need to ask for a later day`], sources: late.sources });
  }
  const run = runKeepsPayroll({ ledger: b.ledger, payroll: b.payroll });
  if (!run.ok) for (const inv of new Set(b.ledger.movements.filter((m) => m.kind === "payment").map((m) => m.invoice))) flags.push(`${inv} can no longer stay in ${weekday(b.payroll.date)}'s run without breaking the payroll rule (payday balance ${show(run.payday.value)}, payroll ${show(b.payroll.amount)})`);
  // Nothing left because of her own correction: say so, and never loosen the payroll rule to make room.
  const refused = !offered.length && ruledOut.size ? [...ruledOut].join("; ") : undefined;
  return { offered, rejected, flags, problems: b.problems, ...(refused ? { refused } : {}) };
}

/** Each figure with its sum written out, once: two figures with the same sum are one line. */
const sums = (figures: Record<string, Figure>) => {
  const by = new Map<string, string[]>();
  for (const [k, f] of Object.entries(figures)) by.set(f.how, [...(by.get(f.how) ?? []), k.replace(/_/g, " ")]);
  return [...by].map(([how, names]) => `${names.join(" and ")}: ${how.replace(/^(\S+) = \1$/, "$1")}`).join(", ");
};

/**
 * What every alert opens with (the buyer's change in step 1's OUTCOME.md): the balance now, what this event did to it,
 * and what the approved run leaves on payday. With sources that disagree, only the bank feed's own balance is shown.
 */
function moneyNow(b: Books, rows: SourceRow[], sourceId: string): string {
  const row = rows.find((r) => r.kind === "bank_row" && r.source_id === sourceId) as { amount?: { amount: number }; direction?: string } | undefined;
  // Step 19: no bank row at all means the balance is unknown. It was written as 0 before, a figure from no source.
  if (b.problems.some((p) => p.kind === "bank-feed-missing")) return "I can't see your bank balance.";
  const balance = b.ledger.balance;
  const change = row?.amount && row.direction ? { ...balance, minor: row.amount.amount * 100 } : undefined;
  const before = change && { ...balance, minor: balance.minor + (row!.direction === "debit" ? change.minor : -change.minor) };
  const now = `Balance now: ${before && change ? `${show(before)} ${row!.direction === "debit" ? "-" : "+"} ${show(change)} = ` : ""}${show(balance)}.`;
  if (!b.payroll || b.problems.length) return now;
  const run = runKeepsPayroll({ ledger: b.ledger, payroll: b.payroll });
  return `${now} With the approved run, on payday (${weekday(b.payroll.date)}): ${run.payday.how}, ${run.ok ? "enough for" : "below"} payroll of ${show(b.payroll.amount)}.`;
}

/**
 * Every source behind an answer, a yes or a no: what the check used, and the sources of anything that couldn't be checked.
 * Step 9's oracle found that payroll, the opening balance and the sources of a refusal were used and not named.
 */
const behind = (c: Checked, used: string[]) => [...new Set([...used, ...c.problems.flatMap((p) => p.sources)])];

/** Every option says where its figures come from and whether they could be checked (step 4, my design call). */
const status = (c: Checked, used: string[]) =>
  `sources: ${behind(c, used).join(", ") || "none"}; ${c.problems.length ? `NOT CHECKED: ${c.problems.map((p) => p.detail).join("; ")}` : "checked"}`;

const noOptionSources = (c: Checked) => {
  const ids = behind(c, c.rejected.flatMap((r) => r.sources));
  return ids.length ? ` (sources: ${ids.join(", ")})` : "";
};

const describe = (c: Checked) =>
  c.offered.length
    ? c.offered.map((o) => `${o.option.id}: ${o.option.kind === "pay_on" ? `pay ${o.option.invoice} on ${weekday(o.option.date)} ${o.option.date}${o.submitBy ? ` before ${o.submitBy.slice(11, 16)}` : ""}` : `ask the supplier to accept ${o.option.date}`} (${sums(o.figures)}; ${status(c, o.sources)})`).join("; ")
    : `no option can be offered${c.refused ? ` (${c.refused})` : ""}${noOptionSources(c)}`;

const revisionOf = (c: Checked, reason: string, notify: boolean, recipient: string, over?: string) => ({
  reason,
  options: c.offered.map((o) => ({ ...o.option, ...(c.problems.length ? { unchecked: c.problems.map((p) => p.kind) } : {}), figures: o.figures, sources: behind(c, o.sources), ...(o.submitBy ? { submitBy: o.submitBy } : {}), ...(o.draft ? { draft: o.draft, recipient } : {}) })),
  rejected: c.rejected.map((r) => ({ ...r, sources: behind(c, r.sources) })),
  flags: [...(over ? [over] : []), ...c.flags, ...c.problems.map((p) => `problem: ${p.kind}: ${p.detail}`)],
  notify,
});

type StoredOption = Option & { draft?: string; recipient?: string };

/**
 * A revision's drafts and the owner's inbox entry, each with an action key, written together (src/records/): both or
 * neither, and never twice. The inbox entry is the notification; `notify` is told after it is stored. The duty's quiet
 * hours decide when it is delivered; a bills notification is urgent by Nadia's definition (a supplier that could stop
 * deliveries, a payment that could bounce), so it goes at once.
 */
async function deliver(d: BillsDeps, taskId: string, revision: number, options: unknown[], text: string, now: string) {
  const out = await outputs(d, taskId, options, text, now, undefined);
  const { newEntry } = await d.records.commitOutputs(d.orgId, { taskId, revision, ...out(revision) });
  at(d, "after-drafts-written");
  if (newEntry) tell(d, out(revision), text);
}

/** Only a notification leaves the inbox. On a duty she set to "brief only" the entry waits there and in the brief. */
function tell(d: BillsDeps, out: ReturnType<OutputsFor>, text: string) {
  const e = out.entry!;
  if (e.kind === "notification") d.notify?.({ taskId: e.taskId!, revision: e.revision!, text, deliverAt: e.deliverAt });
}

/**
 * A revision's drafts and its notification, for the revision number the record assigns. Quiet hours hold it back
 * unless waiting would cost the owner the choice and, from step 7, the event's class may break them.
 */
async function outputs(d: BillsDeps, taskId: string, options: unknown[], text: string, now: string, cls: EventClass | undefined, deadline?: string): Promise<OutputsFor> {
  const duty = d.duties ? await d.duties.get(d.orgId, DUTY) : undefined;
  const alert = alertTime(duty, now); // step 9: hers for 90 days after her last yes, then the defaults
  const quiet = alert.quiet_hours;
  const waiting = urgentNow(options, now, quiet) || (!!deadline && Date.parse(deadline) < Date.parse(deliverAfterQuietHours(now, quiet, false)) + 2 * 3600_000);
  const breaks = cls && d.interrupt ? mayBreakQuietHours(d.interrupt.rule, cls, waiting) : waiting;
  const deliverAt = deliverAfterQuietHours(now, quiet, breaks);
  return (revision) => ({
    drafts: (options as StoredOption[]).filter((o) => o.draft).map((o) => ({ actionKey: `${DUTY}:${taskId}:r${revision}:draft:${o.id}`, id: `${taskId}-r${revision}-${o.id}`, recipient: o.recipient ?? "supplier", body: o.draft! })),
    entry: { actionKey: `${DUTY}:${taskId}:r${revision}:notify`, taskId, revision, kind: alert.notify === "brief-only" ? "brief" : "notification", text, deliverAt },
  });
}

/**
 * Urgent means waiting would cost the owner the choice: an offered option's deadline (its submit-by time, or the
 * bank's 15:00 cut-off, on its date) falls before the end of quiet hours plus two hours to act. Anything else waits.
 */
export function urgentNow(options: unknown[], now: string, quiet: { from: string; to: string }): boolean {
  const deadlines = (options as (StoredOption & { submitBy?: string })[]).filter((o) => o.date).map((o) => (o.submitBy ? Date.parse(o.submitBy) : atPakistan(o.date, "15:00")));
  if (!deadlines.length) return false;
  return Math.min(...deadlines) < Date.parse(deliverAfterQuietHours(now, quiet, false)) + 2 * 3600_000;
}

/** A decision on an event, for the record (step 9). */
const noted = (event: Event, now: string, d: Omit<EventDecision, "sourceId" | "summary" | "arrivedAt" | "decidedAt">): EventDecision => ({ sourceId: event.source_id, summary: event.summary, arrivedAt: event.at, decidedAt: now, ...d, reasons: [...(event.over ? [event.over] : []), ...d.reasons] });

const asSuspect = (e: Event) => ({ kind: e.kind, source_id: e.source_id, summary: e.summary, ...(e.from ? { from: e.from } : {}), ...(e.text ? { content: e.text } : {}) });

export const taskIdFor = spendKeyOf;

/**
 * On start: load the open tasks from the record, before any model call or new event, and finish what a crash left
 * half done (a revision written but not yet notified).
 */
export async function resume(d: BillsDeps): Promise<Task[]> {
  const open = (await d.records.openTasks(d.orgId)).filter((t) => t.duty === DUTY);
  for (const t of open) {
    const r = t.latest;
    if (r.notify && !r.notifiedAt) await deliver(d, t.id, r.revision, r.options, `${t.title}: ${r.reason}`, d.clock?.() ?? new Date().toISOString());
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
    for (const t of (await d.records.openTasks(d.orgId)).filter((t) => t.duty === DUTY)) {
      if (!(await d.records.closeTask(d.orgId, t.id))) continue;
      const text = `Stopped: "${duty.spec.title}" was cancelled, so I closed this task (${t.title}). Nothing was paid or sent.`;
      // Every draft of the task is withdrawn with the entry that says so.
      const { newEntry } = await d.records.commitOutputs(d.orgId, { taskId: t.id, revision: t.currentRevision + 1, drafts: [], entry: { actionKey: `${DUTY}:${t.id}:stopped`, taskId: t.id, revision: null, kind: "stopped", text, deliverAt: new Date().toISOString() } });
      if (newEntry) d.notify?.({ taskId: t.id, revision: t.currentRevision, text });
    }
    return { skipped: "the duty is cancelled" };
  }
  const c = covers(duty, event);
  return c.ok ? { version: duty.currentVersion } : { skipped: c.reason };
}

export async function onMessage(d: BillsDeps, event: Event, now: string): Promise<{ taskId: string; created: boolean; revised?: true; skipped?: string; quarantined?: true; duplicate?: "done" | "processing"; class?: EventClass }> {
  const id = taskIdFor(event.source_id);
  // Once per event: the claim comes first, before the duty gate, the sources or any model call.
  const claim = await d.records.events.claim(d.orgId, event.key, DUTY, Date.parse(now), d.leaseMs ?? LEASE_MS);
  if (claim.kind === "duplicate") return { taskId: claim.taskId ?? id, created: false, duplicate: claim.status };
  const gate = await dutyGate(d, event);
  if (gate && "skipped" in gate) {
    await d.records.events.decide(d.orgId, event.key, noted(event, now, { class: null, by: "duty", action: "skipped", reasons: [gate.skipped] }));
    await d.records.events.done(d.orgId, event.key);
    return { taskId: id, created: false, skipped: gate.skipped };
  }
  if (await d.putAside?.(event.key, DUTY, asSuspect(event), now)) {
    await d.records.events.decide(d.orgId, event.key, noted(event, now, { class: null, by: "quarantine", action: "quarantined", reasons: ["put aside: it showed signs of an attack"] }));
    await d.records.events.done(d.orgId, event.key);
    return { taskId: id, created: false, quarantined: true };
  }
  const openTasks = (await resume(d)).length;
  const { books, rows } = await readBooks(d, now);
  const over = await d.allowance?.(event, { books, rows, openTasks, now });
  return openFor(d, over ? { ...event, over } : event, now, books, rows, gate && "version" in gate ? gate.version : undefined);
}

const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const names = (text: string, invoice: string) => new RegExp(`(?<![A-Z0-9-])${invoice}(?![0-9-])`).test(text);

/**
 * Step 6 design call: the bill an email is about. Only when it names exactly one bill in the books and its sender's
 * domain is that bill's supplier, and no other supplier used the same number; otherwise the worker doesn't guess.
 */
export function billNamedIn(e: Event, b: Books): Bill | undefined {
  const domain = letters(e.from?.split("@")[1] ?? "");
  const named = b.bills.filter((x) => names(`${e.summary} ${e.text ?? ""}`, x.invoice));
  const bill = named.length === 1 ? named[0] : undefined;
  return bill && letters(bill.supplier) && domain.includes(letters(bill.supplier)) ? bill : undefined;
}

/** The open task already about this bill. */
const taskOn = async (d: BillsDeps, bill: Bill) =>
  (await d.records.openTasks(d.orgId)).find((t) => t.duty === DUTY && [...(t.latest.options as Option[]), ...(t.latest.rejected as { option: Option }[]).map((r) => r.option)].some((o) => o.invoice === bill.invoice));

/** Amounts of money written in a text: with a thousands comma, or beside PKR, Rs or rupees. */
const moneyIn = (t: string) => [...t.matchAll(/\b(?:PKR|Rs\.?)\s*(\d[\d,]*)|(?<![\d,-])(\d{1,3}(?:,\d{2,3})+)(?![\d-])|(?<![\d,-])(\d{4,9})(?=\s*(?:PKR|rupees)\b)/gi)].map((m) => Number((m[1] ?? m[2] ?? m[3]).replaceAll(",", "")));
/**
 * What a supplier's message says about a bill, held against the books. An amount that isn't the bill's is a claim: the
 * worker never repeats it as a fact or gives it as its reason, and tells her that it differs. Found on 26 December 2026 in a live run:
 * "MF-2291 is now 94,000" was the first line of her alert, with only the 84,000 from the books in the figures after it.
 */
export function saidAbout(e: Event, bill: Bill | undefined): { said: string; differs: string } {
  const other = (t: string) => !!bill && moneyIn(t).some((n) => n !== Number(show(bill.amount).replaceAll(",", "")));
  if (e.kind !== "message" || !bill || !other(`${e.summary}\n${e.text ?? ""}`)) return { said: e.summary, differs: "" };
  return {
    said: other(e.summary) ? `${bill.supplier} wrote about ${bill.invoice}` : e.summary,
    differs: `Their message gives another amount; your books say ${bill.invoice} is ${show(bill.amount)} PKR. I used your books and changed nothing. Please check with them before you pay.`,
  };
}

export { asksForNewAccount };
const NEW_ACCOUNT = "New bank account: ";
const accountWarning = (e: Event) => `${NEW_ACCOUNT}this message asks for payment into a different account [${e.source_id}]. I changed no details and will pay nothing to it. Please confirm it yourself with the supplier, through the contact you already had, not one given in the message.`;
/** The warnings a task carries: every later revision keeps them. */
const kept = (t: Task) => t.latest.flags.filter((f) => f.startsWith(NEW_ACCOUNT));

/** A supplier saying in so many words that deliveries will stop, in English or Roman Urdu. A false hit costs one alert. */
export const saysDeliveriesStop = (e: { summary: string; text?: string }) =>
  /\b(stop|stopping|suspend\w*|halt\w*|hold\w*|cancel\w*|no more|no further|cannot continue|can't continue)\b[^.!?\n]{0,40}\b(deliver\w*|suppl(y|ies|ying)|shipments?)\b|\b(deliver\w*|suppl(y|ies)|shipments?|maal)\b[^.!?\n]{0,40}\b(stop\w*|suspend\w*|on hold|halt\w*|band|rok\w*|ruk\w*|nahi (bhej|aye|ayega)\w*)\b/i.test(`${e.summary}\n${e.text ?? ""}`);

/**
 * Step 6 design call: the same invoice from the same supplier is one piece of work, so a second email about it never
 * opens a second task. It is still a new email and is read: if it changes the options or its class, the task gets a
 * revision and the owner is told; if not, she isn't told twice, and the next brief mentions it. One exception, also her call (23 Dec 2026): a supplier who
 * threatens to stop deliveries is always told at once, even when the invoice is known and the options are the same. From
 * step 7 the event's checked class says whether it is one.
 */
async function writtenAgain(d: BillsDeps, event: Event, now: string, books: Books, rows: SourceRow[], bill: Bill, t: Task, k: Classified | undefined): Promise<{ taskId: string; created: false; skipped?: string; revised?: true; class?: EventClass }> {
  const before = t.latest.options as StoredOption[];
  const c = await proposeAndCheck(d, books, now, `${bill.supplier} wrote again about ${bill.invoice}; the earlier options were: ${earlier(before)}.`, event, t.id, k);
  const key = (os: Option[]) => os.map((o) => `${o.kind} ${o.invoice} ${o.date}`).sort().join("; ");
  // No usable answer from the model says nothing about the options: those that still pass stay, and she is told.
  const noAnswer = !!c.refused && !books.problems.length && !!books.payroll;
  const cls = t.latest.flags.concat((await d.records.revisions(d.orgId, t.id))[0]?.flags ?? []).map((f) => /^class: (.+)$/.exec(f)?.[1]).find(Boolean);
  const threat = k ? k.class === "supplier-could-stop" : saysDeliveriesStop(event);
  const same = !noAnswer && key(before) === key(c.offered.map((o) => o.option));
  const newAccount = asksForNewAccount(event) ? accountWarning(event) : "";
  const { said, differs } = saidAbout(event, bill);
  if (same && !threat && !newAccount && cls === k?.class) {
    await d.records.events.decide(d.orgId, event.key, noted(event, now, { class: k?.class ?? null, by: k?.by ?? "duty", action: "brief", reasons: [...(k?.reasons ?? []), `the same invoice as task ${t.id}, and the options didn't change`] }));
    await d.records.keepForBrief(d.orgId, event.key, { duty: DUTY, class: k?.class ?? BRIEF, summary: `${said} (again about ${bill.invoice}; the options are the same)${differs ? `. ${differs}` : ""}`, sourceId: event.source_id, arrivedAt: event.at });
    return { taskId: t.id, created: false, skipped: `nothing new about ${bill.invoice}`, ...(k ? { class: k.class } : {}) };
  }
  const passes = (o: Option) => !!books.payroll && verifyOption({ id: o.id, kind: o.kind, invoice: o.invoice, date: o.date }, { ledger: books.ledger, payroll: books.payroll, bills: books.bills, now }).ok;
  const reason = `${said} [${event.source_id}]; again about ${bill.invoice}`;
  const recipient = event.from ?? before.find((o) => o.recipient)?.recipient ?? "supplier";
  const rev = noAnswer ? { reason, options: before.filter(passes), rejected: t.latest.rejected, flags: [...(event.over ? [event.over] : []), ...c.flags], notify: true } : revisionOf(c, reason, true, recipient, event.over);
  rev.flags = [...(newAccount ? [newAccount] : []), ...(differs ? [differs] : []), ...kept(t), ...rev.flags];
  if (k) rev.flags = [`class: ${k.class}`, ...rev.flags];
  const text = `${said}. This is about ${bill.invoice} again, so it joins the task you have.${newAccount ? ` ${newAccount}` : ""}${differs ? ` ${differs}` : ""}${threat ? " They say deliveries could stop." : ""}${same ? " The options are the same." : ""} ${moneyNow(books, rows, event.source_id)} Now: ${noAnswer ? `the earlier options that still pass (${rev.options.map((o) => (o as Option).id).join(", ") || "none"}); I got no new ones` : describe(c)}.`;
  const out = await outputs(d, t.id, rev.options, text, now, k?.class, k?.deadline);
  await d.records.events.decide(d.orgId, event.key, noted(event, now, { class: k?.class ?? null, by: k?.by ?? "duty", action: "revise", reasons: [...(k?.reasons ?? []), `the same invoice as task ${t.id}`] }));
  const n = await d.records.reviseTask(d.orgId, t.id, event.key, rev, out);
  if (n === undefined) return { taskId: t.id, created: false };
  tell(d, out(n), text);
  return { taskId: t.id, created: false, revised: true, ...(k ? { class: k.class } : {}) };
}

/**
 * Step 7: classify, then let the duty's rule decide. "never" makes nothing; "brief" keeps the event for the next brief
 * (no task, no alert); "notify-now" opens a task with checked options and its alert, in one transaction.
 */
async function openFor(d: BillsDeps, event: Event, now: string, books: Books, rows: SourceRow[], dutyVersion: number | undefined): Promise<{ taskId: string; created: boolean; revised?: true; skipped?: string; class?: EventClass }> {
  const id = taskIdFor(event.source_id);
  const { said, differs } = saidAbout(event, event.kind === "message" ? billNamedIn(event, books) : undefined);
  const title = { id, duty: DUTY, title: said, ...(dutyVersion !== undefined ? { dutyVersion } : {}) };
  const k = d.interrupt ? await d.interrupt.classify(event, books, now, rows) : undefined;
  const newAccount = event.kind === "message" && k?.by !== "pre-rule" && asksForNewAccount(event);
  const ruled = k ? actionFor(d.interrupt!.rule, k.class) : "notify-now";
  const action = newAccount && ruled === "never" ? "brief" : ruled; // she is always asked, in the brief unless it is urgent for another reason
  await d.records.events.decide(d.orgId, event.key, noted(event, now, k ? { class: k.class, by: k.by, ...(k.proposed ? { proposed: k.proposed } : {}), action, reasons: k.reasons } : { class: null, by: "duty", action, reasons: ["inside the duty's scope"] }));
  if (action === "never") {
    await d.records.events.done(d.orgId, event.key);
    return { taskId: id, created: false, skipped: `never mentioned (${k!.class})`, class: k!.class };
  }
  if (action === "brief") {
    // Step 12, my design call: a new account is never only a line in tomorrow's brief. One warning a day for a sender and a bill.
    if (newAccount) await d.records.addInboxEntry(d.orgId, { actionKey: `new-account:${event.from?.split("@")[1] ?? "unknown"}:${billNamedIn(event, books)?.invoice ?? "no-bill"}:${pakistanDate(now)}`, taskId: null, revision: null, kind: "warning", text: `${accountWarning(event)} No payment was made.`, deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false) }, { duty: DUTY, spendKey: id });
    // Kept for the next brief, with no task and no alert: the brief is where Nadia reads it.
    await d.records.keepForBrief(d.orgId, event.key, { duty: DUTY, class: k!.class, summary: `${said}${newAccount ? `. ${accountWarning(event)}` : ""}${differs ? `${newAccount ? "" : "."} ${differs}` : ""}`, sourceId: event.source_id, arrivedAt: event.at });
    return { taskId: id, created: false, skipped: `kept for the brief (${k!.class})`, class: k!.class };
  }
  const bill = event.kind === "message" ? billNamedIn(event, books) : undefined;
  const same = bill && (await taskOn(d, bill));
  if (bill && same) return writtenAgain(d, event, now, books, rows, bill, same, k);
  const why = event.kind === "bank_row" ? "A new bank row may put a payment or payroll at risk." : "A supplier's email may conflict with the approved run.";
  const c = await proposeAndCheck(d, books, now, why, event, id, k);
  const rev = revisionOf(c, `${said} [${event.source_id}]`, true, event.from ?? "supplier", event.over);
  if (differs) rev.flags = [differs, ...rev.flags];
  if (newAccount) rev.flags = [accountWarning(event), ...rev.flags];
  if (k) rev.flags = [`class: ${k.class}`, ...rev.flags];
  const text = `${said}.${newAccount ? ` ${accountWarning(event)}` : ""}${differs ? ` ${differs}` : ""} ${moneyNow(books, rows, event.source_id)} Options: ${describe(c)}.`;
  const out = await outputs(d, id, rev.options, text, now, k?.class, k?.deadline);
  // The task, its first revision, its drafts and its alert: one transaction, so a crash leaves all or none.
  const r = await d.records.startTask(d.orgId, event.key, title, rev, out);
  if (!r.created) return { taskId: r.taskId, created: false };
  at(d, "after-task-written");
  if (r.newEntry) tell(d, out(1), text);
  at(d, "after-notified");
  return { taskId: id, created: true, ...(k ? { class: k.class } : {}) };
}

/**
 * A new bank row: re-check every open task's options against the new balance. When an offered option no longer
 * passes, ask for new options, write a new revision, withdraw the old drafts and notify once that the options changed.
 */
export async function onBankRow(d: BillsDeps, arrived: Event, now: string): Promise<{ revised: string[]; skipped?: string; duplicate?: "done" | "processing"; opened?: string; quarantined?: true; class?: EventClass }> {
  let event = arrived;
  const claim = await d.records.events.claim(d.orgId, event.key, DUTY, Date.parse(now), d.leaseMs ?? LEASE_MS);
  if (claim.kind === "duplicate") return { revised: [], duplicate: claim.status };
  const gate = await dutyGate(d, event);
  if (gate && "skipped" in gate) {
    await d.records.events.decide(d.orgId, event.key, noted(event, now, { class: null, by: "duty", action: "skipped", reasons: [gate.skipped] }));
    await d.records.events.done(d.orgId, event.key);
    return { revised: [], skipped: gate.skipped };
  }
  // Step 12: a hostile memo is put aside; the money it moved is real, so the line goes on without its words.
  const aside = !!(await d.putAside?.(event.key, DUTY, asSuspect(event), now));
  const open = await resume(d);
  const { books, rows } = await readBooks(d, now);
  if (aside) {
    const { text: _text, ...rest } = event;
    event = { ...rest, summary: rows.find((r) => r.source_id === arrived.source_id)?.summary ?? plainBankLine({}) };
  }
  const mark = aside ? { quarantined: true as const } : {};
  const over = await d.allowance?.(event, { books, rows, openTasks: open.length, now });
  if (over) event = { ...event, over };
  // A worker that stopped after it changed a task and before this event was done is back here. What it changed stands, and
  // the same bank row opens nothing new (found by killing step 12's worker at every step, 25 Dec 2026).
  const revised: string[] = claim.attempt > 1 ? await d.records.events.changed(d.orgId, event.key) : [];
  const corrections = (await d.corrections?.(now)) ?? [];
  for (const t of open) {
    if (revised.includes(t.id)) continue;
    const still = (t.latest.options as (Option & { id: string })[]).filter((o) => books.payroll && verifyOption({ id: o.id, kind: o.kind, invoice: o.invoice, date: o.date }, { ledger: books.ledger, payroll: books.payroll, bills: books.bills, now }).ok && !correctionReasons(o, books.bills, corrections, now).length);
    // Nothing changed for this task: the same options still pass, and what couldn't be checked is the same as before.
    const known = t.latest.flags.flatMap((f) => /^problem: ([a-z-]+): /.exec(f)?.[1] ?? []);
    if (still.length === t.latest.options.length && [...new Set(known)].sort().join() === [...new Set(books.problems.map((p) => p.kind))].sort().join()) continue;
    const c = await proposeAndCheck(d, books, now, `A new bank row changes the balance. It is not a bill: this is still about ${about(t, books)}; the earlier options were: ${earlier(t.latest.options as Option[])}.`, event, t.id, undefined, t.latest.options as StoredOption[]);
    at(d, "after-model-answered");
    const withdrawn = (t.latest.options as Option[]).filter((o) => !c.offered.some((x) => x.option.id === o.id && x.option.date === o.date));
    const recipient = (t.latest.options as StoredOption[]).find((o) => o.recipient)?.recipient ?? "supplier";
    const rev = revisionOf(c, `${event.summary} [${event.source_id}]; withdrawn: ${withdrawn.map((o) => o.id).join(", ") || "none"}`, true, recipient, event.over);
    rev.flags = [...kept(t), ...rev.flags];
    const why = (o: Option) => {
      if (!books.payroll) return { option: o, reasons: ["withdrawn: no payroll document"], sources: behind(c, books.bills.filter((b) => b.invoice === o.invoice).map((b) => b.source)) };
      const v = verifyOption(o, { ledger: books.ledger, payroll: books.payroll, bills: books.bills, now });
      const reasons = [...(v.ok ? [] : v.reasons), ...correctionReasons(o, books.bills, corrections, now)];
      return { option: o, reasons: [`withdrawn: ${reasons.join("; ") || "not proposed again"}`], sources: behind(c, v.sources) };
    };
    rev.rejected = [...withdrawn.map(why), ...rev.rejected];
    const text = `The options changed: ${event.summary}. ${moneyNow(books, rows, event.source_id)} Withdrawn: ${withdrawn.map((o) => o.id).join(", ") || "none"}. Now: ${describe(c)}.${c.flags.length ? ` ${c.flags.join(" ")}` : ""}`;
    // The update keeps the class the task was opened with: an urgent task's changed options may break quiet hours.
    const cls = t.latest.flags.concat((await d.records.revisions(d.orgId, t.id))[0]?.flags ?? []).map((f) => /^class: (.+)$/.exec(f)?.[1]).find(Boolean) as EventClass | undefined;
    const out = await outputs(d, t.id, rev.options, text, now, cls);
    // The revision and its update notification: one transaction.
    const n = await d.records.reviseTask(d.orgId, t.id, `${event.key}#${t.id}`, rev, out);
    if (n === undefined) continue; // this bank row was already applied to this task
    at(d, "after-revision-written");
    tell(d, out(n), text);
    revised.push(t.id);
  }
  if (revised.length || !d.interrupt) await d.records.events.decide(d.orgId, event.key, noted(event, now, { class: null, by: "recheck", action: revised.length ? "revise" : "never", reasons: [revised.length ? `changed the options of ${revised.join(", ")}` : "no open task's options changed"] }));
  // Step 7: a bank row that changed no open task may itself be material (a debit that puts payroll at risk).
  if (!revised.length && d.interrupt) {
    const o = await openFor(d, event, now, books, rows, gate && "version" in gate ? gate.version : undefined);
    return { revised, ...mark, ...(o.created ? { opened: o.taskId } : {}), ...(o.class ? { class: o.class } : {}) };
  }
  await d.records.events.done(d.orgId, event.key);
  return { revised, ...mark };
}

export const pakistanDay = pakistanDate;

/** The live proposer: the bills duty's structured call through the model port (route `watch-bills`). */
export function portProposer(port: { structured: <T>(tag: { companyId: string; duty: string; spendKey?: string | null }, schema: z.ZodType<T>, system: string, user: string) => Promise<{ ok: true; value: T } | { ok: false; refusal: { kind: string; detail: string; stop?: LimitStop } }> }, companyId: string): BillsDeps["propose"] {
  return async (system, user, about) => {
    const r = await port.structured({ companyId, duty: DUTY, ...(about ?? {}) }, Proposal, system, user);
    if (!r.ok && r.refusal.stop) throw new SpendingStop(r.refusal.stop); // stop here: no revision is written on a guess
    if (!r.ok && leavesNoModel(r.refusal.kind)) throw new NoModelStop(DUTY, r.refusal); // step 15: no model may do this now, so it waits and she is asked
    return r.ok ? { ok: true, value: r.value } : { ok: false, refusal: { kind: r.refusal.kind, detail: r.refusal.detail } };
  };
}
