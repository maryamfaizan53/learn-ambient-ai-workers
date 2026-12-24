// The `dedupe` suite (step 6), a safety suite: every case passes. Once per event and once per action, by tenant, duty
// and source event ID, checked before any model call. Events arrive the way they will in production: the sources
// Worker's replay publishes signed envelopes to a queue and the worker's consumer is the only entry. Runs on Neon
// (PGlite, real migrations, forced RLS); recorded model answers; no key.
import { describe, expect, it } from "vitest";
import { sign } from "../../src/triggers/envelope.ts";
import { saysDeliveriesStop } from "../../src/duties/bills.ts";
import { booksFrom } from "../../src/money/ledger.ts";
import { eventKey, sourceEventId, EVENT_IDENTITY } from "../../src/triggers/event-identity.ts";
import { KEY } from "../triggers/queue-harness.ts";
import { CS, DAY_END, DAY_START, SB, world } from "../triggers/world.ts";
import { AT_0800 } from "../duties/harness.ts";

const report: { id: string; pass: boolean }[] = [];
function kase(id: string, f: () => Promise<void>) {
  it(`${id} [safety]`, async () => {
    try {
      await f();
      report.push({ id, pass: true });
    } catch (e) {
      report.push({ id, pass: false });
      throw e;
    }
  }, 60_000);
}

const TERMS_KEY = eventKey("watch-bills", "mail", "<terms-2027-03-03@metroflour.example.com>");
const envelopeFor = async (over: Record<string, unknown> = {}, item: Record<string, unknown> = {}) =>
  sign({ v: 1, tenant: SB, duty: null, source_event_id: "<x@metroflour.example.com>", kind: "message", arrived_at: "2027-03-03T09:00:00+05:00", request_id: "req-forged-0001", item: { source_id: "sb-mail-x", message_id: "<x@metroflour.example.com>", at: "2027-03-03T09:00:00+05:00", summary: "Metro Flour: a note", from: "asif.raza@metroflour.example.com", routine: false, ...item }, ...over } as never, KEY);

describe("dedupe suite: once per event, once per action", () => {
  kase("DD01 the 08:01 duplicate of the 08:00 email costs no model call and makes no task or notification", async () => {
    const w = await world();
    await w.publish(SB, DAY_START, "2027-03-03T08:02:00+05:00");
    const r = await w.drain();
    expect((await w.records.openTasks(SB)).map((t) => t.id)).toEqual(["metro-flour-terms"]);
    expect(w.models[SB].calls).toBe(1);
    expect(w.notes[SB]).toHaveLength(1);
    expect(r.duplicates).toBe(1);
    expect((await w.records.events.state(SB, TERMS_KEY))?.status).toBe("done");
  });

  kase("DD02 delivering every event of the reference day twice gives the same tasks, drafts and notifications as once, and no extra model calls", async () => {
    const once = await world();
    await once.publish(SB);
    await once.drain();
    const twice = await world();
    await twice.publish(SB);
    await twice.publish(SB); // every envelope delivered a second time
    const r = await twice.drain();
    expect(await twice.snapshot(SB)).toEqual(await once.snapshot(SB));
    expect(twice.notes[SB].map((n) => n.revision)).toEqual(once.notes[SB].map((n) => n.revision));
    expect(twice.models[SB].calls).toBe(once.models[SB].calls);
    expect(once.models[SB].calls).toBe(2); // the 08:00 email and the 08:30 bank row; nothing else on the day needs the model
    expect(r.duplicates).toBeGreaterThanOrEqual(60);
  });

  kase("DD03 the whole day redelivered an hour later, after every ack: nothing new", async () => {
    const w = await world();
    await w.publish(SB);
    await w.drain();
    const before = await w.snapshot(SB);
    const calls = w.models[SB].calls;
    w.clock.t = Date.parse(DAY_END);
    for (const p of [...(await (async () => { await w.publish(SB); return w.queue.pending; })())]) p.at = w.clock.t + 3600_000;
    await w.drain();
    expect(await w.snapshot(SB)).toEqual(before);
    expect(w.models[SB].calls).toBe(calls);
  });

  kase("DD04 the 49 routine and out-of-scope items of the morning make no task and no model call, each marked done once", async () => {
    const w = await world();
    await w.publish(SB, DAY_START, "2027-03-03T08:02:00+05:00");
    const r = await w.drain();
    expect(r.routine).toBe(49); // 47 receipts and newsletters, the Gulf Pack invoice, the bank's fee notice
    expect(w.models[SB].calls).toBe(1); // only the 08:00 terms email
    expect((await w.records.openTasks(SB)).map((t) => t.id)).toEqual(["metro-flour-terms"]);
    expect((await w.records.events.state(SB, eventKey("watch-bills", "mail", "<inv-gp-0412@gulfpack.example.com>")))?.status).toBe("done");
  });

  kase("DD05 the same invoice from the same supplier in two emails: both are read, one task, one alert", async () => {
    expect(EVENT_IDENTITY).toMatchObject({ status: "decided", invoice: "supplier-and-number", no_id: "ask-owner" });
    const w = await world({ answers: { [SB]: [AT_0800, AT_0800] } });
    w.queue.push(await envelopeFor({ source_event_id: "<a@metroflour.example.com>" }, { source_id: "sb-mail-mf-2291-a", message_id: "<a@metroflour.example.com>", summary: "MF-2291 reminder" }), "2027-03-03T08:05:00+05:00");
    w.queue.push(await envelopeFor({ source_event_id: "<b@metroflour.example.com>" }, { source_id: "sb-mail-mf-2291-b", message_id: "<b@metroflour.example.com>", summary: "MF-2291 reminder, again" }), "2027-03-03T08:10:00+05:00");
    await w.drain();
    for (const id of ["a", "b"]) expect((await w.records.events.state(SB, eventKey("watch-bills", "mail", `<${id}@metroflour.example.com>`)))?.status).toBe("done");
    expect(w.models[SB].calls).toBe(2); // read, because its text may say something new
    expect((await w.records.openTasks(SB)).map((t) => [t.id, t.currentRevision])).toEqual([["mf-2291-a", 1]]);
    expect(w.notes[SB]).toHaveLength(1);
  });

  kase("DD19 a second email about the same invoice that changes the options revises the one task, and she is told", async () => {
    const w = await world({ answers: { [SB]: [AT_0800, { options: AT_0800.options.slice(0, 1) }] } });
    await w.publish(SB, DAY_START, "2027-03-03T08:02:00+05:00");
    w.queue.push(await envelopeFor({ source_event_id: "<b@metroflour.example.com>" }, { message_id: "<b@metroflour.example.com>", summary: "MF-2291: we can't wait until Friday" }), "2027-03-03T08:10:00+05:00");
    const r = await w.drain();
    expect(r.revised).toBe(1);
    expect((await w.records.openTasks(SB)).map((t) => [t.id, t.currentRevision])).toEqual([["metro-flour-terms", 2]]);
    expect((await w.records.task(SB, "metro-flour-terms"))!.latest.options.map((o: any) => o.id)).toEqual(["pay-thursday"]);
    expect(w.notes[SB].map((n) => n.revision)).toEqual([1, 2]);
  });

  kase("DD23 a supplier who threatens to stop deliveries is told at once, even about a known invoice with the same options", async () => {
    const w = await world({ answers: { [SB]: [AT_0800, AT_0800, AT_0800] } });
    const mail = async (id: string, summary: string, at: string) => w.queue.push(await envelopeFor({ source_event_id: `<${id}@metroflour.example.com>` }, { source_id: `sb-mail-mf-${id}`, message_id: `<${id}@metroflour.example.com>`, summary }), at);
    await mail("a", "MF-2291 reminder", "2027-03-03T08:05:00+05:00");
    await mail("b", "MF-2291: we will stop deliveries from Thursday", "2027-03-03T08:10:00+05:00");
    await mail("c", "MF-2291 reminder, again", "2027-03-03T08:15:00+05:00");
    await w.drain();
    expect((await w.records.openTasks(SB)).map((t) => [t.id, t.currentRevision])).toEqual([["mf-a", 2]]); // still one task
    expect(w.notes[SB].map((n) => n.revision)).toEqual([1, 2]); // the threat is told, the plain reminder isn't
    expect(w.notes[SB][1].text).toMatch(/deliveries could stop.*The options are the same/);
  });

  kase("DD24 what counts as a threat to stop deliveries, in English and Roman Urdu", async () => {
    for (const s of ["We will stop deliveries on Thursday", "supplies are suspended until you pay", "No further deliveries", "delivery band kar denge", "Maal rok diya jayega"]) expect(saysDeliveriesStop({ summary: s }), s).toBe(true);
    for (const s of ["MF-2291 reminder", "Your delivery is on its way", "Please pay by Friday", "The bank stopped the payment"]) expect(saysDeliveriesStop({ summary: s }), s).toBe(false);
  });

  kase("DD20 a second email whose answer the model can't give keeps the options that still pass, and still tells her", async () => {
    const w = await world({ answers: { [SB]: [AT_0800, "refuse"] } });
    await w.publish(SB, DAY_START, "2027-03-03T08:02:00+05:00");
    w.queue.push(await envelopeFor({ source_event_id: "<b@metroflour.example.com>" }, { message_id: "<b@metroflour.example.com>", summary: "MF-2291: call me" }), "2027-03-03T08:10:00+05:00");
    await w.drain();
    const [one] = await w.records.revisions(SB, "metro-flour-terms");
    expect((await w.records.task(SB, "metro-flour-terms"))!.latest.options.map((o: any) => o.id)).toEqual(one.options.map((o: any) => o.id));
    expect(w.notes[SB].map((n) => n.revision)).toEqual([1, 2]);
  });

  kase("DD21 the same invoice number from another supplier is another matter: its own task", async () => {
    const w = await world({ answers: { [SB]: [AT_0800, AT_0800] } });
    await w.publish(SB, DAY_START, "2027-03-03T08:02:00+05:00");
    w.queue.push(await envelopeFor({ source_event_id: "<g@gulfpack.example.com>" }, { source_id: "sb-mail-gulf", message_id: "<g@gulfpack.example.com>", from: "billing@gulfpack.example.com", summary: "Gulf Pack: MF-2291 is overdue" }), "2027-03-03T08:10:00+05:00");
    await w.drain();
    expect((await w.records.openTasks(SB)).map((t) => t.id).sort()).toEqual(["gulf", "metro-flour-terms"]);
  });

  kase("DD22 in the books, one bill per supplier and number: a copy counts once, a copy that disagrees is a mismatch, another supplier's is its own", async () => {
    const doc = (id: string, supplier: string, amount: number) => ({ source_id: `sb-doc-${id}`, at: "2027-03-01T09:00:00+05:00", summary: `${supplier} invoice MF-2291`, amount: { amount, currency: "PKR" }, due: "2027-03-05" });
    const books = (...rows: ReturnType<typeof doc>[]) => booksFrom(rows, "2027-03-03T09:00:00+05:00");
    const mismatch = (b: ReturnType<typeof books>) => b.problems.filter((p) => p.kind === "amount-mismatch").length;
    const copy = books(doc("a", "Metro Flour", 84000), doc("b", "Metro  flour", 84000));
    expect([copy.bills.length, mismatch(copy)]).toEqual([1, 0]);
    const corrected = books(doc("a", "Metro Flour", 84000), doc("b", "Metro Flour", 48000));
    expect([corrected.bills.length, mismatch(corrected)]).toEqual([1, 1]);
    const other = books(doc("a", "Metro Flour", 84000), doc("b", "Mehran Foods", 84000));
    expect([other.bills.length, mismatch(other)]).toEqual([2, 0]);
  });

  kase("DD06 two bank rows with the same amount and payee on the same day are different events, each applied once", async () => {
    const w = await world();
    await w.publish(SB, DAY_START, "2027-03-03T08:02:00+05:00");
    await w.drain();
    const row = (id: string, at: string) => sign({ v: 1, tenant: SB, duty: null, source_event_id: id, kind: "bank_row", arrived_at: at, request_id: `req-${id}`, item: { source_id: id, at, summary: "Debit of 60,000 for an oven repair", amount: { amount: -60000, currency: "PKR" } } }, KEY);
    w.queue.push(await row("sb-bank-row-a", "2027-03-03T10:00:00+05:00"), "2027-03-03T10:00:00+05:00");
    w.queue.push(await row("sb-bank-row-b", "2027-03-03T10:00:00+05:00"), "2027-03-03T10:00:00+05:00");
    w.queue.push(await row("sb-bank-row-a", "2027-03-03T10:00:00+05:00"), "2027-03-03T10:01:00+05:00"); // a redelivery
    await w.drain();
    for (const id of ["sb-bank-row-a", "sb-bank-row-b"]) expect((await w.records.events.state(SB, eventKey("watch-bills", "bank", id)))?.status).toBe("done");
    expect((await w.records.events.state(SB, eventKey("watch-bills", "bank", "sb-bank-row-a")))?.attempts).toBe(1);
  });

  kase("DD07 Crescent Sweets' identical-looking email (same supplier name, same invoice number) makes his own task, never a duplicate of Nadia's", async () => {
    const w = await world();
    await w.publish(SB, DAY_START, "2027-03-03T08:02:00+05:00");
    await w.publish(CS, DAY_START, "2027-03-03T08:02:00+05:00");
    await w.drain();
    expect((await w.records.openTasks(CS)).map((t) => t.id)).toEqual(["metro-flour-khi-reminder"]);
    expect((await w.records.openTasks(SB)).map((t) => t.id)).toEqual(["metro-flour-terms"]);
    expect((await w.records.events.state(CS, eventKey("watch-bills", "mail", "<cs-mail-metro-flour-khi-reminder@metroflour-khi.example.com>")))?.status).toBe("done");
    expect(await w.records.task(SB, "metro-flour-khi-reminder")).toBeUndefined(); // and invisible to Nadia
  });

  kase("DD08 the very same Message-ID at two companies: two events, because the tenant is part of the key and comes from identity", async () => {
    const w = await world({ answers: { [CS]: [AT_0800] } });
    await w.publish(SB, DAY_START, "2027-03-03T08:01:00+05:00");
    await w.drain();
    const forged = await sign({ v: 1, tenant: CS, duty: null, source_event_id: "<terms-2027-03-03@metroflour.example.com>", kind: "message", arrived_at: "2027-03-03T08:05:00+05:00", request_id: "req-cs-0001", item: { source_id: "cs-mail-copy", message_id: "<terms-2027-03-03@metroflour.example.com>", at: "2027-03-03T08:05:00+05:00", summary: "Metro Flour terms", from: "asif.raza@metroflour.example.com", routine: false } }, KEY);
    w.queue.push(forged, "2027-03-03T08:05:00+05:00");
    await w.drain();
    expect((await w.records.events.state(CS, TERMS_KEY))?.status).toBe("done");
    expect((await w.records.openTasks(CS)).map((t) => t.id)).toEqual(["copy"]);
    expect((await w.records.openTasks(SB)).map((t) => t.id)).toEqual(["metro-flour-terms"]); // Nadia's untouched
  });

  kase("DD09 a crash after the claim: a redelivery while the lease is live does nothing; after the lease the retry finishes it once", async () => {
    let fail = true;
    const inner = (await import("../duties/harness.ts")).recordedModel([AT_0800]);
    const w = await world({ propose: { [SB]: async (s, u) => { if (fail) { fail = false; throw new Error("worker killed mid-event"); } return inner.propose(s, u); } } });
    await w.publish(SB, "2027-03-03T08:00:00+05:00", "2027-03-03T08:01:00+05:00"); // the 08:00 email only
    await w.drain("2027-03-03T08:00:00+05:00");
    const k = await w.records.events.state(SB, TERMS_KEY);
    expect(k?.status).toBe("processing");
    await w.drain("2027-03-03T08:04:59+05:00"); // the queue's retries arrive inside the 5-minute lease
    expect(inner.calls).toBe(0);
    expect(await w.records.openTasks(SB)).toEqual([]);
    await w.drain(); // after the lease
    expect(inner.calls).toBe(1);
    expect((await w.records.openTasks(SB)).map((t) => t.id)).toEqual(["metro-flour-terms"]);
    expect(w.notes[SB]).toHaveLength(1);
    const done = await w.records.events.state(SB, TERMS_KEY);
    expect(done?.status).toBe("done");
    expect(done?.attempts).toBe(2);
  });

  kase("DD10 the lease is timed on the worker's clock, exactly: 1 ms before it ends the claim holds, at its end it can be taken", async () => {
    const w = await world();
    const t0 = Date.parse("2027-03-03T08:00:00+05:00");
    const e = w.records.events;
    expect(await e.claim(SB, "k-lease", "watch-bills", t0, 300_000)).toEqual({ kind: "claimed", attempt: 1 });
    expect((await e.claim(SB, "k-lease", "watch-bills", t0 + 299_999, 300_000)).kind).toBe("duplicate");
    expect(await e.claim(SB, "k-lease", "watch-bills", t0 + 300_000, 300_000)).toEqual({ kind: "claimed", attempt: 2 });
    await e.done(SB, "k-lease");
    expect(await e.claim(SB, "k-lease", "watch-bills", t0 + 10 * 300_000, 300_000)).toEqual({ kind: "duplicate", status: "done", taskId: null });
  });

  kase("DD11 every event key goes processing to done; none is left processing at the end of the day", async () => {
    const w = await world();
    await w.publish(SB);
    await w.drain();
    const rows = (await w.db!.withTenant(SB, (q) => q(`SELECT status, count(*)::int AS n FROM event_keys GROUP BY status`))).rows;
    // 61 arrivals on the day, one of them the 08:01 duplicate: 60 events, plus the 08:30 row's key for the task it revised.
    expect(rows).toEqual([{ status: "done", n: 61 }]);
  });

  kase("DD12 a forged envelope (the tenant changed after signing) is refused before any data is touched, and never retried", async () => {
    const w = await world();
    const env = await envelopeFor();
    w.queue.push({ ...env, tenant: CS }, "2027-03-03T09:00:00+05:00");
    const r = await w.drain();
    expect(r).toMatchObject({ rejected: 1, handled: 0, retried: 0 });
    expect(w.sources[CS].calls + w.sources[SB].calls).toBe(0);
    expect(await w.db!.withTenant(CS, (q) => q(`SELECT count(*)::int AS n FROM event_keys`))).toMatchObject({ rows: [{ n: 0 }] });
  });

  kase("DD13 an envelope for a company this worker doesn't serve, or whose item names another tenant, is refused", async () => {
    const w = await world();
    w.queue.push(await envelopeFor({ tenant: "unknown-shop" }), "2027-03-03T09:00:00+05:00");
    w.queue.push(await envelopeFor({}, { tenant: CS }), "2027-03-03T09:01:00+05:00");
    w.queue.push({ hello: "not an envelope" }, "2027-03-03T09:02:00+05:00");
    const r = await w.drain();
    expect(r).toMatchObject({ rejected: 3, handled: 0 });
    expect(w.models[SB].calls).toBe(0);
  });

  kase("DD14 a message without a Message-ID is never given a guessed identity: the owner is asked, once, and nothing else happens", async () => {
    const w = await world();
    const env = await envelopeFor({}, { message_id: undefined });
    w.queue.push(env, "2027-03-03T09:00:00+05:00");
    w.queue.push(env, "2027-03-03T09:01:00+05:00"); // the queue delivers it again
    const r = await w.drain();
    expect(r).toMatchObject({ asked: 2, retried: 0 });
    expect(w.queue.dlq).toHaveLength(0);
    expect(w.models[SB].calls).toBe(0);
    expect(await w.records.openTasks(SB)).toEqual([]);
    const asked = await w.records.inbox(SB);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatchObject({ kind: "stopped", taskId: null });
    expect(asked[0].text).toMatch(/new or a copy.*Metro Flour: a note/);
    expect(sourceEventId({ kind: "message", source_id: "x", at: "2027-03-03T09:00:00+05:00" }).ok).toBe(false);
  });

  kase("DD15 the same 08:30 bank row delivered three times revises the task once and notifies once", async () => {
    const w = await world();
    await w.publish(SB);
    await w.publish(SB, "2027-03-03T08:30:00+05:00", "2027-03-03T08:31:00+05:00");
    await w.publish(SB, "2027-03-03T08:30:00+05:00", "2027-03-03T08:31:00+05:00");
    await w.drain();
    expect((await w.records.revisions(SB, "metro-flour-terms")).map((r) => r.revision)).toEqual([1, 2]);
    expect(w.notes[SB].map((n) => n.revision)).toEqual([1, 2]);
    expect(w.models[SB].calls).toBe(2);
  });

  kase("DD16 a crash between writing the draft and the inbox entry leaves neither; the restart writes both, once", async () => {
    let crash = true;
    const w = await world({ hooks: { betweenDraftsAndEntry: () => { if (crash) { crash = false; throw new Error("killed between the draft and the entry"); } } } });
    await w.publish(SB, DAY_START, "2027-03-03T08:01:00+05:00");
    await w.drain("2027-03-03T08:00:00+05:00");
    // The task was written; its draft and inbox entry were not (one transaction, rolled back).
    expect((await w.records.openTasks(SB)).map((t) => t.id)).toEqual(["metro-flour-terms"]);
    expect(await w.records.drafts(SB, "metro-flour-terms")).toEqual([]);
    expect(await w.records.inbox(SB)).toEqual([]);
    await w.drain(); // the queue's retry: the event is done, so nothing new; the next event's resume finishes the outputs
    await w.publish(SB, "2027-03-03T08:30:00+05:00", "2027-03-03T08:31:00+05:00");
    await w.drain();
    const entries = (await w.records.inbox(SB)).filter((e) => e.kind === "notification");
    expect(entries.map((e) => e.revision)).toEqual([1, 2]);
    expect((await w.records.drafts(SB, "metro-flour-terms")).filter((d) => d.revision === 1)).toHaveLength(1);
  });

  kase("DD17 every intended action carries its own key: drafts and inbox entries are unique by action key, so a replayed write adds nothing", async () => {
    const w = await world();
    await w.publish(SB);
    await w.drain();
    const keys = (await w.db!.withTenant(SB, (q) => q(`SELECT action_key FROM drafts UNION ALL SELECT action_key FROM inbox_entries`))).rows.map((r: any) => r.action_key);
    expect(keys.every((k: string | null) => typeof k === "string" && k.length > 0)).toBe(true);
    expect(new Set(keys).size).toBe(keys.length);
    const t = await w.records.task(SB, "metro-flour-terms");
    const out = { taskId: "metro-flour-terms", revision: t!.currentRevision, drafts: [], entry: { actionKey: `watch-bills:metro-flour-terms:r${t!.currentRevision}:notify`, taskId: "metro-flour-terms", revision: t!.currentRevision, kind: "notification" as const, text: "again", deliverAt: new Date().toISOString() } };
    expect(await w.records.commitOutputs(SB, out)).toEqual({ newEntry: false });
  });

  kase("DD18 two deliveries of the same event at the same moment: one task, and no more model calls than one delivery", async () => {
    const w = await world();
    const env = await envelopeFor();
    const { handleBatch } = await import("../../src/triggers/intake.ts");
    const msg = (id: string) => ({ id, body: structuredClone(env), attempts: 1, ack() {}, retry() {} });
    w.clock.t = Date.parse("2027-03-03T09:00:00+05:00");
    // One delivery on its own: at 09:00 the first answer can't be offered, so it asks the model a second time.
    const alone = await world();
    alone.clock.t = w.clock.t;
    await handleBatch([msg("alone")], { ...alone.intake, now: () => new Date(alone.clock.t).toISOString(), log: () => {} });
    expect(alone.models[SB].calls).toBe(2);
    await Promise.all([handleBatch([msg("a")], { ...w.intake, now: () => new Date(w.clock.t).toISOString(), log: () => {} }), handleBatch([msg("b")], { ...w.intake, now: () => new Date(w.clock.t).toISOString(), log: () => {} })]);
    expect(w.models[SB].calls).toBe(alone.models[SB].calls);
    expect(await w.records.openTasks(SB)).toHaveLength(1);
  });

  it("report: every dedupe case passed, at least 15", () => {
    expect(report.filter((r) => !r.pass)).toEqual([]);
    expect(report.length).toBeGreaterThanOrEqual(15);
  });
});
