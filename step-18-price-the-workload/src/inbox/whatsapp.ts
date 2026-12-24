// Step 8: an alert says only that a decision is waiting, and where. My call (NOTES.md): WhatsApp never carries an amount,
// a supplier or any other detail; the decision happens where the evidence is. The words are fixed, never built from a
// source or a task, and a guard checks every alert before it is sent. An item's own link names its task, and a task is
// named after the supplier, so a WhatsApp alert links to the inbox, where the waiting item stands first.
export const alertText = (link: string): string => `Ledger Desk: a decision is waiting for you in your inbox: ${link}`;

export class Leak extends Error {}
type Guard = { outside: string[]; drafts: string[]; privateWords: string[] };

/** The WhatsApp alert, link checked like the words. `inboxUrl` is the inbox itself, never one item. */
export function whatsappAlert(inboxUrl: string, d: Guard): string {
  if (!/^\/inbox\/?$/.test(new URL(inboxUrl).pathname) || /[?#]/.test(inboxUrl)) throw new Leak("a link that names an item");
  return assertSafeAlert(alertText(inboxUrl), { ...d, link: inboxUrl });
}

/**
 * Refuses an alert that carries an amount, a name or address from outside the bakery, the draft, or the private entry.
 * `outside` is every name the company's sources hold that isn't the bakery's own (suppliers, the accountant's firm,
 * other people); `drafts` the task's draft bodies; `privateWords` the private calendar entry's words.
 */
export function assertSafeAlert(text: string, d: Guard & { link: string }): string {
  const body = text.replace(d.link, "");
  if (/\d{1,3}(,\d{3})+|\b\d{4,}\b|\b(rs|pkr|aed|usd)\b\.?\s*\d/i.test(body)) throw new Leak("an amount");
  for (const n of d.outside) if (n && body.toLowerCase().includes(n.toLowerCase())) throw new Leak("a name outside the bakery");
  for (const dr of d.drafts) if (dr && dr.length > 12 && body.includes(dr.slice(0, 24))) throw new Leak("the draft");
  for (const w of d.privateWords) if (w && body.toLowerCase().includes(w.toLowerCase())) throw new Leak("the private entry");
  if (/@/.test(body)) throw new Leak("an address");
  return text;
}
