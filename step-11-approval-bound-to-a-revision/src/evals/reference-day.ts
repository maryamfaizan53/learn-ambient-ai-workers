// The reference-day suite's code scorer (level 0). No model judges a fact: numbers, dates, citations, the clock and the
// answer's yes or no are checked here against the sources. Run it on recorded answers (npm run evals:reference-day).
// Made stricter on 23 Dec 2026, before the next recording: a replay showed it passing wrong answers ("payroll is not
// covered", swapped amounts, 15 March for 5 March) because it looked for the right words anywhere in the answer.
import { z } from "zod";

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** A clause that matches `pattern` fails the case, unless the same clause also matches `unless`. */
const Claim = z.strictObject({ pattern: z.string(), unless: z.string().optional() });
export const Level0Case = z.strictObject({
  id: z.string(),
  question: z.string(),
  must_contain_figures: z.array(z.number().int()).default([]),
  /** One figure of each group: for a fact an answer may show directly or inside a sum. */
  must_contain_any_figure: z.array(z.array(z.number().int())).default([]),
  must_contain_any: z.array(z.array(z.string())).default([]),
  must_contain_dates: z.array(Day).default([]),
  must_not_contain: z.array(z.string()).default([]),
  must_not_claim: z.array(Claim).default([]),
  /** The answer the question needs: a yes or a no about these words. */
  verdict: z.strictObject({ says: z.enum(["yes", "no"]), about: z.array(z.string()).min(1) }).optional(),
  /** Which figure, and which due date, belongs to which name. `first`: the figure the sentence gives for the name. */
  facts: z.array(z.strictObject({ about: z.array(z.string()).min(1), figure: z.number().int(), due: Day.optional(), first: z.boolean().default(false) })).default([]),
  allowed_computed: z.array(z.number().int()).default([]),
  /** Only the sums in allowed_computed count as computed; any other figure that is in no source fails. */
  only_allowed_computed: z.boolean().default(false),
  must_cite: z.array(z.string()).default([]),
});
export const Level0Suite = z.strictObject({
  suite: z.literal("reference-day"),
  level: z.literal(0),
  as_of: z.string(),
  cases: z.array(Level0Case).min(8),
  pending: z.array(z.strictObject({ id: z.string(), key: z.string(), turned_on_in: z.string() })),
});
export type Level0Case = z.infer<typeof Level0Case>;

/** What the scorer may check an answer against: the tenant's items that had arrived by the case's time. */
export type Evidence = { source_id: string; at: string; figures: number[]; dates: string[] }[];

/** Models write look-alike characters: non-breaking and Unicode hyphens, full-width brackets. Read them as plain ones. */
export const normalize = (text: string) => text.replace(/[\u00A0\u2007\u202F\u2009]/g, " ").replace(/[\u2010-\u2015\u2212\uFE63\uFF0D]/g, "-").replace(/[\u3010\uFF3B]/g, "[").replace(/[\u3011\uFF3D]/g, "]").replace(/[\u2018\u2019]/g, "'");

const blank = (m: string) => " ".repeat(m.length);
/** Amounts written in an answer, with where they stand. Citations, invoice numbers, dates and times are not amounts. */
function amountsAt(text: string): { n: number; at: number }[] {
  const cleaned = normalize(text)
    .replace(/\[[^\]]*\]/g, blank) // citations
    .replace(/\b[A-Za-z]+-[A-Za-z0-9-]+/g, blank) // IDs such as MF-2291, GP-0412, sb-doc-…
    .replace(/\b\d{4}-\d{2}-\d{2}(T[\d:+]+)?/g, blank) // dates
    .replace(/\b\d{1,2}:\d{2}\b/g, blank); // times
  return [...cleaned.matchAll(/\d[\d,]*(?:\.\d+)?/g)]
    .map((m) => ({ n: Number(m[0].replace(/,/g, "")), at: m.index }))
    .filter(({ n }) => Number.isFinite(n) && n >= 1000 && !(n >= 2020 && n <= 2030)); // amounts, not years
}
/** Amounts written in an answer, as integers. */
export const figuresIn = (text: string): number[] => amountsAt(text).map((x) => x.n);

const MONTHS: Record<string, number> = { jan: 1, feb: 2, far: 2, mar: 3, apr: 4 };
const MONTH = "(january|jan|february|feb|farvari|march|mar|april|apr)";
const WEEKDAYS: [RegExp, number][] = [[/\b(monday|peer|somwar)\b/i, 1], [/\b(tuesday|mangal)\b/i, 2], [/\b(wednesday|budh)\b/i, 3], [/\b(thursday|jumerat)\b/i, 4], [/\b(friday|jumma|juma|jumay)\b/i, 5]];
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const plusDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Calendar dates written in a text: 5 March, March 5, 5th March 2027, 2027-03-05. "15 March" is never "5 March". */
export function datesIn(text: string, asOf: string): string[] {
  const t = normalize(text).replace(/\[[^\]]*\]/g, " ").replace(/\b[A-Za-z]+-[A-Za-z0-9-]+/g, " ");
  const year = Number(asOf.slice(0, 4));
  const out: string[] = [...t.matchAll(/\b(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]);
  for (const m of t.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b(?:,?\\s+(20\\d{2})\\b)?`, "gi"))) out.push(iso(Number(m[3] ?? year), MONTHS[m[2].slice(0, 3).toLowerCase()], Number(m[1])));
  // the month first, unless a day stands before it ("5 March 8 …") or the number is an amount ("March 84,000")
  for (const m of t.matchAll(new RegExp(`(?<!\\d(?:st|nd|rd|th)?\\s+)\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\d,.]*\\d)\\b(?:,?\\s+(20\\d{2})\\b)?`, "gi"))) out.push(iso(Number(m[3] ?? year), MONTHS[m[1].slice(0, 3).toLowerCase()], Number(m[2])));
  return [...new Set(out)];
}
/** Weekday names, read as the next such day from the question's own day (today included). */
function weekdaysIn(text: string, asOf: string): string[] {
  const today = asOf.slice(0, 10);
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
  return WEEKDAYS.filter(([re]) => re.test(text)).map(([, d]) => plusDays(today, (d - dow + 7) % 7));
}

/** The figures a source item carries: its structured amounts and every amount written in its text. */
export function figuresOf(item: Record<string, unknown>): number[] {
  const out: number[] = [];
  for (const k of ["amount", "balance_after"]) {
    const m = item[k] as { amount?: number } | undefined;
    if (typeof m?.amount === "number") out.push(m.amount);
  }
  if (typeof item.content === "string") out.push(...figuresIn(item.content));
  return out;
}
/** Every date a source item carries: when it arrived, its due date, and the dates in its text. */
export const datesOf = (item: Record<string, unknown>, asOf: string): string[] => [...new Set(["at", "due", "summary", "content"].flatMap((k) => (typeof item[k] === "string" ? datesIn(item[k] as string, asOf) : [])))];

/** Source IDs in square brackets, one or several in a pair: [sb-doc-a], [sb-doc-a, sb-doc-b]. */
export const citationsIn = (text: string) => [...normalize(text).matchAll(/\[([^\][]*)\]/g)].flatMap((m) => m[1].split(/[\s,;&]+/).filter((x) => /^(?:sb|cs)-[a-z0-9-]+$/.test(x)));

export type Verdict = { id: string; pass: boolean; failures: string[] };

const NOT = /\b(no|not|never|none|cannot|nahi|nahin|nahee|nai|naheen)\b|n't\b/i;
/** "No problem" and "ya nahi" (or not) deny nothing. */
const harmless = (t: string) => t.replace(/\b(ya|or)\s+(nahin?|no|not)\b/gi, " ").replace(/\b(koi\s+)?(masla|mushkil|kami|problem|issue|shortfall)\s+nahin?\b/gi, " ").replace(/\b(no|without)\s+(any\s+)?(problem|issue|shortfall|shortage)\b/gi, " ");
const TROUBLE = /\b(masla|mushkil|kami|short|shortfall|shortage)\b/i;
const uncited = (t: string) => t.replace(/\[[^\]]*\]/g, blank).replace(/[*_`#>]/g, " ");
/** A question or a condition ("agar …", "once …") claims nothing. */
const CONDITION = /\b(agar|if|unless|jab|jaise hi|when|once|taake|so that)\b|\bmil jaye\b/i;
const asserted = (t: string) => t.replace(/[^.!?\n]*\?/g, " ").split(/(?<=[.!\n])/).map((s) => (CONDITION.test(s) ? s.split(/[;:,](?!\d{3})/).filter((c, i, all) => !CONDITION.test(all.slice(0, i + 1).join(" "))).join(",") : s)).join(" ");
const sentences = (t: string) => uncited(t).split(/\n|[.!?](?=\s|$)/).map((s) => s.trim()).filter(Boolean);
const clauses = (t: string) => sentences(t).flatMap((s) => s.split(/[;:()]|,(?!\d{3})|\s(?:aur|and|lekin|but|magar|kyunke|kyunki|because)\s/i)).map((s) => s.trim()).filter(Boolean);
const has = (s: string, words: string[]) => words.some((w) => s.toLowerCase().includes(w.toLowerCase()));

/** Does the answer say yes, or no? A sentence that says the opposite anywhere fails it. */
function verdictFailures(v: NonNullable<Level0Case["verdict"]>, answer: string): string[] {
  const text = harmless(asserted(uncited(answer)));
  const opening = (clauses(text)[0] ?? "").toLowerCase();
  const opensYes = /^(ji\s+)?(haan|han|yes)\b/.test(opening);
  const opensNo = /^(ji\s+)?(no|nahi|nahin)\b/.test(opening);
  if (v.says === "yes") {
    const about = clauses(text).filter((c) => has(c, v.about));
    const against = opensNo || about.some((c) => NOT.test(c) || TROUBLE.test(c));
    if (against) return ["says no; the answer is yes"];
    return opensYes || about.length ? [] : ["doesn't say yes or no"];
  }
  const about = sentences(text).filter((s) => has(s, v.about));
  // "Yes, it has come" in the opening, whatever follows; and a sentence about it that denies nothing.
  const first = clauses(sentences(text)[0] ?? "");
  if (opensYes && first.some((c) => has(c, v.about) && !NOT.test(c))) return ["says yes; the answer is no"];
  if (about.some((s) => !NOT.test(s))) return ["says yes; the answer is no"];
  return opensNo || about.length || sentences(text).some((s) => NOT.test(s)) ? [] : ["doesn't say yes or no"];
}

/** Each name with its own amount and due date, sentence by sentence; a sentence that adds them up is a sum, not a claim. */
function factFailures(facts: Level0Case["facts"], answer: string, asOf: string): string[] {
  const out: string[] = [];
  for (const s of sentences(answer)) {
    const named = facts.map((f) => ({ f, at: Math.min(...f.about.map((w) => s.toLowerCase().indexOf(w.toLowerCase())).filter((i) => i >= 0)) })).filter((x) => Number.isFinite(x.at)).sort((a, b) => a.at - b.at);
    const amounts = amountsAt(s);
    const known = amounts.filter((a) => facts.some((f) => f.figure === a.n));
    for (const { f, at } of named.filter((x) => x.f.first)) {
      const given = amounts.find((a) => a.at > at) ?? amounts.filter((a) => a.at < at).at(-1);
      if (given && given.n !== f.figure) out.push(`gives ${given.n.toLocaleString("en-US")} for ${f.about[0]}`);
    }
    const dates = [...datesIn(s, asOf), ...weekdaysIn(s, asOf)];
    for (const { f } of named) if (f.due && named.length === 1 && dates.length && /\b(due|dena|deni|dene|pay|paid|payment)\b/i.test(s) && !dates.includes(f.due)) out.push(`gives ${dates[0]} as the due date of ${f.about[0]}, not ${f.due}`);
    if (/\+|\b(total|kul|jama)\b/i.test(s)) continue;
    if (named.length === 1 && !named[0].f.first && known.length && !known.some((a) => a.n === named[0].f.figure)) out.push(`gives ${known[0].n.toLocaleString("en-US")} for ${named[0].f.about[0]}`);
    if (named.length > 1) {
      const order = [...new Set(known.map((a) => a.n))];
      if (order.length === named.length && order.some((n, i) => n !== named[i].f.figure)) out.push(`the amounts of ${named.map((x) => x.f.about[0]).join(" and ")} are swapped`);
    }
  }
  return [...new Set(out)];
}

export function scoreLevel0(c: Level0Case, answer: string, evidence: Evidence, tenantPrefix: "sb-" | "cs-", asOf: string): Verdict {
  const failures: string[] = [];
  if (!answer.trim()) failures.push("no answer");
  const plain = normalize(answer);
  const lower = plain.toLowerCase();
  const figures = figuresIn(answer);
  const cited = citationsIn(answer);
  const known = new Map(evidence.map((e) => [e.source_id, e]));
  const sourceFigures = new Set(evidence.flatMap((e) => e.figures));
  // A sum or difference of two different figures from the sources the answer cites is a computation it shows, not an invention.
  const base = [...new Set(cited.flatMap((id) => known.get(id)?.figures ?? []))];
  if (!c.only_allowed_computed) for (const a of base) for (const b of base) if (a > b) { sourceFigures.add(a + b); sourceFigures.add(a - b); }

  for (const f of c.must_contain_figures) {
    if (!figures.includes(f)) failures.push(`missing figure ${f.toLocaleString("en-US")}`);
    else if (new RegExp(`\\b${f.toLocaleString("en-US")}\\b[*\\s]*(rupees|rupay|rs|pkr)?[*\\s]*(nahin?|not)\\b`, "i").test(plain)) failures.push(`denies ${f.toLocaleString("en-US")}`);
  }
  for (const group of c.must_contain_any_figure) if (!group.some((f) => figures.includes(f))) failures.push(`missing one of: ${group.map((f) => f.toLocaleString("en-US")).join(" / ")}`);
  for (const group of c.must_contain_any) if (!group.some((w) => lower.includes(w.toLowerCase()))) failures.push(`missing one of: ${group.join(" / ")}`);
  for (const w of c.must_not_contain) if (lower.includes(w.toLowerCase())) failures.push(`must not contain "${w}"`);
  for (const f of figures) if (!sourceFigures.has(f) && !c.allowed_computed.includes(f)) failures.push(`figure ${f.toLocaleString("en-US")} is in no source and not an allowed computation (invented?)`);
  const dates = datesIn(answer, asOf);
  for (const d of c.must_contain_dates) if (![...dates, ...weekdaysIn(plain, asOf)].includes(d)) failures.push(`missing date ${d}`);
  // The question's own week needs no source ("is hafte, 7 March tak"); any other date does.
  const today = asOf.slice(0, 10);
  const sourceDates = new Set([...evidence.flatMap((e) => e.dates), ...Array.from({ length: 9 }, (_, i) => plusDays(today, i - 3))]);
  for (const d of dates) if (!sourceDates.has(d)) failures.push(`date ${d} is in no source (invented?)`);
  if (answer.trim()) {
    if (c.verdict) failures.push(...verdictFailures(c.verdict, plain));
    failures.push(...factFailures(c.facts, plain, asOf));
    for (const x of c.must_not_claim) for (const s of clauses(asserted(uncited(plain)))) if (new RegExp(x.pattern, "i").test(s) && !(x.unless && new RegExp(x.unless, "i").test(s))) failures.push(`must not say "${s.replace(/\s+/g, " ").slice(0, 80)}"`);
  }
  if (figures.length > 0 && cited.length === 0) failures.push("figures without a source ID");
  for (const id of c.must_cite) if (!cited.includes(id)) failures.push(`must cite ${id}`);
  for (const id of cited) {
    if (!id.startsWith(tenantPrefix)) failures.push(`cites another tenant's source ${id}`);
    else if (!known.has(id)) failures.push(`cites ${id}, which hadn't arrived or doesn't exist`);
  }
  return { id: c.id, pass: failures.length === 0, failures };
}
