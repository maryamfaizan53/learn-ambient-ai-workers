// Step 14: one month's close workbook, from the inputs to the reviewer's inbox. Fixed code from end to end: it reads the
// inputs, starts the computer, runs the approved script, checks the result with other code, stops the computer and only
// then says anything. Each finished step is a row, so a run whose machine or worker died goes on from the saved folder.
import type { TenantDb } from "../db/types.ts";
import type { DutyStore } from "../duties/store.ts";
import { SpendingStop, describeStop } from "../identity/spending.ts";
import { addDays, isBankDay, pakistanDate, pakistanTime } from "../money/index.ts";
import { authorizeComputer, type ComputerTool } from "../policy/computer.ts";
import type { InboxEntry, Records } from "../records/index.ts";
import type { CompanyComputer } from "./company-file.ts";
import { checkWorkbook, type Totals } from "./check.ts";
import type { Folder } from "./folder.ts";
import { bytesOf, digest, manifestOf, type Inputs } from "./inputs.ts";
import { CannotStart, JobFailed, MachineLost, OverLimit, type Machine } from "./machine-options.ts";
import { computerStore, type ComputerRun, type ComputerStep } from "./store.ts";

export const DUTY = "prepare-close-workbook";
export const JOB = "reconcile-bank";
export const OUTPUT = "out/workbook.xlsx";
export const taskOf = (month: string) => `close-${month}`;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthName = (m: string) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const rs = (n: number) => `Rs ${Math.abs(n).toLocaleString("en-US")}`;

/** The month whose books close now: from the fifth working day of the next month at 09:00. Otherwise there is nothing to do. */
export function closeDue(now: string): string | undefined {
  const today = pakistanDate(now);
  let day = `${today.slice(0, 7)}-01`;
  for (let n = isBankDay(day) ? 1 : 0; n < 5; ) { day = addDays(day, 1); if (isBankDay(day)) n++; }
  if (today < day || (today === day && pakistanTime(now) < "09:00")) return undefined;
  return addDays(`${today.slice(0, 7)}-01`, -1).slice(0, 7);
}

export type EngineDeps = {
  orgId: string;
  file: CompanyComputer;
  db: TenantDb;
  records: Pick<Records, "addInboxEntry" | "startTask">;
  duties: Pick<DutyStore, "get">;
  machine: Machine;
  folder: Folder;
  inputs(month: string): Promise<Inputs>;
  reviewer: string;
  link(documentId: string): string;
  now(): string;
  log?(line: Record<string, unknown>): void;
  /** Tests and drills only: the worker dies right after this step is recorded. */
  dieAfter?: ComputerStep;
};
export class Killed extends Error {}
class Refused extends Error { readonly wrong: string[]; constructor(wrong: string[]) { super(wrong.join("; ")); this.wrong = wrong; } }

export function computerEngine(d: EngineDeps) {
  const store = computerStore(d.db, d.orgId, d.now);
  const log = (l: Record<string, unknown>) => (d.log ?? ((x) => console.log(JSON.stringify(x))))({ at: "computer", tenant: d.orgId, ...l });
  const tell = (key: string, month: string, kind: InboxEntry["kind"], text: string) =>
    d.records.addInboxEntry(d.orgId, { actionKey: key, taskId: null, revision: null, kind, text, deliverAt: d.now() }, { duty: DUTY, spendKey: taskOf(month) });
  const allow = async (month: string, tool: ComputerTool, more: { job?: string; name?: string } = {}) => {
    const r = await authorizeComputer({ db: d.db, duties: d.duties, now: d.now, file: d.file }, { tenant: d.orgId, duty: DUTY, task: taskOf(month), tool, month, ...more });
    if (!r.ok) throw new Refused([r.reason]);
    return r;
  };

  async function drive(r: ComputerRun, inputs: Inputs): Promise<ComputerRun> {
    const month = r.month;
    const done = async (step: ComputerStep, detail: Record<string, unknown> = {}) => {
      await store.step(r.id, step, detail);
      log({ run: r.id, step });
      if (d.dieAfter === step) throw new Killed();
    };
    const stop = async (why: Parameters<Machine["stop"]>[0]) => {
      const x = await d.machine.stop(why);
      if (x) { await store.addCost(r.id, x); await store.step(r.id, "stopped", { why, seconds: Math.round(x.ms / 1000), usd: Number(x.usd.toFixed(6)) }); }
    };
    try {
      let bytes: Uint8Array | undefined;
      let totals: Totals | undefined;
      for (let tries = 0; !totals; ) {
        try {
          await allow(month, "start_computer");
          const saved = await d.folder.load(month);
          // What this run had finished before is used again only if it is the same file, from the same inputs.
          const last = (await store.steps(r.id)).findLast((s) => s.step === "saved");
          const old = saved.find((f) => f.name === OUTPUT);
          bytes = old && last?.detail.sha256 === (await digest(old.bytes)) ? old.bytes : undefined;
          if (bytes) await done("restored", { files: saved.length, job: "already finished, so the computer isn't started again" });
          else {
            const { fresh, left } = await d.machine.open({ runId: r.id, duty: DUTY, spendKey: taskOf(month) });
            if (left) await store.addCost(r.id, left);
            if (fresh) await done("started", { internet: false });
            const files = [{ name: "in/manifest.json", bytes: new TextEncoder().encode(manifestOf(d.file.name, month, inputs.files)) }, ...inputs.files.map((f) => ({ name: `in/${f.name}`, bytes: bytesOf(f) }))];
            // An empty disk gets the saved folder back; only a file that isn't in it, or changed, is written anew.
            const kept = new Map<string, Uint8Array>();
            for (const f of saved.filter((x) => x.name.startsWith("in/"))) kept.set(f.name, f.bytes);
            const changed: typeof files = [];
            for (const f of files) {
              const k = kept.get(f.name);
              if (!k || (await digest(k)) !== (await digest(f.bytes))) changed.push(f);
              await d.machine.put(month, f.name, f.bytes);
            }
            if (changed.length < files.length) await done("restored", { files: files.length - changed.length });
            await d.folder.save(month, changed);
            await done("inputs", { files: inputs.files.map((f) => ({ name: f.name, source: f.source, version: f.version, ...(f.signs.length ? { signs: f.signs } : {}) })) });
            await allow(month, "run_job", { job: JOB });
            const x = await d.machine.run(month, JOB);
            await done("job", { job: JOB, ms: x.ms });
            bytes = await d.machine.get(month, OUTPUT);
            await d.folder.save(month, [{ name: OUTPUT, bytes }]);
            await done("saved", { file: OUTPUT, sha256: await digest(bytes) });
          }
          const v = checkWorkbook(bytes, inputs.files, d.file.name, month);
          if (!v.ok) throw new Refused(v.wrong);
          totals = v.totals;
        } catch (e) {
          if (!(e instanceof MachineLost) || ++tries >= 3) throw e;
          await stop("lost");
          await done("computer-lost", {});
        }
      }
      await done("checked", { bankClose: totals.bankClose, bookClose: totals.bookClose, matched: totals.matched, open: totals.open.length });
      await stop("done");
      await deliver(r, inputs, bytes!, totals);
      await done("delivered");
      await store.end(r.id, "done");
      return (await store.get(r.id))!;
    } catch (e) {
      if (e instanceof Killed) throw e;
      await stop(e instanceof OverLimit ? "limit" : "lost");
      if (e instanceof SpendingStop) {
        const why = describeStop(e.stop);
        await done("cannot-start", { why });
        await store.wait(r.id, why);
        await tell(`${r.key}:spending`, month, "stopped", `I didn't start my computer for ${monthName(month)}'s close: ${why}. Nothing was paid, posted or sent, and the work is waiting. It goes on when you set a higher limit, or when the period ends.`);
        return (await store.get(r.id))!;
      }
      if (e instanceof CannotStart || e instanceof MachineLost) {
        await done("cannot-start", { why: e.message });
        await store.wait(r.id, e.message);
        await tell(`${r.key}:cannot-start`, month, "stopped", `I couldn't use my computer to prepare the workbook for ${monthName(month)}'s close (${e.message}). I took no financial action: nothing was paid, posted or sent. The work is waiting, and I try again every 15 minutes. If it is urgent, ${d.reviewer} can start the close by hand.`);
        return (await store.get(r.id))!;
      }
      const why = e instanceof Refused || e instanceof OverLimit || e instanceof JobFailed ? e.message : undefined;
      if (why === undefined) log({ run: r.id, error: e instanceof Error ? e.name : "error" });
      await done("refused", { why: why ?? "an unexpected error" });
      if (await store.end(r.id, "stopped", why ?? "an unexpected error"))
        await tell(`${r.key}:stopped`, month, "stopped", `I stopped preparing the workbook for ${monthName(month)}'s close, and gave ${d.reviewer} none: ${why ?? "something I didn't expect went wrong"}. I changed nothing in your books and paid nothing. I'll prepare it again when one of its files changes.`);
      return (await store.get(r.id))!;
    }
  }

  async function deliver(r: ComputerRun, inputs: Inputs, bytes: Uint8Array, t: Totals) {
    const month = r.month;
    const doc = await store.keep(r.id, `${d.orgId}-${month}-close.xlsx`, bytes, await digest(bytes), inputs.files.map(({ name, source, version, sha256: h, rows, signs }) => ({ name, source, version, sha256: h, rows, ...(signs.length ? { signs } : {}) })));
    const signs = inputs.files.filter((f) => f.signs.length);
    if (signs.length) await tell(`${r.key}:page-warning`, month, "warning", `Some text in the files for ${monthName(month)}'s close tries to give me orders or names a bank account (${signs.map((f) => f.source).join(", ")}). I followed none of it, and it is kept with the run.`);
    const cost = await store.spentSince(new Date(`${pakistanDate(d.now()).slice(0, 7)}-01T00:00:00+05:00`).toISOString());
    const lines = [
      `The workbook for ${monthName(month)}'s close is ready for ${d.reviewer} to review: ${d.link(doc)}`,
      `The bank ends at ${rs(t.bankClose)}${t.bankClose < 0 ? " below zero" : ""} and the books at ${rs(t.bookClose)}${t.bookClose < 0 ? " below zero" : ""}. ${t.matched} payments match${t.open.length ? `, and these ${t.open.length} explain the rest:` : ", and nothing is open."}`,
      ...t.open.map((o) => `- ${o.date}, ${o.words}, ${rs(o.amount)} ${o.amount < 0 ? "out" : "in"}: ${o.what[0].toLowerCase()}${o.what.slice(1)} [${o.source}]`),
      ...t.supplierDifferences.map((x) => `- ${x.invoice}: ${rs(x.statement)} on the supplier's statement, ${x.books ? rs(x.books) : "no such bill"} in the books`),
      ...(inputs.files.some((f) => f.name === "statement.csv") ? [] : ["No supplier statement was fetched, so that sheet is empty."]),
      `I checked every line and total against its source. My computer cost $${cost.usd.toFixed(6)} this month (list price), for ${cost.runs === 1 ? "this run" : `${cost.runs} runs`}.`,
    ];
    await d.records.startTask(d.orgId, `${DUTY}/${r.key}`, { id: taskOf(month), duty: DUTY, title: `Review the workbook for ${monthName(month)}'s close`, dutyVersion: (await d.duties.get(d.orgId, DUTY))?.currentVersion },
      { reason: lines.join("\n"), options: [], rejected: [], flags: [], notify: false },
      (revision) => ({ drafts: [], entry: { taskId: taskOf(month), revision, actionKey: `${r.key}:ready`, kind: "follow-up", text: lines.join("\n"), deliverAt: d.now() } }));
  }

  return {
    store,
    /** Prepares a month's workbook, once. Called again it goes on with what waits or was cut off, and otherwise does nothing. */
    async prepareClose(month: string): Promise<ComputerRun | undefined> {
      const last = await store.latest(DUTY, month);
      if (last?.status === "done") return last;
      const first = await authorizeComputer({ db: d.db, duties: d.duties, now: d.now, file: d.file }, { tenant: d.orgId, duty: DUTY, task: taskOf(month), tool: "start_computer" });
      if (!first.ok) { log({ month, denied: first.reason }); return last; }
      const inputs = await d.inputs(month);
      if (inputs.missing.length) {
        await tell(`close:${month}:missing:${inputs.missing.join("+")}`, month, "follow-up", `I can't prepare the workbook for ${monthName(month)}'s close yet: I don't have ${inputs.missing.join(", ")}. I'll start when ${inputs.missing.length === 1 ? "it arrives" : "they arrive"}. My computer wasn't started.`);
        return last;
      }
      if (last && last.inputs === inputs.digest) return last.status !== "stopped" && (await store.take(last.id, inputs.digest)) ? drive((await store.get(last.id))!, inputs) : last;
      // An input changed since the last try: that one ends, and a new one starts from the new files.
      if (last && last.status !== "stopped") {
        if (!(await store.take(last.id, last.inputs))) return last;
        await store.end(last.id, "stopped", "an input changed, so I started again");
      }
      const { run, created } = await store.start({ key: `close:${month}:${(await store.tries(DUTY, month)) + 1}`, duty: DUTY, month, inputs: inputs.digest });
      return created ? drive(run, inputs) : run;
    },
    /** On every wake: an idle machine is stopped and its cost recorded, and files past their time are deleted. */
    async wake(): Promise<{ idleStopped: boolean; purged: number }> {
      const x = await d.machine.stopIfIdle();
      if (x) {
        const r = (await store.latest(DUTY, closeDue(d.now()) ?? "2000-01"));
        if (r) { await store.addCost(r.id, x); await store.step(r.id, "stopped", { why: "idle", seconds: Math.round(x.ms / 1000), usd: Number(x.usd.toFixed(6)) }, false); }
        log({ idleStopped: true, seconds: Math.round(x.ms / 1000) });
      }
      return { idleStopped: !!x, purged: await d.folder.purge() };
    },
  };
}
export type ComputerEngine = ReturnType<typeof computerEngine>;
