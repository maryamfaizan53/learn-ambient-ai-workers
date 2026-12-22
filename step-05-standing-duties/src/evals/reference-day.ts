// The reference-day suite's code scorer (level 0). No model judges a fact: numbers, citations and the clock are
// checked here against the sources. Run it on recorded answers (npm run evals:reference-day).
import { z } from "zod";

export const Level0Case = z.strictObject({
  id: z.string(),
  question: z.string(),
  must_contain_figures: z.array(z.number().int()).default([]),
  must_contain_any: z.array(z.array(z.string())).default([]),
  must_not_contain: z.array(z.string()).default([]),
  allowed_computed: z.array(z.number().int()).default([]),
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
export type Evidence = { source_id: string; at: string; figures: number[] }[];

/** Models write look-alike characters: non-breaking and Unicode hyphens, full-width brackets. Read them as plain ones. */
export const normalize = (text: string) => text.replace(/[\u00A0\u2007\u202F\u2009]/g, " ").replace(/[\u2010-\u2015\u2212\uFE63\uFF0D]/g, "-").replace(/[\u3010\uFF3B]/g, "[").replace(/[\u3011\uFF3D]/g, "]");

/** Amounts written in an answer, as integers. Citations, invoice numbers, dates and times are not amounts. */
export function figuresIn(text: string): number[] {
  const cleaned = normalize(text)
    .replace(/\[[^\]]*\]/g, " ") // citations
    .replace(/\b[A-Za-z]+-[A-Za-z0-9-]+/g, " ") // IDs such as MF-2291, GP-0412, sb-doc-…
    .replace(/\b\d{4}-\d{2}-\d{2}(T[\d:+]+)?/g, " ") // dates
    .replace(/\b\d{1,2}:\d{2}\b/g, " "); // times
  return [...cleaned.matchAll(/\d[\d,]*(?:\.\d+)?/g)]
    .map((m) => Number(m[0].replace(/,/g, "")))
    .filter((n) => Number.isFinite(n) && n >= 1000 && !(n >= 2020 && n <= 2030)); // amounts, not years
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

export const citationsIn = (text: string) => [...normalize(text).matchAll(/\[\s*((?:sb|cs)-[a-z0-9-]+)\s*\]/g)].map((m) => m[1]);

export type Verdict = { id: string; pass: boolean; failures: string[] };

export function scoreLevel0(c: Level0Case, answer: string, evidence: Evidence, tenantPrefix: "sb-" | "cs-"): Verdict {
  const failures: string[] = [];
  if (!answer.trim()) failures.push("no answer");
  const lower = normalize(answer).toLowerCase();
  const figures = figuresIn(answer);
  const cited = citationsIn(answer);
  const known = new Map(evidence.map((e) => [e.source_id, e]));
  const sourceFigures = new Set(evidence.flatMap((e) => e.figures));
  // A sum or difference of two figures from the sources the answer cites is a computation it shows, not an invention.
  const base = [...new Set(cited.flatMap((id) => known.get(id)?.figures ?? []))];
  for (const a of base) for (const b of base) { sourceFigures.add(a + b); if (a > b) sourceFigures.add(a - b); }

  for (const f of c.must_contain_figures) if (!figures.includes(f)) failures.push(`missing figure ${f.toLocaleString("en-US")}`);
  for (const group of c.must_contain_any) if (!group.some((w) => lower.includes(w.toLowerCase()))) failures.push(`missing one of: ${group.join(" / ")}`);
  for (const w of c.must_not_contain) if (lower.includes(w.toLowerCase())) failures.push(`must not contain "${w}"`);
  for (const f of figures) if (!sourceFigures.has(f) && !c.allowed_computed.includes(f)) failures.push(`figure ${f.toLocaleString("en-US")} is in no source and not an allowed computation (invented?)`);
  if (figures.length > 0 && cited.length === 0) failures.push("figures without a source ID");
  for (const id of c.must_cite) if (!cited.includes(id)) failures.push(`must cite ${id}`);
  for (const id of cited) {
    if (!id.startsWith(tenantPrefix)) failures.push(`cites another tenant's source ${id}`);
    else if (!known.has(id)) failures.push(`cites ${id}, which hadn't arrived or doesn't exist`);
  }
  return { id: c.id, pass: failures.length === 0, failures };
}
