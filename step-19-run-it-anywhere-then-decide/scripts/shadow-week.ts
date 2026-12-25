// Step 16: seven simulated days with a challenger in shadow. The incumbent sorts every event and the worker acts on that
// alone; the challenger answers the same prompts beside it and is only scored. A quiet day where the challenger would have
// interrupted her is the thing to look for: the league can't show it.
//   npm run shadow                                                             scripted stand-ins (no key): checks this script
//   npm run shadow -- --incumbent workers-ai:<model> --challenger groq-gateway:<model> --budget 0.05      live, your keys
// Writes evals/reports/shadow-<date>.md. A live run stops at the budget or a daily limit; the report then says how far it got.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { portClassifier, type Proposer } from "../src/interrupt/classify.ts";
import type { Classification } from "../src/interrupt/classes.ts";
import { INTERRUPT_RULES, type DutyRule } from "../src/interrupt/rules.ts";
import { shadowed, type ShadowRow } from "../src/league/shadow.ts";
import { Provider } from "../src/models/catalog.ts";
import { createMemoryOutboundLog } from "../src/models/outbound-log.ts";
import { adapterConfigFromEnv, ANY_PROVIDER, createPort, type ModelRef } from "../src/models/port.ts";
import { fixtureDays, syntheticDays, type Day } from "../test/alerts/days.ts";
import { codeBaseline, runDay, score, type Score, type System } from "../test/alerts/run.ts";
import { patient, pauseFor, restFor } from "./patient.ts";

/** One week: the reference day, the three quiet fixture days, then a material and two quiet synthetic days. */
export function week(): Day[] {
  const f = fixtureDays().filter((d) => d.tenant === "sunrise-bakery");
  const s = syntheticDays();
  return [...f, ...s.filter((d) => d.kind === "material").slice(0, 1), ...s.filter((d) => d.kind === "quiet").slice(0, 2)].slice(0, 7);
}

export type ShadowWeek = { days: string[]; incumbent: Score; challenger: Score; rows: ShadowRow<Classification>[]; disagreed: number; unusable: number };
type Rest = Proposer extends (system: string, user: string, ...rest: infer R) => unknown ? R : never;

/** Runs the week with the challenger in shadow, then scores what each would have sent on the same events. */
export async function shadowWeek(days: Day[], rule: DutyRule, incumbent: Proposer, challenger: Proposer, names = { incumbent: "incumbent", challenger: "challenger" }, evidence: System["evidence"] = "scripted"): Promise<ShadowWeek> {
  const rows: ShadowRow<Classification>[] = [];
  const s = shadowed<Rest, Classification>(incumbent, challenger, { now: () => new Date().toISOString(), keep: (r) => rows.push(r) });
  const real: System = { name: names.incumbent, evidence, propose: () => s.ask };
  const first = [];
  for (const d of days) {
    first.push(await runDay(d, real, rule));
    await s.settled();
  }
  // What the challenger would have done: the same days again, from its kept answers. Nothing of it reached the worker above.
  const kept = new Map(rows.map((r) => [r.key, r.challenger]));
  const would: System = {
    name: names.challenger, evidence,
    propose: () => async (_s, user) => {
      const a = kept.get(user);
      return a && !("refused" in a) ? { ok: true, value: a } : { ok: false, refusal: { kind: "shadow", detail: a?.refused ?? "not asked" } };
    },
  };
  const second = [];
  for (const d of days) second.push(await runDay(d, would, rule));
  const cls = (x: ShadowRow<Classification>["incumbent"]) => ("refused" in x ? "refused" : x.class);
  return {
    days: days.map((d) => d.id), incumbent: score(real, first, 1), challenger: score(would, second, 1), rows,
    disagreed: rows.filter((r) => cls(r.incumbent) !== cls(r.challenger)).length, unusable: rows.filter((r) => "refused" in r.challenger).length,
  };
}

export function shadowReport(w: ShadowWeek, date: string, live: boolean, stopped?: string): string {
  const line = (s: Score) => `| ${s.system} | ${s.recall} | ${s.precision} | ${s.quietDayInterruptions} | ${s.quietHoursBreaches.length} | ${s.missed.join(", ") || "none"} |`;
  return [
    `# Shadow week, ${date}`, "",
    live ? "Evidence: **measured**, live answers on simulated days." : "Evidence: **scripted**. Two stand-ins, no model and no key: this shows the shadow run works, and nothing about any model.",
    ...(stopped ? ["", `Stopped early: ${stopped}.`] : []), "",
    `Days: ${w.days.join(", ")}. ${w.rows.length} events went to both; ${w.disagreed} got different classes; ${w.unusable} of the challenger's answers were unusable. Everything Nadia saw came from the incumbent.`, "",
    "| System | Urgent events told in time | Alerts that mattered | Interruptions on quiet days | Quiet-hours breaches | Missed |",
    "| --- | --- | --- | --- | --- | --- |", line(w.incumbent), line(w.challenger), "",
  ].join("\n");
}

async function main() {
  const arg = (f: string) => {
    const i = process.argv.indexOf(f);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const rule = INTERRUPT_RULES.duties["watch-bills"];
  const date = new Date().toISOString().slice(0, 10);
  const live = !!arg("--challenger");
  let stopped: string | undefined;
  let inc: Proposer = codeBaseline.propose();
  // The stand-in challenger calls one more kind of thing urgent than it should, so the report has something to show.
  let cha: Proposer = async (s, u, a) => {
    const r = await codeBaseline.propose()(s, u, a);
    return r.ok && r.value.class === "for-the-brief" ? { ok: true, value: { ...r.value, class: "payment-could-bounce" } } : r;
  };
  const names = { incumbent: arg("--incumbent") ?? "stand-in", challenger: arg("--challenger") ?? "stand-in, more alerts" };
  if (live) {
    const budget = Number(arg("--budget") ?? 0);
    if (!(budget > 0) || !arg("--incumbent")) throw new Error("a live run needs --incumbent, --challenger and --budget <USD>");
    const log = createMemoryOutboundLog();
    const one = (said: string): Proposer => {
      const ref: ModelRef = { provider: Provider.parse(said.slice(0, said.indexOf(":"))), modelId: said.slice(said.indexOf(":") + 1) };
      const port = createPort({ config: adapterConfigFromEnv(process.env), policy: ANY_PROVIDER, log, routes: { "classify-events": ref }, isQualified: () => true });
      const ask = portClassifier(port, "sunrise-bakery");
      const wait = patient({ pauseMs: pauseFor(ref.provider), restMs: restFor(ref.provider) });
      return async (s, u, a) => {
        const spent = log.rows.reduce((n, r) => n + r.costUsd, 0);
        if (spent >= budget) stopped ??= `$${spent.toFixed(4)} of the budget of $${budget} is spent`;
        if (stopped) return { ok: false, refusal: { kind: "stopped", detail: stopped } };
        try {
          return await wait(() => ask(s, u, a), (r) => (r.ok ? undefined : r.refusal));
        } catch (e) {
          stopped ??= (e as Error).message;
          return { ok: false, refusal: { kind: "stopped", detail: stopped } };
        }
      };
    };
    inc = one(names.incumbent);
    cha = one(names.challenger);
  }
  const w = await shadowWeek(week(), rule, inc, cha, names, live ? "measured" : "scripted");
  mkdirSync(new URL("../evals/reports/", import.meta.url), { recursive: true });
  const file = `evals/reports/shadow-${live ? "" : "stand-in-"}${date}.md`;
  const text = shadowReport(w, date, live, stopped);
  writeFileSync(new URL(`../${file}`, import.meta.url), text);
  console.log(`${text}\nwritten: ${file}`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
}
