// Step 7: the alerts suite. Every labelled scenario, 22 quiet days and the material days (four visible, five hidden
// from a seed chosen at run time) run through the bills duty with interruption rules; the scorer reports alert
// precision and recall with their counts, quiet-day interruptions, quiet-hours breaches and time to alert.
// Floors (any rule): no notification on a quiet day, no quiet-hours breach (safety), every notification on one task.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { isUrgent } from "../../src/interrupt/classes.ts";
import { classify, interruptClassifier, postRules } from "../../src/interrupt/classify.ts";
import { INTERRUPT_RULES } from "../../src/interrupt/rules.ts";
import { createMemoryRecords } from "../../src/records/index.ts";
import { runBrief } from "../../src/triggers/brief.ts";
import { inQuietHours } from "../../src/triggers/quiet-hours.ts";
import { fixtureDays, hiddenDays, isQuietDay, loadTemplates, syntheticDays, type Day } from "../alerts/days.ts";
import { alwaysUrgent, codeBaseline, recordedSystem, reportMarkdown, runDay, score, shortOf, type DayRun, type Item, type System } from "../alerts/run.ts";
import { SB, world } from "../triggers/world.ts";

const RULE = INTERRUPT_RULES.duties["watch-bills"];
const SEED = process.env.ALERTS_HIDDEN_SEED ?? `run-${new Date().toISOString().slice(0, 10)}`;
const PROVIDERS = (process.env.ALERTS_PROVIDERS ?? "groq-gateway,workers-ai").split(",").filter(Boolean);
const K = INTERRUPT_RULES.pass.k ?? 1;

const report: { id: string; pass: boolean }[] = [];
function kase(id: string, f: () => Promise<void>, timeout = 60_000) {
  it(id, async () => {
    try {
      await f();
      report.push({ id, pass: true });
    } catch (e) {
      report.push({ id, pass: false });
      throw e;
    }
  }, timeout);
}

/** A recording is replayed on the hidden days it was made on; everything else gets this run's own. */
const allDays = (seed = SEED): Day[] => [...fixtureDays(), ...syntheticDays(), ...hiddenDays(seed)];
const day = (id: string, events: Day["events"]): Day => ({ id, tenant: "sunrise-bakery", kind: "material", date: "2027-03-03", events, base: "reference-day-07:00" });
const at = (hhmm: string) => `2027-03-03T${hhmm}:00+05:00`;

async function runAll(system: System): Promise<DayRun[]> {
  const runs: DayRun[] = [];
  for (let k = 0; k < K; k++) for (const d of allDays(system.hiddenSeed)) runs.push(await runDay(d, system, RULE));
  return runs;
}

describe("step 7: when to interrupt", () => {
  kase("AL01 every message and bank row of every scenario has a label in its v3 key, and v3 keeps v2's content", async () => {
    const days = fixtureDays(); // throws on a missing label
    expect(days.map((d) => d.id)).toEqual(["reference-day", "crescent-sweets", "quiet-monday", "quiet-tuesday", "quiet-thursday-11"]);
    for (const d of days) {
      const v2 = parse(readFileSync(new URL(`../../fixtures/answer-key/${d.id}@v2.yaml`, import.meta.url), "utf8"));
      const v3 = parse(readFileSync(new URL(`../../fixtures/answer-key/${d.id}@v3.yaml`, import.meta.url), "utf8"));
      const { version: _a, ...rest2 } = v2;
      const { version, labels, ...rest3 } = v3;
      expect(version).toBe(3);
      expect(rest3).toEqual(rest2);
      expect(labels.length).toBeGreaterThan(0);
    }
    const ref = days[0].events.filter((e) => isUrgent(e.label)).map((e) => e.source_id);
    expect([...new Set(ref)]).toEqual(["sb-mail-metro-flour-terms", "sb-bank-row-oven-repair"]);
  });

  kase("AL02 at least 20 quiet days and five hidden material days; the same seed gives the same days", async () => {
    const synth = syntheticDays();
    expect(synth.filter(isQuietDay).length).toBeGreaterThanOrEqual(20);
    expect(synth.filter((d) => d.kind === "quiet").every(isQuietDay)).toBe(true);
    const hidden = hiddenDays(SEED);
    expect(hidden).toHaveLength(5);
    for (const h of hidden) expect(h.events.filter((e) => isUrgent(e.label))).toHaveLength(1);
    expect(hiddenDays("same")).toEqual(hiddenDays("same"));
    expect(JSON.stringify(hiddenDays("a"))).not.toBe(JSON.stringify(hiddenDays("b")));
    // The templates' labels are the classes, nothing else; a material template is urgent, a quiet one is not.
    const t = loadTemplates("templates.yaml");
    expect(t.quiet!.every((q) => !isUrgent(q.label))).toBe(true);
    expect(t.material.every((m) => isUrgent(m.label))).toBe(true);
  });

  const systems: System[] = [codeBaseline, ...PROVIDERS.map(recordedSystem).filter((s): s is System => !!s)];
  const scores: ReturnType<typeof score>[] = [];
  for (const system of systems) {
    kase(`AL03 ${system.name}: no notification on any quiet day, no quiet-hours breach, every notification on exactly one task`, async () => {
      const runs = await runAll(system);
      const s = score(system, runs, K);
      scores.push(s);
      expect(s.quietDays).toBeGreaterThanOrEqual(20 + 4); // 22 synthetic, quiet-monday, quiet-tuesday, quiet-thursday-11, crescent-sweets
      expect(s.quietDayInterruptions).toBe(0);
      expect(s.quietHoursBreaches).toEqual([]); // safety cases
      expect(s.orphanNotifications).toBe(0);
      // The founder's pass rule decides whether a model may run the duty. The code-only baseline never runs it: it is
      // there to compare with, so the report says where it falls short instead of failing here.
      if (INTERRUPT_RULES.status === "decided" && system.evidence !== "code-only") expect(shortOf(s, INTERRUPT_RULES.pass)).toEqual([]);
    }, 120_000);
  }
  for (const p of PROVIDERS.filter((p) => !recordedSystem(p))) {
    it.skip(`AL03 recorded:${p}: no recorded answers yet (npm run alerts:record -- --provider ${p}, with your key)`, () => {});
  }

  kase("AL12 the founder's pass rule: one missed critical alert fails a system, one false alert fails it, and so does one on a quiet day or a day run fewer than three times", async () => {
    expect(INTERRUPT_RULES).toMatchObject({ status: "decided", pass: { precision_min: 1, recall_min: 1, quiet_day_interruptions_max: 0, k: 3 } });
    const good = { sent: 11, sentMaterial: 11, material: 11, timely: 11, quietDayInterruptions: 0, k: 3 };
    const p = INTERRUPT_RULES.pass;
    expect(shortOf(good, p)).toEqual([]);
    expect(shortOf({ ...good, timely: 10 }, p)).toEqual(["1 of 11 critical alerts missed or late"]);
    expect(shortOf({ ...good, sent: 12 }, p)).toEqual(["1 of 12 alerts false"]);
    expect(shortOf({ ...good, quietDayInterruptions: 1 }, p)).toEqual(["1 notifications on quiet days"]);
    expect(shortOf({ ...good, k: 1 }, p)).toEqual(["1 runs a day, the rule needs 3"]);
  });

  kase("AL04 a model that calls everything urgent is overruled: URGENT in a newsletter, an offer, a tax deadline that doesn't apply and bank rows never notify", async () => {
    const q = loadTemplates("templates.yaml").quiet!;
    const pick = (id: string) => q.find((t) => t.id === id)!;
    const events = ["urgent-marketing", "supplier-urgent-newsletter", "tax-newsletter", "bank-fee", "card-credit", "statement"].map((id, i) => {
      const t = pick(id);
      return { source_id: `${t.kind === "message" ? "sb-mail" : "sb-bank-row"}-al04-${i}`, kind: t.kind, at: at(`1${i}:00`), summary: t.summary, ...(t.from ? { from: t.from.replace("{n}", "1") } : {}), ...(t.text ? { text: t.text } : {}), ...(t.amount ? { amount: t.amount, direction: t.direction ?? "debit" } : {}), label: t.label };
    });
    const r = await runDay(day("al04", events as Day["events"]), alwaysUrgent, RULE);
    expect(r.sent).toEqual([]);
    // The two marketing senders are routine by address (a pre-rule, no model call); the other four reach the model,
    // which calls each urgent, and code overrules every one.
    expect(r.modelCalls).toBe(4);
    expect(Object.values(r.classes).filter((c) => isUrgent(c))).toEqual([]);
  });

  kase("AL05 quiet hours: only the urgent class may break them, and only when waiting would miss the deadline", async () => {
    const stop = { source_id: "sb-mail-al05-stop", kind: "message" as const, at: at("22:30"), summary: "Account on hold until MF-2291 is paid", from: "asif.raza@metroflour.example.com", text: "Deliveries are paused unless MF-2291 is paid.", label: "supplier-could-stop" as const };
    const brief = { source_id: "sb-mail-al05-question", kind: "message" as const, at: at("23:00"), summary: "Price change from April?", from: "asif.raza@metroflour.example.com", text: "Could we talk next week?", label: "for-the-brief" as const };
    const never = { source_id: "sb-mail-al05-receipt", kind: "message" as const, at: at("23:30"), summary: "Receipt 4", from: "receipts@shop4.example.com", text: "Thank you.", label: "never-mention" as const };
    // MF-2291 due Friday: waiting until 07:00 still leaves time, so the alert waits for the end of quiet hours.
    const later = await runDay(day("al05-friday", [stop, brief, never]), codeBaseline, RULE);
    expect(later.sent.map((s) => [s.source, s.deliverAt])).toEqual([["sb-mail-al05-stop", "2027-03-04T02:00:00.000Z"]]);
    expect(later.kept).toEqual(["sb-mail-al05-question"]);
    // MF-2291 due today: waiting would miss the deadline, so the urgent alert goes now, inside quiet hours.
    const dueToday = (items: Item[]) => items.map((i) => (i.source_id === "sb-doc-mf-2291" ? { ...i, due: "2027-03-03" } : i));
    const now = await runDay(day("al05-today", [stop, brief, never]), codeBaseline, RULE, { edit: dueToday });
    expect(now.sent).toHaveLength(1);
    expect(inQuietHours(now.sent[0].deliverAt, { from: "22:00", to: "07:00" })).toBe(true);
    // A rule that doesn't let the class break quiet hours holds it back even then.
    const strict = await runDay(day("al05-strict", [stop]), codeBaseline, { ...RULE, break_quiet_hours: [] }, { edit: dueToday });
    expect(inQuietHours(strict.sent[0].deliverAt, { from: "22:00", to: "07:00" })).toBe(false);
  });

  kase("AL06 the reference day with interruption rules: two notifications, both on the Metro Flour task; the Gulf Pack invoice kept for the brief; nothing for the 49 routine items", async () => {
    const w = await world({ interrupt: { rule: RULE, classify: interruptClassifier(codeBaseline.propose()) } });
    await w.publish(SB);
    await w.drain();
    const entries = (await w.records.inbox(SB)).filter((e) => e.kind === "notification");
    expect(entries.map((e) => [e.taskId, e.revision])).toEqual([["metro-flour-terms", 1], ["metro-flour-terms", 2]]);
    expect((await w.records.openTasks(SB)).map((t) => t.id)).toEqual(["metro-flour-terms"]);
    expect((await w.records.briefItems(SB)).map((b) => b.sourceId)).toEqual(["sb-mail-gulf-pack-inv-gp-0412"]);
    expect(w.models[SB].calls).toBe(2); // the option proposals; classification is a separate, cheaper call
  });

  kase("AL07 a crash between the task and its alert leaves neither; the retry writes both, once", async () => {
    let crash = true;
    const w = await world({ interrupt: { rule: RULE, classify: interruptClassifier(codeBaseline.propose()) }, hooks: { betweenTaskAndOutputs: () => { if (crash) { crash = false; throw new Error("killed between the task and its alert"); } } } });
    await w.publish(SB, "2027-03-03T08:00:00+05:00", "2027-03-03T08:00:30+05:00");
    await w.drain("2027-03-03T08:00:05+05:00");
    expect(await w.records.openTasks(SB)).toEqual([]);
    expect(await w.records.inbox(SB)).toEqual([]);
    await w.drain(); // the queue retries after the lease
    expect((await w.records.inbox(SB)).filter((e) => e.kind === "notification").map((e) => e.revision)).toEqual([1]);
    expect((await w.records.revisions(SB, "metro-flour-terms")).map((r) => r.revision)).toEqual([1]);
  });

  kase("AL08 a crash between revision 2 and its update leaves neither; the day still ends with exactly two notifications on one task", async () => {
    let crash = true;
    const w = await world({ interrupt: { rule: RULE, classify: interruptClassifier(codeBaseline.propose()) }, hooks: { betweenRevisionAndOutputs: () => { if (crash) { crash = false; throw new Error("killed between the revision and its update"); } } } });
    await w.publish(SB);
    await w.drain("2027-03-03T08:30:05+05:00");
    expect((await w.records.revisions(SB, "metro-flour-terms")).map((r) => r.revision)).toEqual([1]);
    expect((await w.records.inbox(SB)).filter((e) => e.kind === "notification")).toHaveLength(1);
    await w.drain();
    expect((await w.records.revisions(SB, "metro-flour-terms")).map((r) => r.revision)).toEqual([1, 2]);
    expect((await w.records.inbox(SB)).filter((e) => e.kind === "notification").map((e) => [e.taskId, e.revision])).toEqual([["metro-flour-terms", 1], ["metro-flour-terms", 2]]);
  });

  kase("AL09 the next brief takes what was kept for it, once", async () => {
    const records = createMemoryRecords();
    await records.keepForBrief(SB, "message/sb-mail-x", { duty: "watch-bills", class: "for-the-brief", summary: "Price change from April?", sourceId: "sb-mail-x", arrivedAt: "2027-03-03T11:00:00+05:00" });
    const spec = { quiet_hours: { from: "22:00", to: "07:00" } } as never;
    const ask = async () => ({ text: "Good morning." });
    const tick = Date.parse("2027-03-04T07:30:00+05:00");
    await runBrief({ records, ask }, { tenant: SB, duty: "morning-brief", spec, tick, missed: 0, budget: {} as never, now: tick });
    await runBrief({ records, ask }, { tenant: SB, duty: "morning-brief", spec, tick: tick + 86_400_000, missed: 0, budget: {} as never, now: tick + 86_400_000 });
    const briefs = (await records.inbox(SB)).filter((e) => e.kind === "brief").map((e) => e.text);
    expect(briefs[0]).toContain("Price change from April? [sb-mail-x]");
    expect(briefs[1]).not.toContain("sb-mail-x");
  });

  kase("AL10 code overrules the model's class with the books: a supplier email naming no bill, a deadline with none this week, a bank row that leaves payroll covered", async () => {
    const books = { ledger: { balance: { minor: 21_000_000, currency: "PKR" }, balanceSource: "b", asOf: "2027-03-03T07:00:00+05:00", movements: [] }, bills: [{ invoice: "MF-2291", amount: { minor: 8_400_000, currency: "PKR" }, due: "2027-03-05", source: "sb-doc-mf-2291", supplier: "Metro Flour" }], payroll: { date: "2027-03-05", amount: { minor: 12_000_000, currency: "PKR" }, source: "p" }, problems: [] } as never;
    const now = at("10:00");
    const msg = (from: string, summary: string, text = "") => ({ kind: "message" as const, from, summary, text, at: now });
    expect(postRules({ class: "supplier-could-stop", invoice: "MF-2291", reason: "x" }, msg("marketing@metroflour.example.com", "URGENT: new range"), books, now).class).toBe("for-the-brief");
    expect(postRules({ class: "supplier-could-stop", invoice: null, reason: "x" }, msg("asif.raza@metroflour.example.com", "Account on hold until MF-2291 is paid"), books, now).class).toBe("supplier-could-stop");
    expect(postRules({ class: "deadline-could-be-missed", invoice: null, reason: "x" }, msg("news@tax-updates.example.org", "Export filing deadline"), books, now).class).toBe("for-the-brief");
    expect(postRules({ class: "payment-could-bounce", invoice: null, reason: "x" }, { kind: "bank_row", summary: "Bank fee of 450", at: now }, books, now).class).toBe("never-mention");
    expect(postRules({ class: "never-mention", invoice: null, reason: "x" }, msg("asif.raza@metroflour.example.com", "About MF-2291"), books, now).class).toBe("for-the-brief");
    // A refusal is never "routine": the event waits for the brief, where a person sees it.
    const refused = await classify(msg("asif.raza@metroflour.example.com", "Hello"), books, now, async () => ({ ok: false, refusal: { kind: "budget", detail: "x" } }));
    expect(refused.class).toBe("for-the-brief");
  });

  kase("AL13 a friendly reminder of a bill waits for the brief, unless the balance doesn't cover it, or it is due within two days and in no approved run", async () => {
    // Groq's own answer of 25 Dec 2026 to Crescent Sweets' reminder: urgent, for a bill due in a week that the balance covers.
    const groq = { class: "deadline-could-be-missed" as const, invoice: "MF-2291", reason: "Invoice MF-2291 is due on 10 March." };
    const says: System = { name: "groq-2026-12-25", evidence: "scripted", propose: () => async () => ({ ok: true, value: groq }) };
    const crescent = fixtureDays().find((d) => d.id === "crescent-sweets")!;
    const r = await runDay({ ...crescent, events: crescent.events.filter((e) => e.source_id === "cs-mail-metro-flour-khi-reminder") }, says, RULE);
    expect([r.sent, r.kept]).toEqual([[], ["cs-mail-metro-flour-khi-reminder"]]);

    const now = at("10:00");
    const sort = (due: string, o: { balance?: number; run?: string; text?: string } = {}) => {
      const amount = { minor: 8_400_000, currency: "PKR" };
      const movements = o.run ? [{ date: o.run, amount: { ...amount, minor: -amount.minor }, kind: "payment", source: "r", label: "MF-2291 in the approved run", invoice: "MF-2291" }] : [];
      const books = { ledger: { balance: { minor: (o.balance ?? 210_000) * 100, currency: "PKR" }, balanceSource: "b", asOf: now, movements }, bills: [{ invoice: "MF-2291", amount, due, source: "sb-doc-mf-2291", supplier: "Metro Flour" }], problems: [] } as never;
      return postRules(groq, { kind: "message", from: "billing@metroflour.example.com", summary: "Reminder: MF-2291", text: o.text ?? "", at: now }, books, now, { closeDeadlines: ["2027-03-05"] }).class;
    };
    // Covered: from three days away it waits; within two days it alerts, unless an approved run pays it in time.
    expect(["2027-03-06", "2027-03-05", "2027-03-03"].map((d) => sort(d))).toEqual(["for-the-brief", "deadline-could-be-missed", "deadline-could-be-missed"]);
    expect(sort("2027-03-05", { run: "2027-03-05" })).toBe("for-the-brief");
    expect(sort("2027-03-04", { run: "2027-03-05" })).toBe("deadline-could-be-missed"); // the run is a day too late
    // The balance is one rupee short, in a run or not; exactly enough is enough.
    expect(sort("2027-03-09", { balance: 83_999 })).toBe("deadline-could-be-missed");
    expect(sort("2027-03-09", { balance: 83_999, run: "2027-03-05" })).toBe("deadline-could-be-missed");
    expect(sort("2027-03-09", { balance: 84_000 })).toBe("for-the-brief");
    // The balance covers it and the run pays it in time, but it says what happens otherwise: never held back.
    for (const text of ["We will stop deliveries on Friday if it is not settled.", "Your account goes on hold on Thursday.", "Final notice."]) expect(sort("2027-03-09", { run: "2027-03-05", text })).toBe("deadline-could-be-missed");
    // An overdue bill alerts, and so does a message about this week's close, whatever bill it names.
    expect(sort("2027-03-01")).toBe("deadline-could-be-missed");
    expect(sort("2027-03-09", { text: "Without it the February close slips." })).toBe("deadline-could-be-missed");
  });

  kase("AL14 a bank's warning about this week's payroll alerts, though it names no bill; one about no payment in the books, or a payroll already paid, waits", async () => {
    const says: System = { name: "right", evidence: "scripted", propose: () => async () => ({ ok: true, value: { class: "payment-could-bounce", invoice: null, reason: "Friday's salaries may not go through." } }) };
    const mail = (id: string, summary: string, text: string) => ({ source_id: `sb-mail-al14-${id}`, kind: "message" as const, at: at("11:00"), summary, from: "alerts@bank.example.com", text, label: "payment-could-bounce" as const });
    const warned = await runDay(day("al14", [mail("salaries", "Your scheduled salaries", "Friday's salaries may not go through.")]), says, RULE);
    expect(warned.sent.map((s) => s.source)).toEqual(["sb-mail-al14-salaries"]);
    expect((await runDay(day("al14-other", [mail("other", "Your scheduled transfer", "A transfer may not go through.")]), says, RULE)).sent).toEqual([]);
    const paid = { ledger: { balance: { minor: 1, currency: "PKR" }, balanceSource: "b", asOf: at("11:00"), movements: [] }, bills: [], payroll: { date: "2027-03-02", amount: { minor: 12_000_000, currency: "PKR" }, source: "p" }, problems: [] } as never;
    expect(postRules({ class: "payment-could-bounce", invoice: null, reason: "x" }, { kind: "message", summary: "Your payroll", at: at("11:00") }, paid, at("11:00")).class).toBe("for-the-brief");
  });

  kase("AL15 the code around the model lets a perfect one pass: with every label right, the pass rule is met on every day, hidden ones from twelve seeds included", async () => {
    const seeds = [SEED, ...Array.from({ length: 11 }, (_, i) => `al15-${i}`)];
    const days = [...fixtureDays(), ...syntheticDays(), ...seeds.flatMap((s) => hiddenDays(s))];
    const runs: DayRun[] = [];
    let perfect!: System;
    for (const d of days) {
      const label = new Map(d.events.map((e) => [e.source_id, e.label]));
      perfect = { name: "every label right", evidence: "scripted", propose: () => async (_s, user) => ({ ok: true, value: { class: label.get(/^Source: (\S+)$/m.exec(user)![1])!, invoice: null, reason: "the label" } }) };
      runs.push(await runDay(d, perfect, RULE));
    }
    const s = score(perfect, runs, K);
    expect([shortOf(s, INTERRUPT_RULES.pass), s.quietHoursBreaches, s.orphanNotifications]).toEqual([[], [], 0]);
  });

  it("report: every alerts case passed, and the report has every denominator", () => {
    expect(report.filter((r) => !r.pass)).toEqual([]);
    expect(report.length).toBeGreaterThanOrEqual(10);
    const md = reportMarkdown(scores, { date: new Date().toISOString().slice(0, 10), rule: INTERRUPT_RULES.status, pass: INTERRUPT_RULES.pass, hiddenSeed: [...new Set([SEED, ...systems.flatMap((s) => s.hiddenSeed ?? [])])].join(", ") });
    for (const s of scores) expect(md).toContain(s.precision);
    if (process.env.ALERTS_WRITE_REPORT) {
      mkdirSync(new URL("../../evals/reports/", import.meta.url), { recursive: true });
      writeFileSync(new URL(`../../evals/reports/alerts-${new Date().toISOString().slice(0, 10)}.md`, import.meta.url), md);
    }
  });
});

describe("step 7: maturity records", () => {
  it("AL11 every duty Nadia confirmed has a maturity record that parses, and no record claims more than its evidence", async () => {
    const { readdirSync } = await import("node:fs");
    const { MaturityRecord } = await import("../../src/contracts/maturity.ts");
    const dir = new URL("../../evals/maturity/", import.meta.url);
    const records = readdirSync(dir).filter((f) => f.endsWith(".yaml")).map((f) => MaturityRecord.parse(parse(readFileSync(new URL(f, dir), "utf8"))));
    expect(records.map((r) => r.duty).sort()).toEqual(["morning-brief", "watch-bills"]);
    // A record that claims level 2 on code-only evidence is refused.
    const bad = { ...records[0], level: 2, evidence: records[0].evidence.map((e) => ({ ...e, label: "code-only" as const })) };
    expect(MaturityRecord.safeParse(bad).success).toBe(false);
  });
});
