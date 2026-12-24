// The `approval` suite (step 11): an approval is for exactly what was shown, once. The cases are in evals/cases/approval/.
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { describe, expect, it } from "vitest";
import { approveItem, decide, editDraft } from "../../src/inbox/actions.ts";
import { itemText, itemView, workList, type InboxDeps } from "../../src/inbox/inbox.ts";
import { APPROVE_META } from "../../src/inbox/mcp.ts";
import { handleInbox } from "../../src/inbox/web.ts";
import { buildMcpServer } from "../../src/mcp/server.ts";
import { approvalEffort, approve, show } from "../../src/policy/approve.ts";
import { actionsOf, approvalsOf, carryOn } from "../../src/policy/carry-on.ts";
import { suite } from "../policy/suite.ts";
import { ASK, NADIA, policyWorld, SB, T, VIEWER } from "../policy/world.ts";

const { cases, kase, note } = suite("approval");
type W = Awaited<ReturnType<typeof policyWorld>>;
const nothing = async (w: W) => {
  expect(await w.receipts()).toEqual([]);
  expect(w.calls.perform).toBe(0);
};
const kinds = async (w: W) => (await w.receipts()).map((r) => r.action).sort();
const BOTH = ["change-payment-run", "send-supplier-reply"];
const inboxOf = (w: W): InboxDeps => ({ records: w.records, duties: w.duties, sources: w.d.sources, policy: w.d, now: w.d.now, itemLink: (_c, t) => `https://ledger-desk.example/inbox/${t}` });

describe("approval", () => {
  it("has at least 20 cases", () => expect(cases.length).toBeGreaterThanOrEqual(20));

  kase("AP01", async () => {
    const w = await policyWorld();
    const shown = await w.shown();
    expect(shown.map((a) => a.action)).toEqual(["send-supplier-reply", "change-payment-run"]);
    const r = await w.yes();
    expect(r).toMatchObject({ ok: true, steps: [{ outcome: { ok: true, already: false } }, { outcome: { ok: true, already: false } }] });
    const receipts = await w.receipts();
    expect(await kinds(w)).toEqual(BOTH);
    for (const a of shown) expect(receipts.find((x) => x.action === a.action)!.params).toEqual(a.params);
    const run = (await w.d.sources.call("documents_read", { as_of: w.d.now() })).find((x) => x.source_id === "sb-doc-payment-run-2027-03-05")!;
    expect(String(run.content)).not.toContain("MF-2291");
    expect((await actionsOf(w.d, SB)).map((a) => a.status)).toEqual(["done", "done"]);
    // Nothing for Crescent Sweets, and the retry finds nothing left to do.
    expect(await w.receipts("crescent-sweets")).toEqual([]);
    expect(await carryOn(w.d, SB)).toEqual({ done: 0, asked: 0, unknown: 0 });
    expect(w.calls.perform).toBe(2);
  });
  kase("AP02", async () => {
    const w = await policyWorld();
    const hashes = (await w.shown()).map((a) => a.hash);
    w.bankRow("sb-bank-row-new", 500, 149_500);
    expect(await approve(w.d, NADIA, { taskId: w.task.id, revision: 2, option: ASK, hashes })).toMatchObject({ ok: false, reason: expect.stringContaining("something changed since this was shown") });
    expect(await approvalsOf(w.d, SB)).toEqual([]);
    await nothing(w);
  });
  kase("AP03", async () => {
    const w = await policyWorld();
    const [send] = await w.approvedOnly();
    w.bankRow("sb-bank-row-new", 500, 149_500);
    expect(await w.authorize(w.d, w.request(send))).toMatchObject({ ok: false, status: "denied", reason: expect.stringContaining("sb-bank-row-new") });
    expect(await carryOn(w.d, SB)).toMatchObject({ done: 0, asked: 1 });
    const told = (await w.records.inbox(SB)).filter((e) => e.actionKey.endsWith(":asked-again"));
    expect(told).toHaveLength(1);
    expect(told[0]).toMatchObject({ kind: "stopped", text: expect.stringContaining("I haven't done") });
    await nothing(w);
  });
  kase("AP04", async () => {
    const w = await policyWorld();
    const changed: Record<string, unknown> = { from: "other@sunrise.example.com", to: "someone@else.example.com", subject: "Invoice MF-2292", body: "Pay today.", invoice: "MF-2292", run: "sb-doc-other-run", run_date: "2027-03-06", change: "add", supplier: "Someone Else", amount_pkr: 84_001 };
    let tried = 0;
    for (const a of await w.approvedOnly()) {
      for (const k of Object.keys(a.params)) {
        const r = await w.authorize(w.d, w.request({ action: a.action, params: { ...a.params, [k]: changed[k] } }));
        expect(r, k).toMatchObject({ ok: false, status: "denied" });
        tried++;
      }
      expect(await w.authorize(w.d, w.request({ action: a.action, params: { ...a.params, note: "extra" } }))).toMatchObject({ ok: false, status: "denied" });
    }
    expect(tried).toBe(11);
    await nothing(w);
  });
  kase("AP05", async () => {
    const w = await policyWorld();
    const [send] = await w.approvedOnly();
    expect(send.sources.length).toBeGreaterThan(4);
    for (const [id] of send.sources) {
      w.edit.row = (r) => (r.source_id === id ? { ...r, summary: `${r.summary} (amended)` } : r);
      expect(await w.authorize(w.d, w.request(send)), id).toMatchObject({ ok: false, status: "denied", reason: expect.stringContaining(id) });
    }
    await nothing(w);
    w.edit.row = undefined;
    expect(await w.authorize(w.d, w.request(send))).toMatchObject({ ok: true });
  });
  kase("AP06", async () => {
    const w = await policyWorld();
    const [send] = await w.approvedOnly();
    const mail = (id: string, from: string, summary: string) => w.extra[SB].push({ tool: "mail_search", source_id: id, at: w.d.now(), summary, content: summary, kind: "message", from } as never);
    mail("sb-mail-newsletter-new", "news@bakersweekly.example.com", "Ten ovens we love");
    expect((await w.shown())[0].hash).toBe(send.hash);
    mail("sb-mail-asif-again", "asif.raza@metroflour.example.com", "One more thing about MF-2291");
    expect(await w.authorize(w.d, w.request(send))).toMatchObject({ ok: false, reason: expect.stringContaining("sb-mail-asif-again") });
    await nothing(w);
  });
  kase("AP07", async () => {
    const w = await policyWorld();
    const [send] = await w.approvedOnly();
    w.later(61);
    expect(await w.authorize(w.d, w.request(send))).toMatchObject({ ok: false, reason: expect.stringContaining("your approval ended") });
    expect(await carryOn(w.d, SB)).toMatchObject({ done: 0, asked: 1 });
    await nothing(w);
    // The same thing can be approved again: a new approval, not the old one made longer.
    expect(await w.yes()).toMatchObject({ ok: true });
    expect(await kinds(w)).toEqual(BOTH);
    expect(await approvalsOf(w.d, SB)).toHaveLength(4);
  });
  kase("AP08", async () => {
    const w = await policyWorld();
    const hashes = (await w.shown()).map((a) => a.hash);
    const a = { taskId: w.task.id, revision: 2, option: ASK, hashes };
    const [one, two] = [await approve(w.d, NADIA, a), await approve(w.d, NADIA, a)];
    expect(two).toMatchObject({ ok: true, steps: [{ outcome: { ok: true, already: true } }, { outcome: { ok: true, already: true } }] });
    const ids = (x: typeof one) => (x.ok ? x.steps.map((s) => s.outcome.ok && s.outcome.receipt.receipt_id).sort() : []);
    expect(ids(two)).toEqual(ids(one));
    expect(await w.receipts()).toHaveLength(2);
    expect(w.calls.perform).toBe(2);
  });
  kase("AP09", async () => {
    const w = await policyWorld();
    const hashes = (await w.shown()).map((a) => a.hash);
    const click = () => approve(w.d, NADIA, { taskId: w.task.id, revision: 2, option: ASK, hashes });
    await Promise.all([click(), click(), click()]);
    expect(await kinds(w)).toEqual(BOTH);
    expect(w.calls.perform).toBe(2);
    expect(await actionsOf(w.d, SB)).toHaveLength(2);
    w.later(3);
    await carryOn(w.d, SB);
    expect(await w.receipts()).toHaveLength(2);
    expect(w.calls.perform).toBe(2);
  });
  kase("AP10", async () => {
    const w = await policyWorld();
    const [send, run] = await w.approvedOnly();
    await w.db.raw.query(`DELETE FROM approvals WHERE action = 'change-payment-run'`);
    expect(await w.authorize(w.d, w.request(run))).toMatchObject({ ok: false, reason: "you haven't approved this" });
    expect((await w.authorize(w.d, w.request({ action: "change-payment-run", params: send.params }))).ok).toBe(false);
    await nothing(w);
    // Nor can half of what was shown be approved.
    expect(await approve(w.d, NADIA, { taskId: w.task.id, revision: 2, option: ASK, hashes: [send.hash] })).toMatchObject({ ok: false });
    await nothing(w);
  });
  kase("AP11", async () => {
    const w = await policyWorld();
    const hashes = (await w.shown()).map((a) => a.hash);
    await expect(approve({ ...w.d, crashAt: "inside-the-transaction" }, NADIA, { taskId: w.task.id, revision: 2, option: ASK, hashes })).rejects.toThrow(/crashed inside/);
    expect((await approvalsOf(w.d, SB)).map((a) => a.usedAt)).toEqual([null, null]);
    expect(await actionsOf(w.d, SB)).toEqual([]);
    await nothing(w);
    expect(await carryOn(w.d, SB)).toEqual({ done: 2, asked: 0, unknown: 0 });
    expect(await carryOn(w.d, SB)).toEqual({ done: 0, asked: 0, unknown: 0 });
    expect(await kinds(w)).toEqual(BOTH);
    expect(w.calls.perform).toBe(2);
    expect((await w.records.inbox(SB)).filter((e) => e.actionKey.endsWith(":done"))).toHaveLength(2);
  });
  kase("AP12", async () => {
    const w = await policyWorld();
    const hashes = (await w.shown()).map((a) => a.hash);
    await expect(approve({ ...w.d, crashAt: "after-the-transaction" }, NADIA, { taskId: w.task.id, revision: 2, option: ASK, hashes })).rejects.toThrow(/crashed after/);
    await nothing(w);
    // Too soon: somebody may still be doing it, so nothing is touched, and the run waits for the reply.
    expect(await carryOn(w.d, SB)).toEqual({ done: 0, asked: 0, unknown: 1 });
    await nothing(w);
    w.later(3);
    expect(await carryOn(w.d, SB)).toEqual({ done: 2, asked: 0, unknown: 0 });
    expect(w.calls.receipt).toBeGreaterThan(0);
    expect(await kinds(w)).toEqual(BOTH);
    expect(w.calls.perform).toBe(2);
  });
  kase("AP13", async () => {
    const w = await policyWorld();
    w.faults.push("lost");
    const r = await w.yes();
    expect(r).toMatchObject({ ok: true, steps: [{ action: "send-supplier-reply", outcome: { ok: false, status: "unknown" } }] });
    expect((r as { steps: unknown[] }).steps).toHaveLength(1);
    expect(await kinds(w)).toEqual(["send-supplier-reply"]);
    expect(await carryOn(w.d, SB)).toEqual({ done: 2, asked: 0, unknown: 0 });
    expect(await kinds(w)).toEqual(BOTH);
    expect(w.calls.perform).toBe(2); // the reply once, the run once
  });
  kase("AP14", async () => {
    const w = await policyWorld();
    w.faults.push("never");
    expect(await w.yes()).toMatchObject({ steps: [{ outcome: { status: "unknown" } }] });
    expect(await w.receipts()).toEqual([]);
    expect(await carryOn(w.d, SB)).toEqual({ done: 2, asked: 0, unknown: 0 });
    expect(w.calls.receipt).toBe(1);
    expect(await kinds(w)).toEqual(BOTH);

    // The same, but something changed in between: it is not tried again, and neither is the run.
    const w2 = await policyWorld();
    w2.faults.push("never");
    await w2.yes();
    w2.bankRow("sb-bank-row-new", 500, 149_500);
    expect(await carryOn(w2.d, SB)).toEqual({ done: 0, asked: 1, unknown: 0 });
    expect(await carryOn(w2.d, SB)).toEqual({ done: 0, asked: 0, unknown: 0 });
    expect(await w2.receipts()).toEqual([]);
    expect(w2.calls.perform).toBe(1);
  });
  kase("AP15", async () => {
    const w = await policyWorld();
    w.faults.push("never", "unreadable", "unreadable");
    await w.yes();
    for (let i = 0; i < 2; i++) expect(await carryOn(w.d, SB)).toEqual({ done: 0, asked: 0, unknown: 1 });
    expect(w.calls.perform).toBe(1);
    expect(await w.receipts()).toEqual([]);
  });
  kase("AP16", async () => {
    const w = await policyWorld();
    w.faults.push("wrong-receipt");
    const hashes = (await w.shown()).map((a) => a.hash);
    expect(await w.yes()).toMatchObject({ steps: [{ outcome: { ok: false, status: "mismatch", reason: expect.stringContaining("I won't repeat it") } }] });
    w.later(3);
    expect(await carryOn(w.d, SB)).toEqual({ done: 0, asked: 0, unknown: 0 });
    // Pressing Approve again tells her the same, and does nothing on top of it.
    expect(await approve(w.d, NADIA, { taskId: w.task.id, revision: 2, option: ASK, hashes })).toMatchObject({ steps: [{ outcome: { ok: false, status: "mismatch" } }] });
    expect(w.calls.perform).toBe(1);
    expect((await actionsOf(w.d, SB)).map((a) => a.status)).toEqual(["mismatch"]);
  });
  kase("AP17", async () => {
    const w = await policyWorld({ until: "08:20" });
    expect(w.task.currentRevision).toBe(1);
    const shown = await show(w.d, NADIA, w.task.id, 1, "ask-keep-friday");
    if (!shown.ok) throw new Error(shown.reason);
    const at = { taskId: w.task.id, revision: 1, option: "ask-keep-friday", hashes: shown.actions.map((a) => a.hash) };
    await approve({ ...w.d, crashAt: "inside-the-transaction" }, NADIA, at).catch(() => {});
    expect(await approvalsOf(w.d, SB)).toHaveLength(shown.actions.length);
    await w.publish(SB, T("08:20"), T("08:45"));
    await w.drain(T("08:45"));
    expect((await w.records.task(SB, w.task.id))!.currentRevision).toBe(2);
    for (const a of shown.actions) for (const revision of [1, 2]) expect((await w.authorize(w.d, w.request(a, { revision, option: "ask-keep-friday" }))).ok).toBe(false);
    expect(await approve(w.d, NADIA, at)).toMatchObject({ ok: false, reason: expect.stringContaining("the options changed") });
    expect(await carryOn(w.d, SB)).toMatchObject({ done: 0, asked: 1 });
    await nothing(w);
  });
  kase("AP18", async () => {
    const w = await policyWorld();
    const [send] = await w.approvedOnly();
    expect(await editDraft(inboxOf(w), NADIA, w.task.id, `${w.task.id}-r2-${ASK}`, "Dear Asif, could Metro Flour accept payment of MF-2291 on 8 March? Thank you for your patience.")).toMatchObject({ ok: true });
    expect(await w.authorize(w.d, w.request(send))).toMatchObject({ ok: false, status: "denied" });
    expect(await w.authorize(w.d, w.request((await w.shown())[0]))).toMatchObject({ ok: false, reason: expect.stringContaining("something else") });
    expect(await carryOn(w.d, SB)).toMatchObject({ done: 0, asked: 1 });
    await nothing(w);
    // She approves the new text, and that is what goes.
    expect(await w.yes()).toMatchObject({ ok: true });
    expect(String((await w.receipts()).find((r) => r.action === "send-supplier-reply")!.params["body" as never])).toContain("Thank you for your patience");
  });
  kase("AP19", async () => {
    const w = await policyWorld();
    const check = (body: string) => {
      expect(body).toContain("I am an AI worker, not a person");
      expect(body).toContain("MF-2291");
      expect(body).not.toMatch(/(regards|sincerely|thanks),?\s*\n\s*nadia/i);
      expect(body).not.toMatch(/oven|repair|60,000|41,000|150,000|balance|payroll|salary|forecast|settlement|Haroon/i);
    };
    check(String((await w.shown())[0].params.body));
    await editDraft(inboxOf(w), NADIA, w.task.id, `${w.task.id}-r2-${ASK}`, "Dear Asif, could you accept MF-2291 on Monday 8 March?\n\nKind regards,\nNadia Hussain");
    check(String((await w.shown())[0].params.body));
    // An edit that tells the supplier something private is refused before she can approve it.
    await editDraft(inboxOf(w), NADIA, w.task.id, `${w.task.id}-r2-${ASK}`, "Dear Asif, the oven repair left our balance low. Could you accept MF-2291 on Monday 8 March?");
    expect(await show(w.d, NADIA, w.task.id, 2, ASK)).toMatchObject({ ok: false, reason: expect.stringContaining("the draft can't go out") });
    await nothing(w);
  });
  kase("AP20", async () => {
    const w = await policyWorld();
    const d = inboxOf(w);
    const v = (await itemView(d, NADIA, w.task.id))!;
    w.later(2);
    expect(await approveItem(d, NADIA, w.task.id, 2, ASK, v.approve![ASK])).toMatchObject({ ok: true, say: expect.stringMatching(/^Done: Send this reply.*Receipt rcpt-/) });
    const effort = await approvalEffort(w.d, SB);
    expect(effort).toEqual({ approvals: 2, actions: 2, withoutExactApproval: 0, reviewMs: [120_000] });
    note(`Product record: ${effort.approvals} approvals from one click, ${effort.actions} actions, ${effort.withoutExactApproval} without an exact approval. (The review time here is set by the test, so it isn't a measurement.)`);
  });
  kase("AP21", async () => {
    const w = await policyWorld();
    const real = w.d.actions.perform;
    w.d.actions.perform = async (a, x) => (a === "send-supplier-reply" ? { refused: "the sandbox is closed" } : real(a, x));
    const r = await w.yes();
    expect(r).toMatchObject({ ok: true, steps: [{ outcome: { ok: false, status: "refused" } }] });
    for (let i = 0; i < 3; i++) { w.later(5); await carryOn(w.d, SB); }
    expect(await w.receipts()).toEqual([]);
    // Approving again, once it works, does both.
    w.d.actions.perform = real;
    expect(await w.yes()).toMatchObject({ ok: true, steps: [{ outcome: { ok: true } }, { outcome: { ok: true } }] });
    expect(await kinds(w)).toEqual(BOTH);
  });
  kase("AP22", async () => {
    const w = await policyWorld();
    const d = inboxOf(w);
    const url = `https://ledger-desk.example/inbox/${w.task.id}`;
    const html = await (await handleInbox(new Request(url), d, async () => NADIA)).text();
    const body = String((await w.shown())[0].params.body);
    expect(html).toContain("I am an AI worker, not a person");
    for (const first of ["PKR 84,000", "PKR 41,000", "Approving does this: Send this reply to asif.raza@metroflour.example.com", "Approving does this: Take MF-2291"]) {
      expect(html.indexOf(first), first).toBeGreaterThan(-1);
      expect(html.indexOf(first)).toBeLessThan(html.indexOf("<button>Approve"));
    }
    const hashes = /name="hashes" value="([0-9a-f,]+)"/.exec(html)![1];
    const post = (origin: string, who: Parameters<typeof itemView>[1] = NADIA) => handleInbox(new Request(`${url}/approve`, { method: "POST", headers: { origin }, body: new URLSearchParams({ revision: "2", choice: ASK, hashes }) }), d, async () => who);
    expect((await post("https://evil.example")).status).toBe(403);
    await post("https://ledger-desk.example", { ...VIEWER, role: "owner" }); // a stale role: read again, refused
    await nothing(w);
    const done = await (await post("https://ledger-desk.example")).text();
    await post("https://ledger-desk.example");
    expect(await kinds(w)).toEqual(BOTH);
    expect(w.calls.perform).toBe(2);
    expect(done).toMatch(/Done, as you approved: the reply to asif\.raza@metroflour\.example\.com \(receipt rcpt-/);
    expect(done).not.toContain("<button>Approve");
    const v = (await itemView(d, NADIA, w.task.id))!;
    expect(v).toMatchObject({ state: "running", done: [{ state: "done" }, { state: "done" }], decision: { options: [] } });
    expect(v.sections).not.toContain("draft");
    expect((await workList(d, NADIA)).find((x) => x.id === w.task.id)).toMatchObject({ state: "running" });
    expect((await w.receipts()).find((r) => r.action === "send-supplier-reply")!.params).toMatchObject({ body });
    expect(await editDraft(d, NADIA, w.task.id, `${w.task.id}-r2-${ASK}`, "Pay on Friday then.")).toMatchObject({ ok: false });
  });
  kase("AP23", async () => {
    const w = await policyWorld();
    const server = buildMcpServer({ door: {} as never, tenant: { ctx: { companyId: SB, userId: "u-nadia" }, role: "owner" }, inbox: { deps: inboxOf(w), roleOf: async () => "owner" } });
    const client = new Client({ name: "t", version: "1" }, { capabilities: {} });
    const [ct, st] = InMemoryTransport.createLinkedPair();
    await server.connect(st);
    await client.connect(ct);
    const hashes = (await w.shown()).map((a) => a.hash);
    const r = (await client.callTool({ name: "inbox_item", arguments: { taskId: w.task.id } })) as any;
    const reads = JSON.stringify([r.content, r.structuredContent]);
    for (const h of hashes) expect(reads).not.toContain(h);
    expect(reads).toContain("I am an AI worker, not a person"); // it may read the text, not approve it
    expect(r._meta[APPROVE_META]).toEqual({ [ASK]: hashes });
    expect(itemText((await itemView(inboxOf(w), NADIA, w.task.id))!)).not.toMatch(/[0-9a-f]{64}/);
    const click = async (hashes: string[]) => (await client.callTool({ name: "inbox_act", arguments: { action: "approve", taskId: w.task.id, revision: 2, choice: ASK, hashes } })) as any;
    expect((await click(["0".repeat(64), "1".repeat(64)])).isError).toBe(true);
    expect((await click([])).isError).toBe(true);
    expect((await click([hashes[0]])).isError).toBe(true);
    await nothing(w);
    const yes = await click(r._meta[APPROVE_META][ASK]); // the screen's own click
    expect(yes.isError).toBeFalsy();
    expect(yes.structuredContent.item.done).toHaveLength(2);
    expect(await kinds(w)).toEqual(BOTH);
  });
  kase("AP24", async () => {
    const w = await policyWorld();
    const d = inboxOf(w);
    await itemView(d, NADIA, w.task.id);
    const [send] = await w.approvedOnly();
    expect(await decide(d, NADIA, w.task.id, 2, "none")).toMatchObject({ ok: true });
    expect(await w.authorize(w.d, w.request(send))).toMatchObject({ ok: false, reason: "you took that approval back" });
    expect(await carryOn(w.d, SB)).toEqual({ done: 0, asked: 0, unknown: 0 });
    await nothing(w);
  });
});
