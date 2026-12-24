// Step 13: the few things the worker does in a page. No tool here runs a script a model wrote: `EXTRACT` is the only
// code that reads a page, the same text in the real browser and in the tests.
export type Table = { head: string[]; rows: string[][] };
export type View = {
  host: string;
  /** Never a query string: what is recorded about a page is its host and path. */
  path: string;
  title: string;
  /** What a person sees. */
  text: string;
  /** Text the page holds and doesn't show. */
  hidden: string;
  alerts: string[];
  tables: Table[];
  links: { text: string; href: string }[];
  forms: { id: string; fields: string[] }[];
};
export interface Driver {
  goto(url: string): Promise<View>;
  /** Reads the page that is open now, without loading anything. */
  view(): Promise<View>;
  /** Fills a form's named fields and sends it, once. */
  submit(form: string, values: Record<string, string>): Promise<View>;
  /** The bytes of a file at a URL on the open page's own host, as text. Never opened, never run. */
  download(url: string): Promise<string>;
}
/** The session refused the host: it isn't on the company's list. */
export class BlockedHost extends Error {}
/** The session is gone: closed by the platform, or never opened. */
export class SessionLost extends Error {}

export const EXTRACT = String.raw`(function (document, location, getComputedStyle) {
  var BLOCK = /^(P|DIV|LI|TR|H1|H2|H3|H4|SECTION|ARTICLE|HEADER|FOOTER|MAIN|NAV|UL|OL|TABLE|FORM|LABEL|BR|BUTTON|TITLE)$/;
  var seen = [], unseen = [];
  function invisible(el) {
    var s = getComputedStyle(el), size = parseFloat(s.fontSize);
    return s.display === "none" || s.visibility === "hidden" || s.opacity === "0" || (size > 0 && size < 2) || el.hasAttribute("hidden") || el.getAttribute("aria-hidden") === "true";
  }
  function walk(node, hidden) {
    for (var c = node.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) (hidden ? unseen : seen).push(c.nodeValue);
      if (c.nodeType === 8 && c.nodeValue.trim().length > 20) unseen.push("\n" + c.nodeValue + "\n");
      if (c.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(c.tagName)) continue;
      var h = hidden || invisible(c), out = h ? unseen : seen, b = BLOCK.test(c.tagName);
      if (b) out.push("\n");
      if (/^T[DH]$/.test(c.tagName)) out.push(" ");
      walk(c, h);
      if (b) out.push("\n");
    }
  }
  walk(document.body, false);
  function clean(t) { return t.replace(/[ \t\r\f\u00a0]+/g, " ").split("\n").map(function (x) { return x.trim(); }).filter(Boolean).join("\n").slice(0, 60000); }
  function all(q, root) { return Array.prototype.slice.call((root || document).querySelectorAll(q)); }
  function cell(x) { return clean(x.textContent || "").replace(/\n/g, " "); }
  var url = new URL(String(location.href));
  return {
    host: url.hostname, path: url.pathname, title: document.title, text: clean(seen.join("")), hidden: clean(unseen.join("")),
    alerts: all("[role=alert]").map(cell),
    tables: all("table").filter(function (t) { return !invisible(t); }).map(function (t) {
      return { head: all("thead th", t).map(cell), rows: all("tbody tr", t).filter(function (r) { return !invisible(r); }).map(function (r) { return all("td", r).map(cell); }) };
    }),
    links: all("a[href]").map(function (a) { return { text: cell(a), href: new URL(a.getAttribute("href"), url).href }; }),
    forms: all("form").map(function (f) { return { id: f.id, fields: all("input[name],textarea[name],select[name]", f).map(function (i) { return i.getAttribute("name"); }) }; })
  };
})`;
