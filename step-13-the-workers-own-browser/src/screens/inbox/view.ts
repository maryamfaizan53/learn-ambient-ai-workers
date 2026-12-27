// Step 8: the inbox screen's view, pure DOM building so it can be tested without a host. Every text that came from a
// source (a supplier's email, an invoice line, a calendar entry) is set with textContent, never innerHTML: markup in
// an invoice shows as text and can't run or change what a button does. Buttons carry only ids the server issued.
export type InboxListItem = { kind: "task" | "duty"; id: string; state: string; headline: string; revision?: number; duty: string };
export type InboxItem = {
  taskId: string; revision: number; state: string; headline: string;
  duty: { id: string; status: string; title: string; sources?: string[]; minAmountPkr?: number } | null;
  sections: string[];
  approved?: { label: string; at: string };
  figures?: { bills: { supplier: string; invoice: string; amount: string; due: string; source: string }[]; options: { id: string; label: string; unchecked: boolean; submitBy?: string; figures: { name: string; value: string; how: string; sources: string[] }[] }[] };
  reason?: { text: string; notOffered: { id: string; why: string }[]; flags: string[] };
  decision?: { question: string; options: { id: string; label: string; unchecked: boolean; will?: { say: string; text?: string }[]; cannot?: string }[] };
  done?: { say: string; state: "done" | "unknown" | "mismatch"; at: string; receipt?: string }[];
  draft?: { id: string; recipient: string; body: string } | null;
  sources?: { id: string; at: string; summary: string; private?: boolean }[];
  history?: { revision: number; reason: string; notifiedAt: string | null }[];
  actions: string[];
};
/** A duty change read back by the server, waiting for the owner's yes. */
export type Pending = { dutyId: string; version: number; readBack: string };
export type InboxScreen = { list: InboxListItem[]; item: InboxItem | null; /** The owner's last morning brief. */ brief?: { text: string; at: string }; pending?: Pending; /** Step 11: per option, the hashes Approve sends back (from the result's _meta). */ approve?: Record<string, string[]> };
export type Act =
  | { action: "open"; taskId: string }
  | { action: "decide"; taskId: string; revision: number; choice: string }
  | { action: "approve"; taskId: string; revision: number; choice: string; hashes: string[] }
  | { action: "edit-draft"; taskId: string; draftId: string; body: string }
  | { action: "pause"; taskId: string; dutyId: string }
  | { action: "narrow"; taskId: string; dutyId: string; minAmountPkr: number }
  | { action: "disconnect"; taskId: string; dutyId: string; source: string }
  | { action: "confirm"; taskId: string; dutyId: string; version: number };

const STATE_LABEL: Record<string, string> = { waiting: "Waiting for you", blocked: "Blocked", running: "Running", done: "Done" };

export function renderInbox(doc: Document, root: HTMLElement, data: InboxScreen, act: (a: Act) => void) {
  root.replaceChildren();
  const h = (tag: string, text?: string, attrs: Record<string, string> = {}) => {
    const el = doc.createElement(tag);
    if (text !== undefined) el.textContent = text;
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };
  const button = (label: string, spoken: string, onClick: () => void) => {
    const b = h("button", label, { type: "button", "aria-label": spoken }) as HTMLButtonElement;
    b.addEventListener("click", () => { b.disabled = true; onClick(); });
    return b;
  };

  const list = h("section", undefined, { "aria-labelledby": "list-h" });
  list.append(h("h2", "What needs you", { id: "list-h" }));
  if (!data.list.length) list.append(h("p", "Nothing is running or waiting."));
  const ul = h("ul", undefined, { class: "list" });
  for (const it of data.list) {
    const li = h("li", undefined, { "data-state": it.state });
    li.append(h("span", STATE_LABEL[it.state] ?? it.state, { class: "state" }), h("span", it.headline, { class: "headline" }));
    if (it.kind === "task") li.append(button("Open", `Open: ${it.headline}`, () => act({ action: "open", taskId: it.id })));
    ul.append(li);
  }
  list.append(ul);
  root.append(list);
  if (data.brief) {
    const b = h("section", undefined, { "aria-labelledby": "brief-h" });
    b.append(h("h2", "Your last brief", { id: "brief-h" }), h("p", data.brief.text, { class: "brief" }));
    root.append(b);
  }

  const v = data.item;
  if (!v) return;
  const item = h("section", undefined, { "aria-labelledby": "item-h", class: "item" });
  item.append(h("h2", v.headline, { id: "item-h" }), h("p", `${STATE_LABEL[v.state] ?? v.state} · revision ${v.revision}${v.duty ? ` · ${v.duty.title} (${v.duty.status})` : ""}`, { class: "meta" }));
  const can = (a: string) => v.actions.includes(a);
  for (const s of v.sections) {
    if (s === "approved" && v.approved) item.append(h("p", `Approved: ${v.approved.label}`, { class: "label" }));
    if (s === "figures" && v.figures) {
      const d = h("div", undefined, { class: "figures" });
      d.append(h("h3", "The calculation"));
      for (const b of v.figures.bills) d.append(h("p", `${b.supplier}, ${b.invoice}: ${b.amount}, due ${b.due} [${b.source}]`, { class: "bill" }));
      for (const o of v.figures.options) {
        const card = h("div", undefined, { class: "option" });
        card.append(h("p", o.label + (o.unchecked ? " (NOT CHECKED)" : " (checked)") + (o.submitBy ? `, before ${o.submitBy.slice(0, 16).replace("T", " ")}` : ""), { class: "label" }));
        const dl = h("dl");
        for (const f of o.figures) dl.append(h("dt", f.name.replaceAll("_", " ")), h("dd", `${f.value} (${f.how}; from ${f.sources.join(", ")})`));
        card.append(dl);
        d.append(card);
      }
      item.append(d);
    }
    if (s === "reason" && v.reason) {
      const d = h("div", undefined, { class: "reason" });
      d.append(h("h3", "Why"), h("p", v.reason.text));
      for (const r of v.reason.notOffered) d.append(h("p", `Not offered: ${r.id} (${r.why})`, { class: "rejected" }));
      for (const f of v.reason.flags) d.append(h("p", f, { class: "flag" }));
      item.append(d);
    }
    if (s === "decision" && v.decision) {
      const d = h("div", undefined, { class: "decision" });
      d.append(h("h3", v.decision.question));
      const several = v.decision.options.length > 1;
      for (const o of v.decision.options) {
        d.append(h("p", o.label + (o.unchecked ? " (NOT CHECKED)" : " (checked)"), { class: "label" }));
        for (const w of o.will ?? []) {
          d.append(h("p", `Approving does this: ${w.say}`));
          if (w.text) d.append(h("pre", w.text, { class: "sent" }));
        }
        if (o.cannot) d.append(h("p", `I can't do this one myself: ${o.cannot}`, { class: "meta" }));
        const hashes = data.approve?.[o.id];
        if (!can("decide")) continue;
        if (o.will && hashes) d.append(button("Approve", `Approve: ${o.label}`, () => act({ action: "approve", taskId: v.taskId, revision: v.revision, choice: o.id, hashes })));
        else if (o.will) d.append(h("p", "This app can't approve here. Open the item on your inbox page.", { class: "meta" }));
        else d.append(button(o.cannot ? "Note this choice" : "Approve", `${o.cannot ? "Note" : "Approve"}: ${o.label}`, () => act({ action: "decide", taskId: v.taskId, revision: v.revision, choice: o.id })));
      }
      // No sits with Approve, the same size and one click: saying no is as easy as saying yes.
      if (can("decide") && v.decision.options.length) d.append(button("No", several ? "No, none of these" : "No", () => act({ action: "decide", taskId: v.taskId, revision: v.revision, choice: "none" })));
      item.append(d);
    }
    if (s === "draft") {
      const d = h("div", undefined, { class: "draft" });
      d.append(h("h3", "The drafted reply"));
      if (!v.draft) d.append(h("p", "No draft for this revision."));
      else {
        d.append(h("p", `To ${v.draft.recipient}. Not sent.`, { class: "meta" }));
        const ta = h("textarea", undefined, { "aria-label": "Draft reply", rows: "5" }) as HTMLTextAreaElement;
        ta.value = v.draft.body;
        if (!can("edit-draft")) ta.readOnly = true;
        d.append(ta);
        const draft = v.draft;
        if (can("edit-draft")) d.append(button("Save the draft", "Save the edited draft", () => act({ action: "edit-draft", taskId: v.taskId, draftId: draft.id, body: ta.value })));
      }
      item.append(d);
    }
    if (s === "sources" && v.sources) {
      const d = h("div", undefined, { class: "sources" });
      d.append(h("h3", "Sources"));
      const ol = h("ul");
      for (const x of v.sources) ol.append(h("li", `${x.at.slice(0, 16).replace("T", " ")} · ${x.summary} [${x.id}]`));
      d.append(ol);
      item.append(d);
    }
    if (s === "history") for (const x of v.done ?? []) item.append(h("p", x.state === "done" ? `Done, as you approved: ${x.say} (receipt ${x.receipt})` : x.state === "mismatch" ? `Please check: ${x.say}. The receipt doesn't match what you approved, so I won't repeat it.` : `Not known yet: ${x.say}. I'll read the receipt before anything else.`, { class: "label" }));
    if (s === "history" && v.history) {
      const d = h("div", undefined, { class: "history" });
      d.append(h("h3", "History"));
      const ol = h("ol");
      for (const x of v.history) ol.append(h("li", `Revision ${x.revision}: ${x.reason}`));
      d.append(ol);
      item.append(d);
    }
  }
  if (data.pending) {
    const p = data.pending;
    const d = h("div", undefined, { class: "option", role: "group", "aria-label": "Confirm the change" });
    d.append(h("p", p.readBack), button("Yes, apply this", "Yes, apply this change to the duty", () => act({ action: "confirm", taskId: v.taskId, dutyId: p.dutyId, version: p.version })));
    item.append(d);
  }
  if (v.duty && v.duty.status === "active") {
    const duty = v.duty;
    if (can("pause")) item.append(button(`Pause ${duty.title}`, `Pause the duty ${duty.title}`, () => act({ action: "pause", taskId: v.taskId, dutyId: duty.id })));
    if (can("narrow")) {
      const amount = h("input", undefined, { type: "number", min: "0", step: "1000", "aria-label": "Only bills of at least this many rupees" }) as HTMLInputElement;
      amount.value = String(duty.minAmountPkr ?? 0);
      item.append(amount, button("Only bills this big or bigger", "Narrow the duty to bills of at least this amount", () => act({ action: "narrow", taskId: v.taskId, dutyId: duty.id, minAmountPkr: Math.max(0, Math.round(Number(amount.value) || 0)) })));
    }
    if (can("disconnect")) for (const s of duty.sources ?? []) item.append(button(`Disconnect ${s}`, `Stop this duty reading ${s}`, () => act({ action: "disconnect", taskId: v.taskId, dutyId: duty.id, source: s })));
  }
  root.append(item);
}

export const CSS = `
.brief{white-space:pre-wrap}
:root{color-scheme:light dark;font-family:var(--font-sans,system-ui,sans-serif)}
body{margin:0;padding:12px;background:var(--color-background-primary,Canvas);color:var(--color-text-primary,CanvasText)}
h2{font-size:1.05rem;margin:.75rem 0 .4rem}h3{font-size:.95rem;margin:.6rem 0 .3rem}
ul,ol{padding-left:1.1rem;margin:0}li{margin:.35rem 0}
.list li{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}.state{font-size:.8rem;opacity:.75;min-width:7rem}
.option{border:1px solid color-mix(in srgb,currentColor 25%,transparent);border-radius:8px;padding:.5rem;margin:.4rem 0}
.label{font-weight:600;margin:.1rem 0}dl{margin:.2rem 0;font-size:.9rem}dt{opacity:.75}dd{margin:0 0 .3rem 0}
.meta,.rejected,.flag{opacity:.8;font-size:.85rem}
textarea{width:100%;box-sizing:border-box;font:inherit;padding:.4rem;border-radius:6px}
.sent{white-space:pre-wrap;font:inherit;border-left:3px solid currentColor;padding-left:.6rem;margin:.3rem 0}
button{font:inherit;padding:.45rem .9rem;margin:.2rem .4rem .2rem 0;border-radius:8px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;min-height:44px}
button:focus-visible{outline:3px solid Highlight;outline-offset:2px}button:disabled{opacity:.5}
@media (max-width:420px){button{display:block;width:100%}}
`;
