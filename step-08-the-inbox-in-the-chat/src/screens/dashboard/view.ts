// Step 38: the dashboard screen's view. It draws ONLY parts from the fixed library (src/dashboard/parts.ts),
// with textContent for every value (a customer named "<img onerror>" shows as text). The trend is drawn with
// plain bars whose widths are computed here from exact paisa; no chart library, nothing loaded from the network.
import type { Dashboard, Part } from "../../dashboard/parts.ts";

export const CSS = `body{font:15px/1.4 system-ui,sans-serif;margin:0;padding:12px;color:var(--color-text-primary,#111);background:var(--color-background-primary,#fff)}
section{border:1px solid #8884;border-radius:8px;padding:10px 12px;margin:0 0 10px}h2{font-size:15px;margin:0 0 6px}
table{border-collapse:collapse;width:100%}td{padding:2px 4px}td.n{text-align:right;font-variant-numeric:tabular-nums}
.bar{height:10px;border-radius:3px;background:#c2410c;display:block}.bar.r{background:#15803d}.muted{opacity:.7;font-size:13px}
.big{font-size:22px;font-weight:600}button{font:inherit;padding:6px 12px;min-height:40px}button:focus-visible{outline:2px solid #2563eb;outline-offset:2px}@media (max-width:420px){td.n{white-space:nowrap}}`;

const paisa = (a: string) => { const neg = a.startsWith("-"); const [w, f = "00"] = a.replace("-", "").split("."); const p = BigInt(w) * 100n + BigInt(f.padEnd(2, "0").slice(0, 2)); return neg ? -p : p; };
const rs = (a: string) => `Rs ${a}`;

/** onOpenReview: the link to the step 22 review screen. It only asks the host to open that screen; it never answers an entry. */
export function renderDashboard(doc: Document, root: HTMLElement, d: Dashboard, onOpenReview?: () => void) {
  root.replaceChildren();
  const h = (tag: string, text?: string, attrs: Record<string, string> = {}) => {
    const el = doc.createElement(tag);
    if (text !== undefined) el.textContent = text;
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };
  const row = (cells: Array<[string, boolean?]>) => { const tr = h("tr"); for (const [t, n] of cells) tr.append(h("td", t, n ? { class: "n" } : {})); return tr; };

  for (const p of d.parts) root.append(section(p));
  root.append(h("p", `Tamaam raqam PKR mein, ${d.asOf} tak.`, { class: "muted" }));

  function section(p: Part) {
    const s = h("section", undefined, { "aria-label": p.part });
    if ("notAllowed" in p) { s.append(h("p", "Yeh hissa aap ke role ke liye nahi.")); return s; }
    if (p.part === "today_total") {
      s.append(h("h2", `Aaj ka total (${p.day})`), h("p", `Udhaar ${rs(p.udhaar)}`, { class: "big" }), h("p", `Wapsi ${rs(p.repayment)} · ${p.entries} entries`, { class: "muted" }));
    } else if (p.part === "who_owes") {
      s.append(h("h2", `Kis par kitna udhaar (total ${rs(p.total)})`));
      if (p.rows.length === 0) s.append(h("p", "Kisi par udhaar nahi."));
      const t = h("table"); for (const r of p.rows) t.append(row([[r.name], [rs(r.balance), true]])); s.append(t);
      if (p.more) s.append(h("p", `Aur ${p.more} log (text jawab mein poori list).`, { class: "muted" }));
    } else if (p.part === "waiting") {
      s.append(h("h2", `Pakki karne wali entries (${p.rows.length + p.more})`));
      if (p.rows.length === 0) s.append(h("p", "Koi entry intezar mein nahi."));
      const ol = h("ol"); for (const r of p.rows) ol.append(h("li", r.question)); s.append(ol);
      if (p.rows.length) {
        s.append(h("p", "Haan ya nahi kehne ke liye udhaar review kholen. Yeh screen sirf dikhati hai, kuch post nahi karti.", { class: "muted" }));
        if (onOpenReview) { const b = h("button", "Review kholen", { type: "button", "aria-label": "Udhaar review screen kholen" }); b.addEventListener("click", onOpenReview); s.append(b); }
      }
    } else if (p.part === "trend_7d") {
      s.append(h("h2", "Pichle 7 din"));
      const max = p.days.reduce((m, x) => { const a = paisa(x.udhaar), b = paisa(x.repayment); return a > m ? a : b > m ? b : m; }, 0n);
      const pct = (a: string) => (max === 0n ? "0" : String(Number((paisa(a) * 100n) / max)));
      const t = h("table", undefined, { "aria-label": "Har din ka udhaar aur wapsi" });
      for (const x of p.days) {
        const tr = row([[x.day.slice(5)]]);
        const td = h("td"); td.style.width = "60%";
        td.append(h("span", "", { class: "bar", style: `width:${pct(x.udhaar)}%`, "aria-hidden": "true" }), h("span", "", { class: "bar r", style: `width:${pct(x.repayment)}%`, "aria-hidden": "true" }));
        tr.append(td, h("td", `${rs(x.udhaar)} / ${rs(x.repayment)}`, { class: "n" }));
        t.append(tr);
      }
      s.append(t, h("p", "Narangi: udhaar · Hara: wapsi", { class: "muted" }));
    }
    return s;
  }
}
