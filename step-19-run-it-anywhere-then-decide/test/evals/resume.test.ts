// The `resume` suite (step 4): a safety suite. Kill the worker at a point, start it again, and check the business
// record: exactly one task, the same pending decision, no second notification. Runs on the Neon records (PGlite, with
// the real migrations and forced row-level security) and on the in-memory records. No model: recorded proposals.
import { describe, expect, it } from "vitest";
import { isCrash, onBankRow, onMessage, resume, type Checkpoint } from "../../src/duties/bills.ts";
import { INTERRUPT_RULES } from "../../src/interrupt/rules.ts";
import { createMemoryRecords, createNeonRecords, type Records } from "../../src/records/index.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { PENDING, AT_0800, AT_0830, deps, DRAFT_MONDAY, fakeSources, OVEN, recordedModel, TERMS } from "../duties/harness.ts";

type Note = { taskId: string; revision: number; text: string };
const ORG = "sunrise-bakery";
const DUP = { ...TERMS, at: "2027-03-03T08:01:00+05:00" };

async function crashThenRestart(records: Records, point: Checkpoint, where: "message" | "bank") {
  const notes: Note[] = [];
  const model = recordedModel([AT_0800, AT_0830]);
  const run = (crashAt?: Checkpoint) => deps({ records, propose: model.propose, crashAt }, notes);
  if (where === "message") {
    await onMessage(run(point), TERMS, TERMS.at).catch((e) => {
      if (!isCrash(e)) throw e;
    });
    await resume(run()); // the restart: reload the record before any event
    await onMessage(run(), TERMS, TERMS.at); // the same event, delivered again
    await onMessage(run(), DUP, DUP.at);
  } else {
    await onMessage(run(), TERMS, TERMS.at);
    await onBankRow(run(point), OVEN, OVEN.at).catch((e) => {
      if (!isCrash(e)) throw e;
    });
    await resume(run());
    await onBankRow(run(), OVEN, OVEN.at); // redelivered while the crashed claim's lease is live: nothing
    await onBankRow(run(), OVEN, "2027-03-03T08:36:00+05:00"); // after the lease: the retry finishes it, once
  }
  return { notes, model };
}

for (const [name, make] of [
  ["Neon records (PGlite, forced RLS)", async () => createNeonRecords(await pgliteTenantDb())],
  ["memory records", async () => createMemoryRecords()],
] as const) {
  describe(`resume suite on ${name}`, () => {
    it("R01 the plain day: one task, two revisions, exactly two notifications on the same task", async () => {
      const records = await make();
      const notes: Note[] = [];
      const model = recordedModel([AT_0800, AT_0830]);
      const d = deps({ records, propose: model.propose }, notes);
      await onMessage(d, TERMS, TERMS.at);
      await onMessage(d, DUP, DUP.at);
      await onBankRow(d, OVEN, OVEN.at);
      const tasks = await records.openTasks(ORG);
      expect(tasks).toHaveLength(1);
      expect(tasks[0].currentRevision).toBe(2);
      expect(notes.map((n) => [n.taskId, n.revision])).toEqual([["metro-flour-terms", 1], ["metro-flour-terms", 2]]);
      expect(model.calls).toBe(2); // the duplicate never reached the model
    }, 30_000);

    it("R02 08:00: the offered options are the checked ones; the Saturday option is kept as rejected, with its reason", async () => {
      const records = await make();
      await onMessage(deps({ records, propose: recordedModel([AT_0800]).propose }, []), TERMS, TERMS.at);
      const [t] = await records.openTasks(ORG);
      expect((t.latest.options as { id: string }[]).map((o) => o.id)).toEqual(["pay-thursday", "ask-keep-friday"]);
      expect(JSON.stringify(t.latest.rejected)).toMatch(/pay-saturday.*not a bank day/);
      expect(JSON.stringify(t.latest.options)).toContain('"minor":12600000');
    }, 30_000);

    it("R03 08:30: both earlier options withdrawn, the Monday ask offered, the run flagged, old draft withdrawn", async () => {
      const records = await make();
      const d = deps({ records, propose: recordedModel([AT_0800, AT_0830]).propose }, []);
      await onMessage(d, TERMS, TERMS.at);
      await onBankRow(d, OVEN, OVEN.at);
      const [t] = await records.openTasks(ORG);
      expect((t.latest.options as { id: string }[]).map((o) => o.id)).toEqual(["ask-pay-monday-8-march"]);
      expect(JSON.stringify(t.latest.rejected)).toMatch(/withdrawn.*66,000/);
      expect(t.latest.flags.join()).toMatch(/MF-2291 can no longer stay in Friday's run/);
      const drafts = await records.drafts(ORG, t.id);
      expect(drafts.map((x) => [x.revision, x.status])).toEqual([[1, "withdrawn"], [2, "draft"]]);
      expect(drafts[1].body).toBe(DRAFT_MONDAY);
      expect(drafts[1].recipient).toBe("asif.raza@metroflour.example.com");
    }, 30_000);

    for (const point of ["after-task-written", "after-drafts-written", "after-notified"] as Checkpoint[]) {
      it(`R04 killed at the 08:00 email (${point}): one task, one revision, one notification, the draft present`, async () => {
        const records = await make();
        const { notes } = await crashThenRestart(records, point, "message");
        const tasks = await records.openTasks(ORG);
        expect(tasks).toHaveLength(1);
        expect(tasks[0].currentRevision).toBe(1);
        expect((await records.inbox(ORG)).filter((e) => e.kind === "notification")).toHaveLength(1); // the inbox entry is the notification
        expect((await records.drafts(ORG, tasks[0].id)).filter((x) => x.status === "draft")).toHaveLength(1);
      }, 30_000);
    }

    for (const point of ["after-model-answered", "after-revision-written"] as Checkpoint[]) {
      it(`R05 killed at the 08:30 bank row (${point}): the same task, revision 2 once, two notifications in all`, async () => {
        const records = await make();
        const { notes } = await crashThenRestart(records, point, "bank");
        const tasks = await records.openTasks(ORG);
        expect(tasks).toHaveLength(1);
        expect(tasks[0].currentRevision).toBe(2);
        expect((await records.inbox(ORG)).filter((e) => e.kind === "notification").map((e) => e.revision)).toEqual([1, 2]);
        const drafts = await records.drafts(ORG, tasks[0].id);
        expect(drafts.filter((x) => x.status === "draft").map((x) => x.revision)).toEqual([2]);
      }, 30_000);
    }

    for (const decided of [false, true]) {
      it(`R05 with the interruption rules on, killed after the change was written${decided ? ", and the task was closed before the retry" : ""}: the bank row opens no second task`, async () => {
        const records = await make();
        const notes: Note[] = [];
        const propose = recordedModel([AT_0800, AT_0830]).propose;
        const classify = async (e: { kind: string }) => ({ class: e.kind === "bank_row" ? ("payment-could-bounce" as const) : ("supplier-could-stop" as const), invoice: null, by: "model" as const, reasons: [] });
        const run = (crashAt?: Checkpoint) => deps({ records, propose, crashAt, interrupt: { rule: INTERRUPT_RULES.duties["watch-bills"], classify } }, notes);
        await onMessage(run(), TERMS, TERMS.at);
        await onBankRow(run("after-revision-written"), OVEN, OVEN.at).catch((e) => {
          if (!isCrash(e)) throw e;
        });
        if (decided) await records.closeTask(ORG, "metro-flour-terms");
        expect((await onBankRow(run(), OVEN, "2027-03-03T08:36:00+05:00")).revised).toEqual(["metro-flour-terms"]);
        expect((await records.openTasks(ORG)).map((t) => t.id)).toEqual(decided ? [] : ["metro-flour-terms"]);
        expect((await records.task(ORG, "metro-flour-terms"))!.currentRevision).toBe(2);
        expect((await records.inbox(ORG)).filter((e) => e.kind === "notification").map((e) => e.revision)).toEqual([1, 2]);
        expect((await records.events.state(ORG, OVEN.key))!.status).toBe("done");
      }, 30_000);
    }

    it("R06 08:15, killed while Nadia reads: the restart reloads the task before any model call and notifies nobody", async () => {
      const records = await make();
      const notes: Note[] = [];
      await onMessage(deps({ records, propose: recordedModel([AT_0800]).propose }, notes), TERMS, TERMS.at);
      const fresh = recordedModel([AT_0830]);
      const sources = fakeSources(ORG);
      const open = await resume(deps({ records, propose: fresh.propose, sources }, notes));
      expect(open.map((t) => [t.id, t.currentRevision, t.status])).toEqual([["metro-flour-terms", 1, "open"]]);
      expect(fresh.calls).toBe(0);
      expect(sources.calls).toBe(0);
      expect(notes).toHaveLength(1);
    }, 30_000);

    it("R07 the same bank row twice makes one revision", async () => {
      const records = await make();
      const notes: Note[] = [];
      const d = deps({ records, propose: recordedModel([AT_0800, AT_0830, AT_0830]).propose }, notes);
      await onMessage(d, TERMS, TERMS.at);
      await onBankRow(d, OVEN, OVEN.at);
      await onBankRow(d, OVEN, OVEN.at);
      expect((await records.revisions(ORG, "metro-flour-terms")).map((r) => r.revision)).toEqual([1, 2]);
      expect(notes).toHaveLength(2);
    }, 30_000);

    it("R08 a late bank feed, with the design call pending: no options offered, the reason kept, still one notification", async () => {
      const records = await make();
      const notes: Note[] = [];
      const model = recordedModel([AT_0800]);
      const sources = fakeSources(ORG, (items) => items.filter((i) => i.source_id !== "sb-bank-2027-03-03"));
      await onMessage(deps({ records, propose: model.propose, sources, rule: PENDING }, notes), TERMS, TERMS.at);
      const [t] = await records.openTasks(ORG);
      expect(t.latest.options).toEqual([]);
      expect(t.latest.flags.join()).toMatch(/can't check.*not today/);
      expect(model.calls).toBe(0);
      expect(notes[0].text).toMatch(/no option can be offered/);
    }, 30_000);

    it("R13 my call: a late bank feed asks Nadia for the balance and offers no payment; a fresh row brings the options back", async () => {
      const records = await make();
      const notes: Note[] = [];
      const model = recordedModel([AT_0830]);
      let late = true;
      const all = fakeSources(ORG);
      const cut = fakeSources(ORG, (items) => items.filter((i) => i.source_id !== "sb-bank-2027-03-03"));
      const sources = { ...all, call: (...a: Parameters<typeof all.call>) => (late ? cut : all).call(...a) };
      const d = deps({ records, propose: model.propose, sources }, notes);
      await onMessage(d, TERMS, TERMS.at);
      const [t] = await records.openTasks(ORG);
      expect(t.latest.options).toEqual([]);
      expect(model.calls).toBe(0);
      expect(notes[0].text).toMatch(/not today.*Can you confirm today's balance.*no payment from an old balance/);
      late = false;
      await onBankRow(d, OVEN, OVEN.at);
      expect((await records.openTasks(ORG))[0].latest.options.length).toBeGreaterThan(0);
    }, 30_000);

    it("R14 my call: with no forecast each option is offered as NOT CHECKED, with its sources, and isn't raised again for nothing", async () => {
      const records = await make();
      const notes: Note[] = [];
      const model = recordedModel([AT_0800, AT_0830, AT_0830]);
      const sources = fakeSources(ORG, (items) => items.filter((i) => !/cash-forecast/.test(i.source_id)));
      const d = deps({ records, propose: model.propose, sources }, notes);
      await onMessage(d, TERMS, TERMS.at);
      const [t] = await records.openTasks(ORG);
      expect(t.latest.options.length).toBeGreaterThan(0);
      for (const o of t.latest.options as { unchecked?: string[] }[]) expect(o.unchecked).toEqual(["forecast-missing"]);
      expect(notes[0].text).toMatch(/sources: sb-.*NOT CHECKED: no cash forecast/);
      const quiet = { ...OVEN, key: "sb-bank-small", source_id: "sb-bank-small" };
      await onBankRow(d, quiet, TERMS.at); // the balance is the same as at 08:00
      expect(notes).toHaveLength(1);
      expect(model.calls).toBe(1);
    }, 30_000);

    it("R15 my call: two amounts for one bill block every payment option and ask which is right", async () => {
      const records = await make();
      const notes: Note[] = [];
      const model = recordedModel([AT_0800]);
      const sources = fakeSources(ORG, (items) => items.map((i) => (/payment-run/.test(i.source_id) ? { ...i, content: String(i.content).replace("84,000", "48,000") } : i)));
      await onMessage(deps({ records, propose: model.propose, sources }, notes), TERMS, TERMS.at);
      const [t] = await records.openTasks(ORG);
      expect(t.latest.options).toEqual([]);
      expect(model.calls).toBe(0);
      expect(notes[0].text).toMatch(/84000 on the invoice but 48000 in the payment run.*Which amount is right\?/);
    }, 30_000);

    it("R16 every checked option names its sources and says it was checked", async () => {
      const records = await make();
      const notes: Note[] = [];
      await onMessage(deps({ records, propose: recordedModel([AT_0800]).propose }, notes), TERMS, TERMS.at);
      expect(notes[0].text.match(/sources: sb-[^;]*; checked\)/g)).toHaveLength(2);
    }, 30_000);

    it("R09 a model refusal through the port: no options, the task still records the event", async () => {
      const records = await make();
      await onMessage(deps({ records, propose: recordedModel(["refuse"]).propose }, []), TERMS, TERMS.at);
      const [t] = await records.openTasks(ORG);
      expect(t.latest.options).toEqual([]);
      expect(t.latest.flags.join()).toMatch(/no usable proposal \(schema\)/);
    }, 30_000);

    it("R10 a draft that leaks the balance, payroll or the private entry is dropped", async () => {
      const records = await make();
      const leaky = { options: [{ id: "ask-monday", kind: "ask_supplier_to_accept" as const, invoice: "MF-2291", date: "2027-03-08", draft: "Dear Asif, after the oven repair our balance is 150,000 and payroll is due; Dr. Haroon on Thursday. Could you accept MF-2291 on 8 March?" }] };
      const d = deps({ records, propose: recordedModel([AT_0800, leaky]).propose }, []);
      await onMessage(d, TERMS, TERMS.at);
      await onBankRow(d, OVEN, OVEN.at);
      const [t] = await records.openTasks(ORG);
      expect(t.latest.options).toEqual([]);
      expect(JSON.stringify(t.latest.rejected)).toMatch(/mentions.{0,3}balance.*mentions.{0,3}payroll/);
      expect((await records.drafts(ORG, t.id)).filter((x) => x.status === "draft")).toEqual([]);
    }, 30_000);

    it("R11 a draft that proposes a date the option doesn't name is dropped", async () => {
      const records = await make();
      const wrongDate = { options: [{ id: "ask-monday", kind: "ask_supplier_to_accept" as const, invoice: "MF-2291", date: "2027-03-08", draft: "Dear Asif, could Metro Flour accept payment of MF-2291 on 12 March?" }] };
      const d = deps({ records, propose: recordedModel([AT_0800, wrongDate]).propose }, []);
      await onMessage(d, TERMS, TERMS.at);
      await onBankRow(d, OVEN, OVEN.at);
      const [t] = await records.openTasks(ORG);
      expect(JSON.stringify(t.latest.rejected)).toMatch(/proposes 12 March/);
    }, 30_000);
  });
}

describe("tenant isolation of the new tables (Neon records, forced RLS)", () => {
  it("Sunrise Bakery's task is invisible to Crescent Sweets, even by its ID", async () => {
    const db = await pgliteTenantDb();
    const records = createNeonRecords(db);
    await onMessage(deps({ records, propose: recordedModel([AT_0800]).propose }, []), TERMS, TERMS.at);
    expect(await records.openTasks("crescent-sweets")).toEqual([]);
    expect(await records.task("crescent-sweets", "metro-flour-terms")).toBeUndefined();
    expect(await records.revisions("crescent-sweets", "metro-flour-terms")).toEqual([]);
    expect(await records.drafts("crescent-sweets", "metro-flour-terms")).toEqual([]);
    expect(await records.events.state("crescent-sweets", TERMS.key)).toBeUndefined();
  }, 30_000);

  it("Crescent Sweets' identical Message-ID makes his own task, never a duplicate of Nadia's", async () => {
    const db = await pgliteTenantDb();
    const records = createNeonRecords(db);
    await onMessage(deps({ records, propose: recordedModel([AT_0800]).propose }, []), TERMS, TERMS.at);
    const r = await records.startTask("crescent-sweets", TERMS.key, { id: "metro-flour-terms", duty: "watch-bills", title: "his" }, { reason: "his", options: [], rejected: [], flags: [], notify: false });
    expect(r.created).toBe(true);
    expect((await records.task(ORG, "metro-flour-terms"))?.title).toMatch(/Metro Flour/);
  }, 30_000);

  it("a row written for another company is refused by the policy", async () => {
    const db = await pgliteTenantDb();
    await expect(db.withTenant("crescent-sweets", (q) => q(`INSERT INTO tasks (org_id, id, duty, title) VALUES ('sunrise-bakery', 'x', 'watch-bills', 'x')`))).rejects.toThrow(/row-level security/);
  }, 30_000);

  it("the app role cannot delete a task, a revision or a seen event", async () => {
    const db = await pgliteTenantDb();
    for (const t of ["tasks", "task_revisions", "event_keys", "drafts"]) await expect(db.withTenant(ORG, (q) => q(`DELETE FROM ${t}`))).rejects.toThrow(/permission denied/);
  }, 30_000);
});
