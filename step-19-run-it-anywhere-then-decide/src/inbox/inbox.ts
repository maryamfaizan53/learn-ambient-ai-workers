// Step 8: the inbox. A view of tasks and revisions from Neon, per person and role; it holds no state of its own. The
// person, company and role come from the verified sign-in (the tenant module), never from a tool's input. Every text
// from a source is data: the view returns it as plain strings, and every screen sets it with textContent.
import type { Records, Task } from "../records/index.ts";
import type { DutyStore } from "../duties/store.ts";
import { booksFrom, type SourceRow } from "../money/ledger.ts";
import { CALENDAR_UNREAD } from "../interrupt/classify.ts";
import { SourceBroken, type SourceItem, type SourcesClient, type SourceTool } from "../sources/client.ts";
import { show } from "../policy/approve.ts";
import type { ActionRow, PolicyDeps } from "../policy/authorize.ts";
import { actionsOf, approvalsOf } from "../policy/carry-on.ts";
import { ITEM_VIEW, sectionsFor, type InboxRole, type ItemViewRules, type Section } from "./views.ts";

export type Viewer = { companyId: string; userId: string; role: InboxRole };
export type InboxDeps = {
  records: Records;
  duties: DutyStore;
  /** The signed-in company's own sources (the tenant comes from the verified caller). */
  sources: SourcesClient;
  /** Step 10: the mail kept in the worker's own record, shown with the other sources. */
  received?: (companyId: string) => Promise<SourceItem[]>;
  /** Step 11: what lets an approval act. Without it (the company has no actions key) a decision only records the choice. */
  policy?: PolicyDeps;
  now: () => string;
  rules?: ItemViewRules;
  /** The link to one item: opens it after the person's own sign-in. Never on WhatsApp (src/inbox/whatsapp.ts). */
  itemLink: (companyId: string, taskId: string) => string;
};

export type State = "running" | "waiting" | "done" | "blocked";
export type ListItem = { kind: "task" | "duty"; id: string; state: State; headline: string; revision?: number; duty: string };

/** What the worker is doing for this person, by state. Duties are "running"; a task waits for a decision, or is blocked. */
export async function workList(d: InboxDeps, who: Viewer): Promise<ListItem[]> {
  const rules = d.rules ?? ITEM_VIEW;
  const every = await allTasks(d, who.companyId);
  const approved = rules.roles[who.role].items === "approved" ? await approvals(d, who.companyId) : undefined;
  const tasks = approved ? every.filter((t) => approved(t)) : every;
  const duties = (await d.duties.list(who.companyId)).filter((x) => x.status === "active" || x.status === "paused");
  const handled = d.policy ? await handledTasks(d.policy, who.companyId) : () => false;
  const items: ListItem[] = [
    ...tasks.map((t) => ({ kind: "task" as const, id: t.id, state: handled(t) ? ("running" as State) : stateOf(t), headline: headline(t, who.role), revision: t.currentRevision, duty: t.duty })),
    ...duties.map((x) => ({ kind: "duty" as const, id: x.id, state: (x.status === "paused" ? "blocked" : "running") as State, headline: x.status === "paused" ? `${x.spec.title} (paused)` : x.spec.title, duty: x.id })),
  ];
  const order: State[] = ["waiting", "blocked", "running", "done"];
  return items.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || a.id.localeCompare(b.id));
}

/** Her last morning brief, for the owner alone: it holds the balance and payroll. Before its delivery time there is none. */
export type Brief = { text: string; at: string };
export async function lastBrief(d: InboxDeps, who: Viewer): Promise<Brief | undefined> {
  if (who.role !== "owner") return undefined;
  const now = Date.parse(d.now());
  const e = (await d.records.inbox(who.companyId)).filter((x) => x.kind === "brief" && !x.taskId && Date.parse(x.deliverAt) <= now).sort((a, b) => Date.parse(a.deliverAt) - Date.parse(b.deliverAt)).at(-1);
  return e && { text: e.text, at: e.deliverAt };
}

async function allTasks(d: InboxDeps, companyId: string): Promise<Task[]> {
  // open tasks, then any closed ones the inbox entries name (done), each once
  const open = await d.records.openTasks(companyId);
  const named = new Set((await d.records.inbox(companyId)).map((e) => e.taskId).filter((x): x is string => !!x));
  const done: Task[] = [];
  for (const id of named) if (!open.some((t) => t.id === id)) {
    const t = await d.records.task(companyId, id);
    if (t) done.push(t);
  }
  return [...open, ...done];
}

/** Everything she approved on the newest revision is done, with its receipt: the worker waits for the answer, not she. */
async function handledTasks(p: PolicyDeps, companyId: string): Promise<(t: Task) => boolean> {
  const [acts, given] = [await actionsOf(p, companyId), await approvalsOf(p, companyId)];
  return (t) => {
    const mine = acts.filter((a) => a.taskId === t.id && a.revision === t.currentRevision && a.status !== "refused" && a.status !== "cancelled");
    return t.status === "open" && mine.length > 0 && mine.every((a) => a.status === "done") && !given.some((g) => g.taskId === t.id && g.revision === t.currentRevision && !g.usedAt && !g.closedAt);
  };
}

export function stateOf(t: Task): State {
  if (t.status !== "open") return "done";
  return t.latest.options.length ? "waiting" : "blocked";
}

/** The option the owner approved in a task's newest revision, if any. An older revision's yes approves nothing now. */
async function approvals(d: InboxDeps, companyId: string): Promise<(t: Task) => { option: StoredOption; at: string } | undefined> {
  const yes = (await d.records.reviews(companyId)).filter((r) => r.decidedAt && r.choice && r.choice !== "none");
  return (t) => {
    const r = yes.find((x) => x.taskId === t.id && x.revision === t.currentRevision);
    const option = r && (t.latest.options as StoredOption[]).find((o) => o.id === r.choice);
    return option ? { option, at: r!.decidedAt! } : undefined;
  };
}

/** A viewer's headline has no name or figure; the owner and the accountant see the task's own title. */
export const headline = (t: Task, role: InboxRole) => (role === "viewer" ? `A ${t.duty} item was approved` : t.title);

type StoredOption = { id: string; kind: "pay_on" | "ask_supplier_to_accept" | "advice"; supplier?: string; invoice: string; date: string; figures?: Record<string, { value: { minor: number; currency: string }; sources: string[]; how: string }>; draft?: string; recipient?: string; unchecked?: string[]; submitBy?: string };

export type Figure = { name: string; value: string; how: string; sources: string[] };
export type ItemView = {
  taskId: string;
  revision: number;
  state: State;
  headline: string;
  duty: { id: string; status: string; title: string; sources?: string[]; minAmountPkr?: number } | null;
  sections: Section[];
  /** What was approved, for a person who only reads. */
  approved?: { label: string; at: string };
  /** The bill (supplier, amount, due date) and, for each option, the whole calculation. */
  figures?: { bills: { supplier: string; invoice: string; amount: string; due: string; source: string }[]; options: { id: string; label: string; unchecked: boolean; submitBy?: string; figures: Figure[] }[] };
  reason?: { text: string; notOffered: { id: string; why: string }[]; flags: string[] };
  decision?: { question: string; options: DecisionOption[] };
  /** Step 11: what was done on this revision, or isn't settled yet, with its receipt. */
  done?: { say: string; state: "done" | "unknown" | "mismatch"; at: string; receipt?: string }[];
  /** Step 11: the hashes behind each Approve button. They go to the screen only, never into text a model reads. */
  approve?: Record<string, string[]>;
  draft?: { id: string; recipient: string; body: string } | null;
  sources?: { id: string; at: string; summary: string; private?: boolean }[];
  history?: { revision: number; reason: string; notifiedAt: string | null }[];
  actions: ItemViewRules["roles"][InboxRole]["actions"];
};

/** `will`: exactly what Approve does, with the whole text that leaves. `cannot`: why the worker does nothing itself. */
export type DecisionOption = { id: string; label: string; unchecked: boolean; will?: { say: string; text?: string }[]; cannot?: string };

const didSay = (a: ActionRow) => (a.action === "send-supplier-reply" ? `the reply to ${String(a.params.to)}` : a.action === "submit-remittance-advice" ? `the payment advice for ${String(a.params.invoice)} (${String(a.params.reference)})` : `${String(a.params.invoice)} taken out of ${String(a.params.run_date)}'s payment run`);

const money = (v: { minor: number; currency: string }) => `${v.currency} ${(v.minor / 100).toLocaleString("en-US")}`;
/** The balance left after the payment comes first: it is the figure she decides on. */
const figs = (o: StoredOption): Figure[] =>
  Object.entries(o.figures ?? {})
    .map(([name, f]) => ({ name, value: money(f.value), how: f.how, sources: f.sources }))
    .sort((a, b) => Number(b.name === "balance_after_payment") - Number(a.name === "balance_after_payment"));
const label = (o: StoredOption) => (o.kind === "advice" ? `Send ${o.supplier} the payment advice for ${o.invoice}, paid on ${o.date}` : o.kind === "pay_on" ? `Pay ${o.invoice} on ${o.date}` : `Ask the supplier to accept ${o.invoice} on ${o.date}`);
const SOURCE_ID = /\b((?:sb|cs)-[a-z0-9-]+|email-[0-9a-f]{16})\b/g;

/** One task's current revision, as this role may see it. Opening it starts the review clock. */
export async function itemView(d: InboxDeps, who: Viewer, taskId: string): Promise<ItemView | undefined> {
  const t = await d.records.task(who.companyId, taskId);
  if (!t) return undefined;
  const rules = d.rules ?? ITEM_VIEW;
  const role = rules.roles[who.role];
  const approved = (await approvals(d, who.companyId))(t);
  if (role.items === "approved" && !approved) return undefined; // not approved: for this person it isn't there
  const sections = sectionsFor(rules, who.role);
  const duty = await d.duties.get(who.companyId, t.duty);
  await d.records.openReview(who.companyId, who.userId, t.id, t.currentRevision, d.now());
  const view: ItemView = { taskId: t.id, revision: t.currentRevision, state: stateOf(t), headline: headline(t, who.role), duty: duty ? { id: duty.id, status: duty.status, title: duty.spec.title, ...(role.actions.includes("disconnect") ? { sources: duty.spec.sources } : {}), ...(role.actions.includes("narrow") ? { minAmountPkr: duty.spec.scope.min_amount_pkr ?? 0 } : {}) } : null, sections, actions: t.status === "open" ? role.actions : role.actions.filter((a) => a !== "decide" && a !== "edit-draft") };
  const opts = t.latest.options as StoredOption[];
  const turnedDown = t.latest.rejected as { option: StoredOption; reasons: string[]; sources?: string[] }[];
  const rows = sections.includes("figures") || sections.includes("sources") ? await sourceRows(d) : [];
  if (sections.includes("approved") && approved) view.approved = { label: label(approved.option), at: approved.at };
  if (sections.includes("figures")) {
    const invoices = new Set([...opts, ...turnedDown.map((r) => r.option)].map((o) => o.invoice));
    view.figures = {
      bills: booksFrom(rows as SourceRow[], d.now()).bills.filter((b) => invoices.has(b.invoice)).map((b) => ({ supplier: b.supplier, invoice: b.invoice, amount: money(b.amount), due: b.due, source: b.source })),
      options: opts.map((o) => ({ id: o.id, label: label(o), unchecked: !!o.unchecked?.length, ...(o.submitBy ? { submitBy: o.submitBy } : {}), figures: figs(o) })),
    };
  }
  if (sections.includes("reason")) view.reason = { text: t.latest.reason, notOffered: turnedDown.map((r) => ({ id: r.option.id, why: `${r.reasons.join("; ")}${r.sources?.length ? `; from ${r.sources.join(", ")}` : ""}` })), flags: t.latest.flags };
  if (sections.includes("decision")) view.decision = { question: opts.length ? "Approve one, or no?" : "Nothing can be offered yet; the reason is above.", options: opts.map((o) => ({ id: o.id, label: label(o), unchecked: !!o.unchecked?.length })) };
  if (sections.includes("draft")) {
    const draft = (await d.records.drafts(who.companyId, t.id)).find((x) => x.status === "draft" && x.revision === t.currentRevision);
    view.draft = draft ? { id: draft.id, recipient: draft.recipient, body: draft.body } : null;
  }
  if (d.policy && sections.includes("history")) await addActions(d.policy, who, t, view);
  if (sections.includes("history")) view.history = (await d.records.revisions(who.companyId, t.id)).map((r) => ({ revision: r.revision, reason: r.reason, notifiedAt: r.notifiedAt }));
  if (sections.includes("sources")) view.sources = sourcesOf([...rows, ...((await d.received?.(who.companyId)) ?? [])], t, role.privateCalendar);
  return view;
}

/** Step 11: what was done on this revision, and for each option still open exactly what approving it would do. */
async function addActions(p: PolicyDeps, who: Viewer, t: Task, view: ItemView): Promise<void> {
  const acts = await actionsOf(p, who.companyId, t.id, t.currentRevision);
  if (acts.length) view.done = acts.map((a) => ({ say: didSay(a), state: a.status === "done" ? "done" : a.status === "mismatch" ? "mismatch" : "unknown", at: a.triedAt, ...(a.receipt ? { receipt: a.receipt.receipt_id } : {}) }));
  if (acts.some((a) => a.action === "send-supplier-reply")) { delete view.draft; view.sections = view.sections.filter((s) => s !== "draft"); }
  if (!view.decision || !view.actions.includes("decide")) return;
  const unsettled = acts.some((a) => a.status !== "done");
  const chosen = acts[0]?.option;
  const options: DecisionOption[] = [];
  for (const o of view.decision.options) {
    if (unsettled || (chosen && o.id !== chosen)) continue;
    const r = await show(p, who, t.id, t.currentRevision, o.id);
    if (!r.ok) { options.push({ ...o, cannot: r.reason }); continue; }
    const left = r.actions.filter((x) => !acts.some((a) => a.action === x.action));
    if (!left.length) continue;
    options.push({ ...o, will: left.map((x) => ({ say: x.say, ...(typeof x.params.body === "string" ? { text: x.params.body } : typeof x.params.file_text === "string" ? { text: x.params.file_text } : {}) })) });
    view.approve = { ...view.approve, [o.id]: left.map((x) => x.hash) };
  }
  if (acts.length && !options.length) {
    view.decision = { question: unsettled ? "Nothing to decide now: I am finding out what happened, and I won't repeat it." : "Nothing to decide now: what you approved is done.", options: [] };
    if (!unsettled) view.state = "running";
  } else view.decision = { ...view.decision, options };
}

/** What was done, in one line each. Never "done" without a receipt. */
export const doneLines = (v: Pick<ItemView, "done">): string[] =>
  (v.done ?? []).map((x) => (x.state === "done" ? `Done, as you approved: ${x.say} (receipt ${x.receipt}, ${x.at.slice(0, 16).replace("T", " ")} UTC)` : x.state === "mismatch" ? `Please check: ${x.say}. The receipt doesn't match what you approved, so I won't repeat it` : `Not known yet: ${x.say}. I'll read the receipt before anything else`));

/** Everything the company's sources hold now, read once for the figures and the sources. */
async function sourceRows(d: InboxDeps): Promise<SourceItem[]> {
  const tools: SourceTool[] = ["mail_search", "bank_transactions", "documents_read", "calendar_list"];
  // Step 19: no figure comes from the calendar, so without it the item still opens, and says that it wasn't read.
  const read = (x: SourceTool) => d.sources.call(x, { as_of: d.now() }).catch((e): SourceItem[] => {
    if (x !== "calendar_list" || !(e instanceof SourceBroken) || e.tool !== x) throw e;
    return [{ source_id: CALENDAR_UNREAD, at: d.now(), summary: "Your calendar can't be read right now, so its entries are missing here." }];
  });
  return (await Promise.all(tools.map(read))).flat();
}

/** The sources the revision names, plus the calendar in the decision's window (private entries by the role's rule). */
function sourcesOf(rows: SourceItem[], t: Task, privateCal: "shown" | "busy-only" | "hidden") {
  const ids = new Set<string>();
  for (const m of JSON.stringify([t.latest.reason, t.latest.options, t.latest.rejected]).matchAll(SOURCE_ID)) ids.add(m[1]);
  const out: { id: string; at: string; summary: string; private?: boolean }[] = [];
  for (const r of rows) {
    const isPrivate = r.private === true;
    const named = ids.has(r.source_id);
    const calendar = /-cal-/.test(r.source_id) || r.source_id === CALENDAR_UNREAD;
    if (!named && !calendar) continue;
    if (isPrivate && privateCal === "hidden") continue;
    if (isPrivate && privateCal === "busy-only") {
      out.push({ id: "private", at: r.at, summary: "Busy (a private entry)", private: true });
      continue;
    }
    out.push({ id: r.source_id, at: r.at, summary: r.summary, ...(isPrivate ? { private: true } : {}) });
  }
  return out;
}

/** Plain text of an item, for an AI app with no screen: the same facts, in the same order. */
export function itemText(v: ItemView): string {
  const lines = [`${v.headline} (${v.state}, revision ${v.revision})`];
  for (const s of v.sections) {
    if (s === "approved" && v.approved) lines.push(`Approved: ${v.approved.label}`);
    if (s === "figures" && v.figures) {
      lines.push("The calculation:");
      for (const b of v.figures.bills) lines.push(`- ${b.supplier}, ${b.invoice}: ${b.amount}, due ${b.due} [${b.source}]`);
      for (const o of v.figures.options) {
        lines.push(`- ${o.label}${o.unchecked ? " (NOT CHECKED)" : " (checked)"}${o.submitBy ? `, before ${o.submitBy.slice(0, 16).replace("T", " ")}` : ""}:${o.figures.length ? "" : " no figures"}`);
        for (const f of o.figures) lines.push(`  ${f.name.replaceAll("_", " ")} ${f.value} (${f.how}) ${f.sources.map((x) => `[${x}]`).join("")}`);
      }
    }
    if (s === "reason" && v.reason) {
      lines.push(`Reason: ${v.reason.text}`);
      for (const r of v.reason.notOffered) lines.push(`- Not offered: ${r.id} (${r.why})`);
      if (v.reason.flags.length) lines.push(`Notes: ${v.reason.flags.join(" ")}`);
    }
    if (s === "decision" && v.decision) {
      lines.push(`Decision: ${v.decision.question}`);
      for (const o of v.decision.options) {
        lines.push(`- ${o.cannot ? "Choose" : "Approve"}: ${o.label}${o.unchecked ? " (NOT CHECKED)" : " (checked)"}`);
        for (const w of o.will ?? []) lines.push(`  Approving does this: ${w.say}${w.text ? `:\n${w.text}` : ""}`);
        if (o.cannot) lines.push(`  I can't do this one myself: ${o.cannot}`);
      }
      if (v.decision.options.some((o) => o.will)) lines.push("  (Approve only on the inbox screen or page, signed in as the owner. A message here approves nothing.)");
      if (v.decision.options.length) lines.push("- No: none of these");
    }
    if (s === "draft") lines.push(v.draft ? `Draft to ${v.draft.recipient}:\n${v.draft.body}` : "No draft.");
    if (s === "sources" && v.sources) lines.push(`Sources: ${v.sources.map((x) => `[${x.id}] ${x.summary}`).join("; ")}`);
    if (s === "history") lines.push(...doneLines(v));
    if (s === "history" && v.history) lines.push(`History: ${v.history.map((h) => `r${h.revision}: ${h.reason}`).join(" | ")}`);
  }
  return lines.join("\n");
}
