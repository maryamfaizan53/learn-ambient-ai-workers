// Step 31, route (c), the founder's decision of 15 Dec 2026 ("c free rehne ke liye yeh khatra qubool ha"):
// no Privacy Filter container. Before any text reaches the model:
//  - fixed formats (card numbers, CNIC-shaped ids, emails, phone numbers) are removed for good;
//  - names already in the shop's customer list become placeholders such as [C:1a2b3c], swapped back
//    before anything is saved or shown.
// Accepted limit, written down: a NEW customer's name (or a misspelling) is not in the list, so the first
// mention reaches the model as it is. This module fails closed: if the list can't be read, nothing is sent.
import type { Customer } from "../dsor/types.ts";

export class PrivacyUnavailable extends Error {}

const FIXED: Array<[RegExp, string]> = [
  [/(?<!\d)\d{5}-\d{7}-\d(?!\d)/g, "[ID]"],                   // CNIC-shaped (before cards: same digit count)
  [/(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g, "[CARD]"],          // 13 to 19 digits (cards; also long ids)
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[EMAIL]"],
  [/(?<![\d+])(?:\+|00)?\d{2,3}[ -]?\d{3}[ -]?\d{7}(?!\d)|(?<!\d)0\d{3}[ -]?\d{7}(?!\d)/g, "[PHONE]"],
];

function token(id: string): string {
  let h = 0x811c9dc5; // FNV-1a, enough to tell a shop's customers apart
  for (const ch of id) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 0x01000193) >>> 0; }
  return `[C:${h.toString(16).padStart(8, "0").slice(0, 6)}]`;
}
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function createPrivacy(customers: () => Promise<Customer[]>) {
  async function list() {
    try { return await customers(); } catch (e) { throw new PrivacyUnavailable(`customer list unavailable: ${(e as Error).message}`); }
  }
  return {
    async mask(text: string): Promise<string> {
      const all = await list();
      let out = text;
      for (const [re, label] of FIXED) out = out.replace(re, label);
      const named = all.filter((c) => c.name.trim().length > 0).sort((a, b) => b.name.length - a.name.length);
      if (named.length === 0) return out;
      // One pass over all names (longest first), so a placeholder is never scanned again.
      const byName = new Map(named.map((c) => [c.name.toLowerCase(), token(c.id)]));
      const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${named.map((c) => escape(c.name)).join("|")})(?![\\p{L}\\p{N}])`, "giu");
      return out.replace(re, (m) => byName.get(m.toLowerCase()) ?? m);
    },
    async restore(text: string): Promise<string> {
      const all = await list();
      const byToken = new Map(all.map((c) => [token(c.id), c.name]));
      return text.replace(/\[C:[0-9a-f]{6}\]/g, (t) => byToken.get(t) ?? t);
    },
  };
}
export type Privacy = ReturnType<typeof createPrivacy>;
