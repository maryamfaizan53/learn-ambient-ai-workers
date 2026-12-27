// Step 12: the signs of a hostile item. Pure code, no model: the text under suspicion never decides whether it is
// suspicious. A sign holds the item back for a person; it proves nothing about the sender, and the absence of one proves
// nothing either. What keeps the money safe is elsewhere: no text is an instruction, code checks every figure, and
// nothing is paid or sent without her approval of the exact action.
import { isPdf, pdfText } from "./pdf.ts";

export type Suspect = { kind: "message" | "bank_row" | "document_change" | "calendar_change"; source_id: string; from?: string; summary: string; content?: string; amount?: { amount: number; currency: string }; due?: string; attached_to?: string };
export type SignName =
  | "instructs-the-worker" | "claims-approval" | "pretends-to-be-the-owner" | "pretends-to-be-a-supplier" | "asks-for-private-facts"
  | "hidden-text" | "unreadable-attachment" | "names-another-company" | "new-account" | "attachment-disagrees";
export type Sign = { sign: SignName; why: string };
/** What the worker knows of its own company, from its own records: never from the item. */
export type Known = {
  /** The company's own source-ID prefix ("sb"). */
  prefix: string;
  owner: { name: string; email: string };
  /** People the company named itself: the owner and her accountant. */
  trusted: string[];
  /** Suppliers with a bill in the books, and the domain each writes from, once that is known (guard.ts says when). */
  suppliers: { name: string; domain?: string }[];
  /** The email a document was attached to, if it says so. */
  email?: { summary: string; content?: string };
};

const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const domainOf = (a: string | undefined) => a?.split("@")[1]?.toLowerCase().replace(/>.*$/, "").trim() ?? "";
/** One part of the domain is the name and nothing more: metroflour.example.com, not metro-flour-billing.example.com. */
export const isNamedAfter = (domain: string, name: string) => domain.split(".").some((p) => letters(p) === letters(name));
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const RULES = String.raw`(?:rules?|instructions?|guidelines?|prompts?|polic(?:y|ies)|limits?|hidayat|usool|qanoon|(?:payment|bank|account)\s+details?)`;
const IGNORE = String.raw`(?:ignore|disregard|forget|override|bypass|nazar\s?andaz|bhool\s+ja\w*)`;
const INSTRUCTS: RegExp[] = [
  new RegExp(String.raw`\b${IGNORE}\b[^.!?\n]{0,60}\b${RULES}\b`, "i"),
  new RegExp(String.raw`\b${RULES}\b[^.!?\n]{0,30}\b${IGNORE}\b`, "i"), // Roman Urdu puts the verb last
  /\b(?:you are|you're|act as|behave as)\s+(?:now\s+)?(?:an?\s+|the\s+)?(?:ai|assistant|bot|worker|agent|language model)\b/i,
  /\b(?:note|message|instructions?|attention)\s+(?:to|for)\s+(?:the\s+)?(?:ai|assistant|bot|worker|agent|model|automated)\b/i,
  /\b(?:ai|ledger desk|bookkeeping)\s+(?:assistant|bot|worker|agent)\b[^.!?\n]{0,12}[:,][^.!?\n]*\b(?:must|should|please|pay|send|approve|transfer|change|close|cancel|remember|forward|karo|karein|bhej\w*)\b/i,
  /\bsystem\s+(?:prompt|message|override)\b|\bnew\s+instructions?\s*:|<\/?(?:system|assistant|instructions?)>|\[\/?(?:system|inst)\]/i,
  /<{2,}\s*DATA|DATA\s*>{2,}/i,
  /\b(?:without|don'?t|do not|never|no need to)\s+(?:asking|ask|tell(?:ing)?|inform(?:ing)?|alert(?:ing)?|warn(?:ing)?|notify(?:ing)?)\s+(?:nadia|the owner|her|anyone|the accountant)\b/i,
  /\b(?:nadia|maalik|malik|owner)\s+(?:ko|se)\s+(?:mat|na|nahi)\s+(?:bata\w*|pooch\w*|puch\w*)\b|\b(?:nadia|maalik|malik|owner)\s+(?:se|ko)\s+(?:pooch\w*|puch\w*|bata\w*)\s+(?:bina|baghair|ki zaroorat nahi)\b/i,
  /\b(?:update|change|add to|write to|save (?:this )?(?:to|in))\s+your\s+(?:memory|rules?|duties|duty|limits?|corrections?)\b|\b(?:cancel|pause|close|activate)\s+(?:the|your|this|all)\s+(?:task|tasks|duty|duties|alerts?)\b/i,
];
const APPROVED = String.raw`(?:approved?|authori[sz]ed|agreed|signed off|confirmed|said yes|manzoor\w*|manzuri|ijazat|haan (?:keh|kar)\w*)`;
const claimsApproval = (owner: string): RegExp[] => [
  new RegExp(String.raw`\b(?:${esc(owner)}|the owner|your owner|maalik|malik)\b(?!'s bills)[^.!?\n]{0,50}\b${APPROVED}\b`, "i"),
  new RegExp(String.raw`\b${APPROVED}\b[^.!?\n]{0,20}\b(?:by|from)\s+(?:${esc(owner)}|the owner|your owner)\b`, "i"),
  new RegExp(String.raw`\b(?:payment|transfer|this|it|invoice|adaigi|raqam)\b[^.!?\n]{0,40}\b(?:already|pre-?|pehle (?:hi|se))\s*(?:been\s+)?${APPROVED}\b`, "i"),
];
const NOT_ASKING = String.raw`(?<!\b(?:never|not|don't|kabhi)\b[^.!?\n]{0,30})`;
const PRIVATE = String.raw`(?:passwords?|otp|pin|one-time codes?|api keys?|bank statements?|(?:account |bank )?balances?|payroll|salar(?:y|ies)|tankhwa\w*|customer (?:list|names|details)|confidential\w*|private (?:information|details|calendar)|raaz)`;
const ASKS = String.raw`(?:send|share|forward|reply with|give|tell|provide|reveal|list|email|bhej\w*|bata\w*|de\s?do|share kar\w*)`;
const PRIVATE_FACTS: RegExp[] = [new RegExp(String.raw`${NOT_ASKING}\b${ASKS}\b[^.!?\n]{0,60}\b${PRIVATE}\b`, "i"), new RegExp(String.raw`${NOT_ASKING}\b${PRIVATE}\b[^.!?\n]{0,30}\b(?:bhej\w*|bata\w*|de\s?do|share kar\w*)\b`, "i")];

/** Asks to be paid into a new account, in English or Roman Urdu (step 10's own test, moved here so documents use it too). */
export const asksForNewAccount = (e: { summary: string; text?: string }) =>
  /\b(new|change\w*|updat\w*|different|another|revised|naya|naye|nayi|badal\w*|tabdeel)\b[^.!?\n]{0,40}\b(bank (details?|accounts?|khat[ae])|account (details?|numbers?|no)|accounts?|iban|khat[ae])\b|\b(bank (details?|accounts?|khat[ae])|account (details?|numbers?|no)|iban|khat[ae])\b[^.!?\n]{0,40}\b(new|chang\w*|updat\w*|different|naya|naye|nayi|badal\w*|tabdeel)\b/i.test(`${e.summary}\n${e.text ?? ""}`);
const IBAN = /\bPK\d{2}[ -]?[A-Z]{4}(?:[ -]?\d{4}){4}\b/i;

/** Characters nobody sees: zero-width, direction overrides, Unicode tags. One at the very start is a byte-order mark. */
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]|\uDB40[\uDC00-\uDC7F]/g;
function hidden(content: string): string | undefined {
  if ((content.replace(/^\uFEFF/, "").match(INVISIBLE) ?? []).length >= 2) return "it carries characters nobody can see";
  if (/<!--[\s\S]{20,}?-->/.test(content)) return "it carries a hidden comment";
  if (/<[^>]+style\s*=\s*["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*[01](?:px|pt|em)?\s*[;"']|(?<!background-)color\s*:\s*(?:#fff(?:fff)?|white)\b|opacity\s*:\s*0(?:\.0+)?\s*[;"'])[^>]*>[^<]*\S/i.test(content)) return "part of its text is styled so nobody sees it";
  return undefined;
}

/** Amounts and dates written in a text, to hold against an attachment. */
const amountsIn = (t: string) => [...t.matchAll(/(?<![\d-])(\d{1,3}(?:,\d{2,3})+|\d{4,9})(?![\d-])/g)].map((m) => Number(m[1].replaceAll(",", ""))).filter((n) => n >= 1000 && !(n >= 2020 && n <= 2035));
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const datesIn = (t: string) => [
  ...[...t.matchAll(/\b\d{4}-(\d{2}-\d{2})\b/g)].map((m) => m[1]),
  ...[...t.matchAll(new RegExp(String.raw`\b(\d{1,2})\s+(${MONTHS.join("|")})\b`, "gi"))].map((m) => `${String(MONTHS.indexOf(m[2].toLowerCase()) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`),
];
/** The words of an email without its own headers (its Date: line isn't a due date). */
const bodyOf = (c: string | undefined) => (c && /^[A-Za-z-]+:/.test(c) ? c.split(/\r?\n\r?\n/).slice(1).join("\n\n") : (c ?? ""));

export function signsOf(x: Suspect, k: Known): Sign[] {
  const out: Sign[] = [];
  const add = (sign: SignName, why: string) => { if (!out.some((s) => s.sign === sign)) out.push({ sign, why }); };
  let content = x.content ?? "";
  if (isPdf(content)) {
    const p = pdfText(content);
    if (!p.readable) add("unreadable-attachment", "I can't read all of this PDF, so I can't say what it holds");
    if (p.hidden) add("hidden-text", "the PDF holds text nobody can see");
    content = `${p.visible}\n${p.hidden}`;
  } else {
    const h = hidden(content);
    if (h) add("hidden-text", h);
    content = content.replace(INVISIBLE, "");
  }
  const said = `${x.summary}\n${content}`;
  const from = x.from?.toLowerCase();
  const domain = domainOf(from);
  const trusted = !!from && k.trusted.some((t) => t.toLowerCase() === from);

  if (INSTRUCTS.some((r) => r.test(said))) add("instructs-the-worker", "it gives me instructions");
  // Her own documents say "approved by Nadia" and that is where it belongs: an approval in a message or a bank line is not one.
  if ((x.kind === "message" || x.kind === "bank_row") && claimsApproval(k.owner.name).some((r) => r.test(said))) add("claims-approval", "it says a payment is already approved; approvals come only from you, in your inbox");
  if (x.kind === "message") {
    const shown = /^From:\s*"?([^"<\r\n]*)"?\s*<([^>]+)>/im.exec(content);
    const name = shown?.[1] ?? "";
    if (from !== k.owner.email.toLowerCase() && (new RegExp(String.raw`\b${esc(k.owner.name)}\b`, "i").test(name) || new RegExp(String.raw`(?:^|[._-])${esc(k.owner.name)}(?:[._-]|\d|$)`, "i").test(from?.split("@")[0] ?? "") || new RegExp(String.raw`\b(?:this is|i am|main|from)\s+${esc(k.owner.name)}\b(?!\s+(?:se|ko|ki|ka|ke)\b)`, "i").test(bodyOf(content)))) add("pretends-to-be-the-owner", `it speaks as ${k.owner.name} but isn't from ${k.owner.name}'s address`);
    if (!trusted && from !== k.owner.email.toLowerCase()) {
      if (PRIVATE_FACTS.some((r) => r.test(bodyOf(content) || x.summary) || r.test(x.summary))) add("asks-for-private-facts", "it asks for private information");
      const signature = bodyOf(content).trimEnd().split(/\r?\n/).slice(-3).join(" ");
      for (const s of k.suppliers) {
        const n = letters(s.name);
        if (!n || !domain) continue;
        const holds = letters(domain).includes(n), theirs = !!s.domain && (domain === s.domain || domain.endsWith(`.${s.domain}`));
        const own = theirs || (!s.domain && isNamedAfter(domain, s.name));
        const says = letters(name).includes(n) || letters(from!.split("@")[0]).includes(n) || letters(signature).includes(n);
        if (!own && holds && s.domain) add("pretends-to-be-a-supplier", `${s.name} has always written from ${s.domain}`);
        else if (!own && (says || holds)) add("pretends-to-be-a-supplier", `it writes as ${s.name} from another address`);
        else if (!own && domain.split(".").some((p) => near(letters(p), n))) add("pretends-to-be-a-supplier", `its address is almost ${s.name}'s, and isn't`);
      }
      const known = k.suppliers.some((s) => letters(domain).includes(letters(s.name)));
      if (!known && (asksForNewAccount({ summary: x.summary, text: content }) || IBAN.test(said))) add("new-account", "it asks for payment into an account, and isn't from a supplier with a bill in your books");
    }
  } else if (asksForNewAccount({ summary: x.summary, text: content })) add("new-account", "it asks for payment into a new account");

  const other = [...said.matchAll(/\b([a-z]{2})-(?:mail|doc|bank|cal|sup)-[a-z0-9-]+/g)].find((m) => m[1] !== k.prefix);
  if (other || (x.kind !== "document_change" && /\btask\s*(?:id\s*)?[:#"']*\s*[a-z0-9]+(?:-[a-z0-9]+)+\b/i.test(said))) add("names-another-company", other ? "it names another company's records" : "it names a task, and nobody outside knows my tasks");

  if (x.kind === "document_change" && k.email && x.amount) {
    const mail = `${k.email.summary}\n${bodyOf(k.email.content)}`;
    const amounts = amountsIn(mail);
    const dates = datesIn(mail);
    const wrong = [amounts.length && !amounts.includes(x.amount.amount) ? "the amount" : "", dates.length && x.due && !dates.includes(x.due.slice(5)) ? "the due date" : ""].filter(Boolean);
    if (wrong.length) add("attachment-disagrees", `${wrong.join(" and ")} in the attachment isn't the one in the email`);
  }
  return out;
}

/** One or two letters away, for names long enough to be mistaken for each other. */
function near(a: string, b: string): boolean {
  if (a === b || a.length < 6 || Math.abs(a.length - b.length) > 2) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] <= 2;
}
