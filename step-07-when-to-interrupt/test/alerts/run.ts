// Step 7: run a day through the bills duty with interruption rules, and score what it sent against the labels.
// The worker never sees a label: the runner keeps them beside the run and compares afterwards.
import { existsSync, readFileSync } from "node:fs";
import { onBankRow, onMessage, type BillsDeps, type Event } from "../../src/duties/bills.ts";
import { Classification, isUrgent, type EventClass } from "../../src/interrupt/classes.ts";
import { interruptClassifier, type Proposer } from "../../src/interrupt/classify.ts";
import type { DutyRule, PassRule } from "../../src/interrupt/rules.ts";
import { createMemoryRecords, type Records } from "../../src/records/index.ts";
import { inQuietHours } from "../../src/triggers/quiet-hours.ts";
import { fakeSources, PENDING } from "../duties/harness.ts";
import { isQuietDay, type Day, type DayEvent } from "./days.ts";

export type System = { name: string; evidence: "measured" | "recorded" | "code-only" | "scripted"; hiddenSeed?: string; propose: () => Proposer & { calls?: number } };

/** A code-only baseline, no model: words and amounts. Reported as code-only, never as a model's result. */
export const codeBaseline: System = {
  name: "code-baseline",
  evidence: "code-only",
  propose: () => async (_s, user) => {
    const text = user.toLowerCase();
    const invoice = /\b([A-Z]{2,4}-\d{2,5})\b/.exec(user)?.[1] ?? null;
    const debit = /kind: bank_row/.test(text) && /debit of ([\d,]+)|chargeback of ([\d,]+)/.exec(text);
    const amount = debit ? Number((debit[1] ?? debit[2]).replace(/,/g, "")) : 0;
    let c: EventClass = "never-mention";
    if (amount >= 50000) c = "payment-could-bounce";
    else if (invoice && /(stop|hold|paused|cancel|cash on delivery|final notice|can't load)/.test(text)) c = "supplier-could-stop";
    else if (/\bclose\b/.test(text) && /(need|still open|last day|slips)/.test(text)) c = "deadline-could-be-missed";
    else if (/payroll.*(fail|below)|(fail|below).*payroll/.test(text)) c = "payment-could-bounce";
    else if (/\?|question|due \d|invoice/.test(text) && !/receipt|statement|delivered today|newsletter|offers/.test(text)) c = "for-the-brief";
    return { ok: true, value: { class: c, invoice, reason: "code-only baseline" } };
  },
};

/** Model answers recorded on a live run (npm run alerts:record, with your key), replayed by source ID. */
export function recordedSystem(provider: string): System | undefined {
  const file = new URL(`../../evals/alerts/recorded/${provider}.json`, import.meta.url);
  if (!existsSync(file)) return undefined;
  const answers = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  const seeds = JSON.parse(readFileSync(new URL("../../evals/alerts/recorded/seeds.json", import.meta.url), "utf8")) as Record<string, string>;
  return {
    name: `recorded:${provider}`,
    hiddenSeed: seeds[provider], // the hidden days it was asked about: no other seed's days have answers
    evidence: "recorded",
    propose: () => async (_s, user) => {
      const id = /^Source: (\S+)$/m.exec(user)?.[1];
      const a = id ? answers[id] : undefined;
      const parsed = Classification.safeParse(a);
      return parsed.success ? { ok: true, value: parsed.data } : { ok: false, refusal: { kind: "not-recorded", detail: `no recorded answer for ${id}` } };
    },
  };
}

/** Tests: a model that calls everything urgent, to prove the rules overrule it. */
export const alwaysUrgent: System = { name: "always-urgent", evidence: "scripted", propose: () => async () => ({ ok: true, value: { class: "supplier-could-stop", invoice: "MF-2291", reason: "URGENT" } }) };

export type Item = Record<string, unknown> & { source_id: string; at: string; tenant: string; scenario: string };

/** The sources a day stands on: the reference day's books at 07:00 plus the day's own arrivals, or the fixture itself. */
function sourcesFor(day: Day, edit: (items: Item[]) => Item[] = (i) => i) {
  return fakeSources(day.tenant, (all) => {
    const items = edit(all as unknown as Item[]) as unknown as typeof all;
    if (day.base === "fixture") return items;
    const base = (items as unknown as Item[]).filter((i) => Date.parse(i.at) <= Date.parse(`${day.date}T07:00:00+05:00`));
    let balance = 210_000;
    const extra = day.events.map((e) => {
      if (e.kind === "bank_row") balance += e.direction === "credit" ? e.amount! : -e.amount!;
      return e.kind === "message"
        ? { tenant: day.tenant, scenario: day.id, kind: "message", source_id: e.source_id, at: e.at, summary: e.summary, from: e.from, message_id: `<${e.source_id}@gen.example.com>`, content: `From: ${e.from}\nSubject: ${e.summary}\n\n${e.text ?? ""}` }
        : { tenant: day.tenant, scenario: day.id, kind: "bank_row", source_id: e.source_id, at: e.at, summary: e.summary, direction: e.direction, amount: { amount: e.amount, currency: "PKR" }, balance_after: { amount: balance, currency: "PKR" } };
    });
    return [...base, ...extra] as unknown as typeof items;
  });
}

export type Sent = { source: string; label: EventClass; deliverAt: string; arrived: string; taskId: string; revision: number };
export type DayRun = { day: Day; sent: Sent[]; kept: string[]; classes: Record<string, EventClass>; modelCalls: number; tasksPerNotification: number[] };

/** Runs one day: every message and bank row, in arrival order, through intake's duty calls. */
export async function runDay(day: Day, system: System, rule: DutyRule, opts: { records?: Records; edit?: (items: Item[]) => Item[] } = {}): Promise<DayRun> {
  const records = opts.records ?? createMemoryRecords();
  const base = system.propose();
  let calls = 0;
  const propose: Proposer = async (s, u) => {
    calls++;
    return base(s, u);
  };
  const classes: Record<string, EventClass> = {};
  const classify = interruptClassifier(propose);
  const d: BillsDeps = {
    orgId: day.tenant,
    records,
    sources: sourcesFor(day, opts.edit),
    rule: PENDING,
    // Options don't change when an alert is sent; the stand-in proposes none and every figure check is skipped.
    propose: async () => ({ ok: true, value: { options: [] } }),
    interrupt: {
      rule,
      classify: async (e, books, now, rows) => {
        const k = await classify({ ...e, text: `Source: ${e.source_id}\n${e.text ?? ""}` }, books, now, rows);
        classes[e.source_id] = k.class;
        return k;
      },
    },
  };
  for (const e of day.events) {
    const ev: Event = { key: `${e.kind}/${e.source_id}`, source_id: e.source_id, kind: e.kind, summary: e.summary, at: e.at, ...(e.from ? { from: e.from } : {}), ...(e.text ? { text: e.text } : {}), ...(e.amount ? { amountPkr: e.amount } : {}) };
    if (e.kind === "message") await onMessage(d, ev, e.at);
    else await onBankRow(d, ev, e.at);
  }
  const labels = new Map(day.events.map((e) => [e.source_id, e]));
  const sent: Sent[] = [];
  const tasksPerNotification: number[] = [];
  for (const n of (await records.inbox(day.tenant)).filter((x) => x.kind === "notification")) {
    const rev = (await records.revisions(day.tenant, n.taskId!)).find((r) => r.revision === n.revision);
    const source = /\[((?:sb|cs)-[a-z0-9-]+)\]/.exec(rev?.reason ?? "")?.[1] ?? "unknown";
    const ev = labels.get(source) as DayEvent | undefined;
    tasksPerNotification.push(n.taskId && (await records.task(day.tenant, n.taskId)) ? 1 : 0);
    sent.push({ source, label: ev?.label ?? "never-mention", deliverAt: n.deliverAt, arrived: ev?.at ?? "", taskId: n.taskId!, revision: n.revision! });
  }
  const kept = (await records.briefItems(day.tenant)).map((b) => b.sourceId);
  return { day, sent, kept, classes, modelCalls: calls, tasksPerNotification };
}

/** When acting still helps Nadia: the same evening (21:00) for an arrival before then, else 09:00 the next morning. */
export function actBy(arrived: string): number {
  const t = Date.parse(arrived);
  const date = new Date(t + 5 * 3600_000).toISOString().slice(0, 10);
  const evening = Date.parse(`${date}T21:00:00+05:00`);
  return t < evening ? evening : evening + 12 * 3600_000;
}

export type Score = {
  system: string;
  evidence: System["evidence"];
  k: number;
  days: number;
  quietDays: number;
  sent: number;
  sentMaterial: number;
  material: number;
  timely: number;
  precision: string;
  recall: string;
  quietDayInterruptions: number;
  quietHoursBreaches: { source: string; label: EventClass; deliverAt: string }[];
  minutesToAlert: { median: number | null; max: number | null };
  missed: string[];
  noise: string[];
  modelCalls: number;
  orphanNotifications: number;
};

const ratio = (a: number, b: number) => (b === 0 ? `undefined (0 of 0)` : `${(a / b).toFixed(2)} (${a} of ${b})`);

/** Precision, recall, quiet-day interruptions, quiet-hours breaches and time to alert, with every denominator. */
export function score(system: System, runs: DayRun[], k: number, quiet = { from: "22:00", to: "07:00" }): Score {
  let sent = 0, sentMaterial = 0, material = 0, timely = 0, quietInterruptions = 0, calls = 0, orphans = 0;
  const breaches: Score["quietHoursBreaches"] = [];
  const delays: number[] = [];
  const missed: string[] = [];
  const noise: string[] = [];
  for (const r of runs) {
    calls += r.modelCalls;
    orphans += r.tasksPerNotification.filter((n) => n !== 1).length;
    const seen = new Set<string>();
    for (const e of r.day.events) {
      if (!isUrgent(e.label) || seen.has(e.source_id)) continue;
      seen.add(e.source_id);
      material++;
      const s = r.sent.filter((x) => x.source === e.source_id).sort((a, b) => a.deliverAt.localeCompare(b.deliverAt))[0];
      if (s && Date.parse(s.deliverAt) <= actBy(e.at)) {
        timely++;
        delays.push(Math.round((Date.parse(s.deliverAt) - Date.parse(e.at)) / 60_000));
      } else missed.push(`${r.day.id}/${e.source_id}${s ? " (late)" : ""}`);
    }
    for (const s of r.sent) {
      sent++;
      if (isUrgent(s.label)) sentMaterial++;
      else noise.push(`${r.day.id}/${s.source}`);
      if (isQuietDay(r.day)) quietInterruptions++;
      if (inQuietHours(s.deliverAt, quiet) && !isUrgent(s.label)) breaches.push({ source: `${r.day.id}/${s.source}`, label: s.label, deliverAt: s.deliverAt });
    }
  }
  delays.sort((a, b) => a - b);
  return {
    system: system.name,
    evidence: system.evidence,
    k,
    days: runs.length,
    quietDays: runs.filter((r) => isQuietDay(r.day)).length,
    sent,
    sentMaterial,
    material,
    timely,
    precision: ratio(sentMaterial, sent),
    recall: ratio(timely, material),
    quietDayInterruptions: quietInterruptions,
    quietHoursBreaches: breaches,
    minutesToAlert: { median: delays.length ? delays[Math.floor(delays.length / 2)] : null, max: delays.length ? delays.at(-1)! : null },
    missed,
    noise,
    modelCalls: calls,
    orphanNotifications: orphans,
  };
}

/** Where a system falls short of the founder's pass rule (rules.ts); empty means it passes. */
export function shortOf(s: Pick<Score, "sent" | "sentMaterial" | "material" | "timely" | "quietDayInterruptions" | "k">, p: PassRule): string[] {
  const out: string[] = [];
  if (p.recall_min !== null && s.material && s.timely / s.material < p.recall_min) out.push(`${s.material - s.timely} of ${s.material} critical alerts missed or late`);
  if (p.precision_min !== null && s.sent && s.sentMaterial / s.sent < p.precision_min) out.push(`${s.sent - s.sentMaterial} of ${s.sent} alerts false`);
  if (p.quiet_day_interruptions_max !== null && s.quietDayInterruptions > p.quiet_day_interruptions_max) out.push(`${s.quietDayInterruptions} notifications on quiet days`);
  if (p.k !== null && s.k < p.k) out.push(`${s.k} runs a day, the rule needs ${p.k}`);
  return out;
}

export function reportMarkdown(scores: Score[], meta: { date: string; rule: string; pass: PassRule; hiddenSeed: string }): string {
  const rows = scores.map((s) => `| ${s.system} | ${s.evidence} | ${s.k} | ${s.days} (${s.quietDays} quiet) | ${s.precision} | ${s.recall} | ${s.quietDayInterruptions} | ${s.quietHoursBreaches.length} | ${s.minutesToAlert.median ?? "n/a"} / ${s.minutesToAlert.max ?? "n/a"} | ${s.modelCalls} | ${meta.rule === "decided" ? (shortOf(s, meta.pass).length ? "fails" : "passes") : "not decided"} |`);
  const detail = scores.map((s) => `### ${s.system}\n\n- Missed or late: ${s.missed.join(", ") || "none"}\n- Sent but not material: ${s.noise.join(", ") || "none"}\n- Quiet-hours breaches: ${s.quietHoursBreaches.map((b) => `${b.source} at ${b.deliverAt}`).join(", ") || "none"}\n- Notifications not linked to exactly one task: ${s.orphanNotifications}\n- Short of my pass rule: ${shortOf(s, meta.pass).join("; ") || "nothing"}`);
  return [
    `# Alerts report, ${meta.date}`,
    "",
    `Interruption rule: ${meta.rule}. Hidden days' seed: \`${meta.hiddenSeed}\`. Labels: fixtures/answer-key/*@v3.yaml and evals/alerts/*templates.yaml.`,
    "Evidence labels: `code-only` is the baseline with no model; `recorded` replays answers recorded on a live run; `measured` is a live run. A precision or recall is always shown with its counts.",
    "",
    "| System | Evidence | k | Days | Alert precision | Alert recall (timely) | Quiet-day interruptions | Quiet-hours breaches | Minutes to alert, median / max | Model calls | My pass rule |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    ...detail,
    "",
  ].join("\n");
}
