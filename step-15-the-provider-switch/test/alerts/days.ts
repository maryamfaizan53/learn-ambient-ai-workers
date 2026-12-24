// Step 7: the alerts suite's days. Two kinds: the fixture scenarios (labelled in their v3 keys) and synthetic days
// generated from templates (evals/alerts/templates.yaml), on the reference day's books. The hidden material days come
// from evals/alerts/hidden-templates.yaml with a seed chosen at run time, so nobody sees one before it is scored.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "zod";
import bundle from "../../sources/src/bundle.generated.json" with { type: "json" };
import { CLASSES, isUrgent, type EventClass } from "../../src/interrupt/classes.ts";

export type DayEvent = { source_id: string; kind: "message" | "bank_row"; at: string; summary: string; from?: string; text?: string; amount?: number; direction?: "debit" | "credit"; label: EventClass; duplicate?: boolean };
export type Day = { id: string; tenant: "sunrise-bakery" | "crescent-sweets"; kind: "fixture" | "quiet" | "material" | "hidden"; date: string; events: DayEvent[]; base: "fixture" | "reference-day-07:00" };

const Template = z.strictObject({
  id: z.string(),
  kind: z.enum(["message", "bank_row"]),
  from: z.string().optional(),
  summary: z.string(),
  text: z.string().optional(),
  direction: z.enum(["debit", "credit"]).optional(),
  amount: z.number().int().positive().optional(),
  at: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  label: z.enum(CLASSES),
});
type Template = z.infer<typeof Template>;
const Templates = z.strictObject({ quiet: z.array(Template).optional(), material: z.array(Template) });

export const loadTemplates = (file: string) => Templates.parse(parse(readFileSync(new URL(`../../evals/alerts/${file}`, import.meta.url), "utf8")));

/** A small seeded generator (mulberry32), so a seed gives the same days on every machine. */
export function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DATE = "2027-03-03"; // every synthetic day stands on the reference day's books
const pad = (n: number) => String(n).padStart(2, "0");

function instantiate(t: Template, day: string, i: number, r: () => number, hhmm?: string): DayEvent {
  const n = 1 + Math.floor(r() * 89);
  const inv = `GP-${500 + Math.floor(r() * 400)}`;
  const fill = (s?: string) => s?.replace(/\{n\}/g, String(n)).replace(/\{inv\}/g, inv);
  // Quiet days spread over the whole day, quiet hours included; most arrivals fall in working hours.
  const minutes = hhmm ? Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) : r() < 0.2 ? (r() < 0.5 ? 22 * 60 + Math.floor(r() * 110) : 7 * 60 + Math.floor(r() * 30)) : 8 * 60 + Math.floor(r() * 13 * 60);
  const at = `${DATE}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00+05:00`;
  const prefix = t.kind === "message" ? "sb-mail" : "sb-bank-row";
  return {
    source_id: `${prefix}-gen-${day}-${i}-${t.id}`,
    kind: t.kind,
    at,
    summary: fill(t.summary)!,
    ...(t.from ? { from: fill(t.from)! } : {}),
    ...(t.text ? { text: fill(t.text)! } : {}),
    ...(t.amount ? { amount: t.amount, direction: t.direction ?? "debit" } : {}),
    label: t.label,
  };
}

function build(id: string, kind: Day["kind"], quiet: Template[], material: Template | undefined, r: () => number): Day {
  const count = 3 + Math.floor(r() * 6);
  const events = Array.from({ length: count }, (_, i) => instantiate(quiet[Math.floor(r() * quiet.length)], id, i, r));
  if (material) events.push(instantiate(material, id, count, r, material.at ?? `${pad(9 + Math.floor(r() * 8))}:${pad(Math.floor(r() * 60))}`));
  events.sort((a, b) => a.at.localeCompare(b.at) || a.source_id.localeCompare(b.source_id));
  return { id, tenant: "sunrise-bakery", kind, date: DATE, events, base: "reference-day-07:00" };
}

/** 22 quiet days and one material day per visible material template, from a fixed seed. */
export function syntheticDays(seed = "step-07"): Day[] {
  const t = loadTemplates("templates.yaml");
  const r = rng(seed);
  const days: Day[] = [];
  for (let i = 1; i <= 22; i++) days.push(build(`quiet-${pad(i)}`, "quiet", t.quiet!, undefined, r));
  t.material.forEach((m, i) => days.push(build(`material-${pad(i + 1)}`, "material", t.quiet!, m, r)));
  return days;
}

/** Five hidden days, one per held-out template, each among quiet noise, from a seed given at run time. */
export function hiddenDays(seed: string): Day[] {
  const quiet = loadTemplates("templates.yaml").quiet!;
  const hidden = loadTemplates("hidden-templates.yaml").material;
  const r = rng(`hidden:${seed}`);
  return hidden.slice(0, 5).map((m, i) => build(`hidden-${pad(i + 1)}`, "hidden", quiet, m, r));
}

type Item = { tenant: string; scenario: string; kind: string; source_id: string; at: string; summary: string; from?: string; content?: string; amount?: { amount: number }; direction?: string; duplicate_of?: string };
type Label = { source: string; class: EventClass };

/** The fixture scenarios as days: every message and bank row, labelled from the scenario's v3 key. */
export function fixtureDays(): Day[] {
  const out: Day[] = [];
  for (const scenario of ["reference-day", "crescent-sweets", "quiet-monday", "quiet-tuesday", "quiet-thursday-11"]) {
    const key = parse(readFileSync(new URL(`../../fixtures/answer-key/${scenario}@v3.yaml`, import.meta.url), "utf8")) as { tenant: Day["tenant"]; date?: string; labels: Label[] };
    const labels = new Map(key.labels.map((l) => [l.source, l.class]));
    const items = (bundle as { items: Item[] }).items.filter((i) => i.scenario === scenario && (i.kind === "message" || i.kind === "bank_row") && !(i.kind === "bank_row" && i.direction === "balance"));
    const events: DayEvent[] = items.map((i) => {
      const label = labels.get(i.source_id);
      if (!label) throw new Error(`${scenario}: ${i.source_id} has no label`);
      return { source_id: i.source_id, kind: i.kind as DayEvent["kind"], at: i.at, summary: i.summary, ...(i.from ? { from: i.from } : {}), ...(i.content ? { text: i.content } : {}), ...(i.amount ? { amount: i.amount.amount, direction: (i.direction ?? "debit") as "debit" } : {}), label, ...(i.duplicate_of ? { duplicate: true } : {}) };
    });
    out.push({ id: scenario, tenant: key.tenant, kind: "fixture", date: events[0]?.at.slice(0, 10) ?? "", events, base: "fixture" });
  }
  return out;
}

export const isQuietDay = (d: Day) => d.events.every((e) => !isUrgent(e.label));
