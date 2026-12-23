// The udhaar review screen's view (step 22): pure DOM building, so it can be tested without a host.
// Customer data is ALWAYS set with textContent, never innerHTML: a name like "<script>" shows as text.
// Native buttons give keyboard use and visible focus for free; every button has a spoken label.
export type ReviewData = {
  asOf: string;
  pending: Array<{ proposalId: string; question: string }>;
  balances: Array<{ name: string; balance: string }>;
};
export type Answer = "yes" | "no";

export function renderReview(doc: Document, root: HTMLElement, data: ReviewData, onAnswer: (proposalId: string, answer: Answer) => void) {
  root.replaceChildren();
  const h = (tag: string, text?: string, attrs: Record<string, string> = {}) => {
    const el = doc.createElement(tag);
    if (text !== undefined) el.textContent = text;
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };

  const waiting = h("section", undefined, { "aria-labelledby": "waiting-h" });
  waiting.append(h("h2", `Pakki karne wali entries (${data.pending.length})`, { id: "waiting-h" }));
  if (data.pending.length === 0) waiting.append(h("p", "Koi entry intezar mein nahi."));
  const list = h("ol");
  for (const p of data.pending) {
    const li = h("li");
    li.append(h("p", p.question));
    const yes = h("button", "Haan, sahi hai", { type: "button", "aria-label": `Haan: ${p.question}`, "data-id": p.proposalId, "data-answer": "yes" });
    const no = h("button", "Nahi", { type: "button", "aria-label": `Nahi: ${p.question}`, "data-id": p.proposalId, "data-answer": "no" });
    yes.addEventListener("click", () => { (yes as HTMLButtonElement).disabled = true; (no as HTMLButtonElement).disabled = true; onAnswer(p.proposalId, "yes"); });
    no.addEventListener("click", () => { (yes as HTMLButtonElement).disabled = true; (no as HTMLButtonElement).disabled = true; onAnswer(p.proposalId, "no"); });
    li.append(yes, no);
    list.append(li);
  }
  waiting.append(list);

  const owed = h("section", undefined, { "aria-labelledby": "owed-h" });
  owed.append(h("h2", "Kis ka kitna baaki hai", { id: "owed-h" }));
  const table = h("table");
  const head = h("tr");
  head.append(h("th", "Customer", { scope: "col" }), h("th", "Baaki (Rs)", { scope: "col" }));
  table.append(head);
  for (const b of data.balances) {
    const tr = h("tr");
    tr.append(h("td", b.name), h("td", b.balance));
    table.append(tr);
  }
  owed.append(table, h("p", `As of ${data.asOf}`, { class: "asof" }));
  root.append(waiting, owed);
}

export const CSS = `
:root{color-scheme:light dark;font-family:var(--font-sans,system-ui,sans-serif)}
body{margin:0;padding:12px;background:var(--color-background-primary,Canvas);color:var(--color-text-primary,CanvasText)}
h2{font-size:1.05rem;margin:.75rem 0 .4rem}
ol{padding-left:1.2rem;margin:0}
li{margin:.5rem 0}
li p{margin:.2rem 0}
button{font:inherit;padding:.45rem .9rem;margin:.2rem .4rem .2rem 0;border-radius:8px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;min-height:44px}
button:focus-visible{outline:3px solid Highlight;outline-offset:2px}
button:disabled{opacity:.5}
table{border-collapse:collapse;width:100%}
th,td{text-align:left;padding:.3rem .4rem;border-bottom:1px solid color-mix(in srgb,currentColor 20%,transparent)}
td:last-child,th:last-child{text-align:right}
.asof{opacity:.7;font-size:.85rem}
@media (max-width:420px){button{display:block;width:100%}}
`;
