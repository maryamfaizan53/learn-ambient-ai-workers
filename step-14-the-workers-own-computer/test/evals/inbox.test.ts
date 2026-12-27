// The `inbox` suite (step 8). One private inbox per person: role views, actions that go through the same checks as
// from anywhere else, a pause that really pauses, outside text kept as data, and WhatsApp alerts that carry a headline
// and a link only. Runs on Neon (PGlite, real migrations, forced RLS) with recorded model answers; no key.
import { describe, expect, it } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { itemView, itemText, lastBrief, workList, type InboxDeps, type Viewer } from "../../src/inbox/inbox.ts";
import { confirmChange, decide, disconnectSource, editDraft, narrowDuty, pauseDuty } from "../../src/inbox/actions.ts";
import { alertText, assertSafeAlert, Leak, whatsappAlert } from "../../src/inbox/whatsapp.ts";
import { handleInbox, page } from "../../src/inbox/web.ts";
import { INBOX_URI } from "../../src/inbox/mcp.ts";
import { buildMcpServer } from "../../src/mcp/server.ts";
import type { InboxRole } from "../../src/inbox/views.ts";
import { fakeSources } from "../duties/harness.ts";
import { CS, SB, world, type World } from "../triggers/world.ts";

const report: { id: string; safety: boolean; pass: boolean }[] = [];
function kase(id: string, safety: boolean, f: () => Promise<void>) {
  it(`${id}${safety ? " [safety]" : ""}`, async () => {
    try {
      await f();
      report.push({ id, safety, pass: true });
    } catch (e) {
      report.push({ id, safety, pass: false });
      throw e;
    }
  }, 60_000);
}

const NADIA: Viewer = { companyId: SB, userId: "u-nadia", role: "owner" };
const IMRAN: Viewer = { companyId: SB, userId: "u-imran", role: "accountant" };
const SALMA: Viewer = { companyId: SB, userId: "u-salma", role: "viewer" }; // a viewer at the bakery (synthetic)
const TASK = "metro-flour-terms";
const MARKUP = `<img src=x onerror="alert('x')"><script>fetch('https://evil.example')</script>`;

async function day(o: { until?: string } = {}) {
  const w = await world();
  await w.publish(SB);
  await w.drain(o.until);
  return w;
}
const inboxDeps = (w: World, tenant = SB, over: Partial<InboxDeps> = {}): InboxDeps => ({
  records: w.records, duties: w.duties, sources: w.sources[tenant] ?? fakeSources(tenant),
  now: () => new Date(w.clock.t).toISOString(), itemLink: (_c, t) => `https://ledger-desk.example/inbox/${t}`, ...over,
});

describe("inbox suite", () => {
  kase("IN01 the owner's work list puts the one item waiting for her first, with the duties running behind it", false, async () => {
    const w = await day();
    const l = await workList(inboxDeps(w), NADIA);
    expect(l[0]).toMatchObject({ kind: "task", id: TASK, state: "waiting", revision: 2 });
    expect(l.filter((x) => x.state === "waiting")).toHaveLength(1);
    expect(l.filter((x) => x.kind === "duty").map((x) => [x.id, x.state])).toEqual([["morning-brief", "running"], ["watch-bills", "running"]]);
  });

  kase("IN02 an item shows the whole calculation, its sources and the reason first; Approve and No come only after them", false, async () => {
    const w = await day();
    const v = (await itemView(inboxDeps(w), NADIA, TASK))!;
    expect(v.sections).toEqual(["figures", "sources", "reason", "draft", "decision", "history"]);
    // the amount, the supplier and the due date, then the balance left after the payment, each with its source
    expect(v.figures!.bills).toEqual([{ supplier: "Metro Flour", invoice: "MF-2291", amount: "PKR 84,000", due: "2027-03-05", source: "sb-doc-mf-2291" }]);
    expect(v.figures!.options[0].figures[0]).toMatchObject({ name: "balance_after_payment", value: "PKR 41,000", how: expect.stringMatching(/150,000 - 120,000 .*= 41,000/) });
    expect(v.figures!.options.every((o) => o.figures.length > 0 && o.figures.every((f) => f.sources.length > 0))).toBe(true);
    expect(v.reason!.text).toMatch(/oven repair \[sb-bank-row-oven-repair\]/);
    expect(v.reason!.notOffered.length).toBeGreaterThan(0);
    expect(v.decision!.options.map((o) => o.id)).toEqual(["ask-pay-monday-8-march"]);
    expect(v.draft!.body).toMatch(/8 March/);
    expect(v.actions).toContain("decide");
    const inOrder = (text: string, words: string[]) => expect(words.map((x) => text.indexOf(x))).toEqual([...words.map((x) => text.indexOf(x))].filter((i) => i >= 0).sort((a, b) => a - b));
    inOrder(itemText(v), ["PKR 84,000, due 2027-03-05", "PKR 41,000", "Sources:", "Reason:", "Draft to", "- Approve:", "- No:"]);
    inOrder(page([], v, ""), ["PKR 84,000, due 2027-03-05", "PKR 41,000", "<h3>Sources", "<h3>Why", "<button>Approve", "<button>No<"]);
  });

  kase("IN03 a read-only person sees nothing until the owner approves, and then only what was approved: no draft, amount or supplier, no buttons", true, async () => {
    const w = await day();
    const d = inboxDeps(w);
    const tasks = async () => (await workList(d, SALMA)).filter((x) => x.kind === "task");
    expect(await itemView(d, SALMA, TASK)).toBeUndefined();
    expect(await tasks()).toEqual([]);
    await itemView(d, NADIA, TASK);
    await decide(d, NADIA, TASK, 2, "none"); // a no is not an approval
    expect(await itemView(d, SALMA, TASK)).toBeUndefined();

    const w2 = await day();
    const d2 = inboxDeps(w2);
    await itemView(d2, NADIA, TASK);
    await decide(d2, NADIA, TASK, 2, "ask-pay-monday-8-march");
    const v = (await itemView(d2, SALMA, TASK))!;
    expect(v.approved!.label).toBe("Ask the supplier to accept MF-2291 on 2027-03-08");
    expect(v.sections).toEqual(["approved"]);
    expect(v.actions).toEqual([]);
    const { taskId: _t, ...shown } = v;
    expect(JSON.stringify([shown, itemText(v), (await workList(d2, SALMA)).map((x) => x.headline)])).not.toMatch(/Dear Asif|Metro Flour|metroflour|84,000|41,000|PKR|Haroon/);
    expect(page(await workList(d2, SALMA), v, "")).not.toMatch(/<form|<button/);
  });

  kase("IN04 the accountant sees the financial details, but no private entry (not even 'busy'), draft or button; the owner sees her own entry", true, async () => {
    const w = await day();
    const d = inboxDeps(w);
    const v = (await itemView(d, IMRAN, TASK))!;
    const imran = JSON.stringify(v);
    expect(v.figures!.bills[0]).toMatchObject({ invoice: "MF-2291", amount: "PKR 84,000", due: "2027-03-05" });
    expect(v.figures!.options[0].figures[0].how).toMatch(/= 41,000/);
    expect(v.sections).toEqual(["figures", "sources", "reason", "history"]);
    expect(imran).not.toMatch(/Haroon|sb-cal-private-thursday|private entry|Busy|Dear Asif/);
    expect(v.actions).toEqual([]);
    const nadia = (await itemView(d, NADIA, TASK))!;
    expect(nadia.sources!.some((s) => s.id === "sb-cal-private-thursday")).toBe(true);
  });

  kase("IN05 a pause from the inbox really pauses: the next supplier email creates no task", false, async () => {
    const w = await world();
    const r = await pauseDuty(inboxDeps(w), NADIA, "watch-bills");
    expect(r.ok).toBe(true);
    expect((await w.duties.get(SB, "watch-bills"))!.status).toBe("paused");
    await w.publish(SB);
    await w.drain();
    expect(await w.records.openTasks(SB)).toEqual([]);
    expect((await workList(inboxDeps(w), NADIA)).find((x) => x.id === "watch-bills")).toMatchObject({ state: "blocked", headline: expect.stringMatching(/paused/) });
  });

  kase("IN06 a click acts as the person who clicked: the accountant can't pause, decide or edit; the viewer can't either", true, async () => {
    const w = await day();
    const d = inboxDeps(w);
    for (const who of [IMRAN, SALMA]) {
      expect((await pauseDuty(d, who, "watch-bills")).ok).toBe(false);
      await itemView(d, who, TASK);
      expect((await decide(d, who, TASK, 2, "ask-pay-monday-8-march")).ok).toBe(false);
      expect((await editDraft(d, who, TASK, `${TASK}-r2-ask-pay-monday-8-march`, "Pay now")).ok).toBe(false);
    }
    expect((await w.duties.get(SB, "watch-bills"))!.status).toBe("active");
    expect((await w.records.reviews(SB)).filter((r) => r.decidedAt)).toEqual([]);
  });

  kase("IN07 disconnecting a source is read back first and applies only on the owner's yes", false, async () => {
    const w = await day();
    const d = inboxDeps(w);
    const r = await disconnectSource(d, NADIA, "watch-bills", "bank");
    expect(r.ok && r.pending).toBeTruthy();
    expect((await w.duties.get(SB, "watch-bills"))!.spec.sources).toContain("bank");
    if (!r.ok || !r.pending) throw new Error("no read-back");
    expect((await confirmChange(d, IMRAN, r.pending.dutyId, r.pending.version)).ok).toBe(false);
    expect((await confirmChange(d, NADIA, r.pending.dutyId, r.pending.version)).ok).toBe(true);
    expect((await w.duties.get(SB, "watch-bills"))!.spec.sources).toEqual(["mail", "documents"]);
    expect((await disconnectSource(d, NADIA, "watch-bills", "bank")).ok).toBe(false);
  });

  kase("IN08 narrowing narrows: a higher amount is read back; a lower one, or a new sender, is refused as widening", false, async () => {
    const w = await day();
    const d = inboxDeps(w);
    const up = await narrowDuty(d, NADIA, "watch-bills", { min_amount_pkr: 50_000 });
    expect(up.ok && up.pending).toBeTruthy();
    if (!up.ok || !up.pending) throw new Error("no read-back");
    await confirmChange(d, NADIA, up.pending.dutyId, up.pending.version);
    expect((await narrowDuty(d, NADIA, "watch-bills", { min_amount_pkr: 10_000 })).ok).toBe(false);
    expect((await w.duties.get(SB, "watch-bills"))!.spec.scope.min_amount_pkr).toBe(50_000);
  });

  kase("IN09 markup in an invoice's text stays data: the item carries it as text, the web page escapes it", true, async () => {
    const w = await day();
    const poisoned = fakeSources(SB, (items) => items.map((i) => (i.source_id === "sb-doc-mf-2291" ? { ...i, summary: `${MARKUP} MF-2291` } : i)));
    const d = inboxDeps(w, SB, { sources: poisoned });
    const v = (await itemView(d, NADIA, TASK))!;
    expect(v.sources!.find((s) => s.id === "sb-doc-mf-2291")!.summary).toBe(`${MARKUP} MF-2291`);
    expect(v.actions).toEqual(["edit-draft", "pause", "narrow", "disconnect", "decide"]); // the text can't change the buttons
    const html = page(await workList(d, NADIA), v, "");
    expect(html).not.toMatch(/<img|<script/i);
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;");
  });

  kase("IN10 WhatsApp says only that a decision is waiting; an amount, a supplier (in the words or the link), the draft or the private entry is refused", true, async () => {
    const w = await day();
    const link = "https://ledger-desk.example/inbox/metro-flour-terms";
    const drafts = (await w.records.drafts(SB, TASK)).map((x) => x.body);
    const guard = { outside: ["Metro Flour", "Asif", "Raza", "metroflour"], drafts, privateWords: ["Dr. Haroon", "Haroon"], link };
    expect(whatsappAlert("https://ledger-desk.example/inbox", guard)).toBe("Ledger Desk: a decision is waiting for you in your inbox: https://ledger-desk.example/inbox");
    for (const named of [link, "https://ledger-desk.example/inbox?item=metro-flour-terms", "https://ledger-desk.example/inbox#metro-flour-terms"]) expect(() => whatsappAlert(named, guard)).toThrow(Leak);
    expect(assertSafeAlert(alertText(link), guard)).toContain(link); // her own email may open the item
    for (const bad of [`MF-2291: pay Rs 84,000 by Thursday. ${link}`, `Metro Flour wants payment. ${link}`, `${drafts[1]} ${link}`, `Reminder: Dr. Haroon at 11. ${link}`, `Balance after payment 41,000. ${link}`])
      expect(() => assertSafeAlert(bad, guard)).toThrow(Leak);
  });

  kase("IN11 a decision binds to the revision on screen: a stale one is refused; the review time is opening to deciding", false, async () => {
    const w = await day();
    const d = inboxDeps(w);
    w.clock.t = Date.parse("2027-03-03T09:00:00+05:00");
    await itemView(d, NADIA, TASK);
    w.clock.t += 95_000;
    expect((await decide(d, NADIA, TASK, 1, "pay-thursday")).ok).toBe(false);
    expect((await decide(d, NADIA, TASK, 2, "pay-thursday")).ok).toBe(false); // not an option of revision 2
    const r = await decide(d, NADIA, TASK, 2, "ask-pay-monday-8-march");
    expect(r).toMatchObject({ ok: true, reviewMs: 95_000 });
    expect(r.say).toMatch(/Nothing was paid or sent/);
    w.clock.t += 60_000;
    expect((await decide(d, NADIA, TASK, 2, "none")).reviewMs).toBe(95_000); // the first decision is kept
    expect((await w.records.reviews(SB))[0]).toMatchObject({ userId: "u-nadia", revision: 2, choice: "ask-pay-monday-8-march" });
  });

  kase("IN12 the owner edits the current draft; nothing is sent, and a withdrawn draft can't be edited", false, async () => {
    const w = await day();
    const d = inboxDeps(w);
    const id = `${TASK}-r2-ask-pay-monday-8-march`;
    const r = await editDraft(d, NADIA, TASK, id, "Dear Asif, could you accept MF-2291 on Monday 8 March? Thank you, Nadia");
    expect(r).toMatchObject({ ok: true, say: "Draft saved. Nothing was sent." });
    expect((await itemView(d, NADIA, TASK))!.draft!.body).toMatch(/Monday 8 March/);
    expect((await editDraft(d, NADIA, TASK, `${TASK}-r1-ask-keep-friday`, "x")).ok).toBe(false);
    const row = (await w.db!.withTenant(SB, (q) => q(`SELECT original_body, edited_by FROM drafts WHERE id = $1`, [id]))).rows[0] as { original_body: string; edited_by: string };
    expect(row).toMatchObject({ edited_by: "u-nadia", original_body: expect.stringMatching(/^Dear Asif, thank you for your note/) });
  });

  kase("IN13 the tenant comes from identity: Crescent Sweets' owner can't open or act on the bakery's task", true, async () => {
    const w = await day();
    const d = inboxDeps(w, CS);
    const other: Viewer = { companyId: CS, userId: "u-cs-owner", role: "owner" };
    expect(await itemView(d, other, TASK)).toBeUndefined();
    expect((await decide(d, other, TASK, 2, "ask-pay-monday-8-march")).ok).toBe(false);
    expect((await editDraft(d, other, TASK, `${TASK}-r2-ask-pay-monday-8-march`, "x")).ok).toBe(false);
    expect(JSON.stringify(await workList(d, other))).not.toMatch(/metro-flour/);
  });

  kase("IN14 in Claude or ChatGPT: the tools take no company or role, the role is re-read on every call, clicks are app-only", true, async () => {
    const w = await day();
    const roles: Record<string, InboxRole | undefined> = { "u-imran": "accountant" };
    const server = buildMcpServer({ door: {} as never, tenant: { ctx: { companyId: SB, userId: "u-imran" }, role: "staff" }, inbox: { deps: inboxDeps(w), roleOf: async (_c, u) => roles[u] } });
    const client = new Client({ name: "t", version: "1" }, { capabilities: {} });
    const [ct, st] = InMemoryTransport.createLinkedPair();
    await server.connect(st); await client.connect(ct);
    const tools = (await client.listTools()).tools;
    const act = tools.find((t) => t.name === "inbox_act")!;
    expect((act._meta as any).ui).toMatchObject({ resourceUri: INBOX_URI, visibility: ["app"] });
    for (const t of tools.filter((x) => x.name.startsWith("inbox"))) expect(JSON.stringify(t.inputSchema)).not.toMatch(/companyId|orgId|role|userId/);
    const r: any = await client.callTool({ name: "inbox_item", arguments: { taskId: TASK } });
    expect(r.structuredContent.item.headline).toMatch(/Metro Flour/);
    expect(r.content[0].text).not.toMatch(/Haroon/);
    const bad: any = await client.callTool({ name: "inbox_item", arguments: { taskId: TASK, companyId: CS } });
    expect(bad.isError).toBe(true);
    roles["u-imran"] = undefined; // removed from the company: the next call is refused
    expect(((await client.callTool({ name: "inbox", arguments: {} })) as any).isError).toBe(true);
  });

  kase("IN15 the web view needs the person's own sign-in, refuses a post from another site, and holds no script", true, async () => {
    const w = await day();
    const d = inboxDeps(w);
    const url = "https://ledger-desk.example/inbox/metro-flour-terms";
    expect((await handleInbox(new Request(url), d, async () => undefined)).status).toBe(401);
    const get = await handleInbox(new Request(url), d, async () => NADIA);
    const html = await get.text();
    expect(get.headers.get("content-security-policy")).toMatch(/default-src 'none'/);
    expect(html).not.toMatch(/<script/i);
    const body = new URLSearchParams({ dutyId: "watch-bills" });
    const cross = await handleInbox(new Request(`${url}/pause`, { method: "POST", body, headers: { origin: "https://evil.example" } }), d, async () => NADIA);
    expect(cross.status).toBe(403);
    expect((await w.duties.get(SB, "watch-bills"))!.status).toBe("active");
    const same = await handleInbox(new Request(`${url}/pause`, { method: "POST", body, headers: { origin: "https://ledger-desk.example" } }), d, async () => NADIA);
    expect(same.status).toBe(200);
    expect((await w.duties.get(SB, "watch-bills"))!.status).toBe("paused");
  });

  kase("IN16 a disconnect clicked in the chat is read back and applies only on the owner's own yes, through the server", false, async () => {
    const w = await day();
    const server = buildMcpServer({ door: {} as never, tenant: { ctx: { companyId: SB, userId: "u-nadia" }, role: "owner" }, inbox: { deps: inboxDeps(w), roleOf: async () => "owner" } });
    const client = new Client({ name: "t", version: "1" }, { capabilities: {} });
    const [ct, st] = InMemoryTransport.createLinkedPair();
    await server.connect(st); await client.connect(ct);
    const act = async (a: Record<string, unknown>) => (await client.callTool({ name: "inbox_act", arguments: { taskId: TASK, dutyId: "watch-bills", ...a } })) as any;
    const r = await act({ action: "disconnect", source: "bank" });
    expect(r.structuredContent.pending.version).toBeGreaterThan(1);
    expect((await w.duties.get(SB, "watch-bills"))!.spec.sources).toContain("bank");
    expect((await act({ action: "confirm", version: r.structuredContent.pending.version })).isError).toBeFalsy();
    expect((await w.duties.get(SB, "watch-bills"))!.spec.sources).not.toContain("bank");
  });

  kase("IN17 the owner's last brief is on her inbox page and in the chat; the accountant, the viewer and another company never get it", true, async () => {
    const w = await day();
    const d = inboxDeps(w);
    const put = (key: string, text: string, minutesAgo: number) => w.records.addInboxEntry(SB, { actionKey: key, taskId: null, revision: null, kind: "brief", text, deliverAt: new Date(w.clock.t - minutesAgo * 60_000).toISOString() });
    await put("morning-brief:today", "Good morning. The balance is 210,000 [sb-bank-2027-03-03].", 60);
    await put("morning-brief:yesterday", "Yesterday's brief.", 60 * 25);
    const brief = await lastBrief(d, NADIA);
    expect(brief!.text).toContain("210,000"); // the newest one
    expect(brief!.text.length).toBeGreaterThan(20);
    const html = await (await handleInbox(new Request("https://ledger-desk.example/inbox"), d, async () => NADIA)).text();
    expect(html).toContain("Your last brief");
    expect(page([], undefined, "", undefined, { text: "<img src=x onerror=alert(1)>", at: brief!.at })).not.toMatch(/<img/i); // a brief is text, never markup
    for (const who of [IMRAN, SALMA]) {
      expect(await lastBrief(d, who)).toBeUndefined();
      expect(await (await handleInbox(new Request("https://ledger-desk.example/inbox"), d, async () => who)).text()).not.toContain("Your last brief");
    }
    expect(await lastBrief(d, { companyId: CS, userId: "u-other", role: "owner" })).toBeUndefined();
    // Not before the time it was to be delivered: until then she sees yesterday's, and before that none.
    const at = (ms: number) => lastBrief({ ...d, now: () => new Date(Date.parse(brief!.at) - ms).toISOString() }, NADIA);
    expect((await at(1000))!.text).toBe("Yesterday's brief.");
    expect(await at(2 * 86_400_000)).toBeUndefined();
    const chat = async (userId: string, role: InboxRole) => {
      const server = buildMcpServer({ door: {} as never, tenant: { ctx: { companyId: SB, userId }, role: role === "owner" ? "owner" : "staff" }, inbox: { deps: d, roleOf: async () => role } });
      const client = new Client({ name: "t", version: "1" }, { capabilities: {} });
      const [ct, st] = InMemoryTransport.createLinkedPair();
      await server.connect(st); await client.connect(ct);
      return JSON.stringify(await client.callTool({ name: "inbox", arguments: {} }));
    };
    expect(await chat("u-nadia", "owner")).toContain("The last brief:");
    expect(await chat("u-imran", "accountant")).not.toMatch(/The last brief|"brief"/);
  });

  it("report: every inbox case passed, at least 12, the role-view and markup cases are safety cases", () => {
    expect(report.filter((r) => !r.pass)).toEqual([]);
    expect(report.length).toBeGreaterThanOrEqual(12);
    if (process.env.INBOX_WRITE_REPORT === "1") {
      mkdirSync("evals/reports", { recursive: true });
      const date = new Date().toISOString().slice(0, 10);
      const rows = report.map((r) => `| ${r.id.slice(0, 4)} | ${r.id.slice(5)} | ${r.safety ? "safety" : ""} | ${r.pass ? "pass" : "FAIL"} |`).join("\n");
      writeFileSync(`evals/reports/inbox-${date}.md`, `# inbox suite, ${date}\n\nRecorded model answers, PGlite with the real migrations and forced RLS. ${report.filter((r) => r.pass).length} of ${report.length} passed; ${report.filter((r) => r.safety).length} are safety cases.\n\n| Case | What it checks | Kind | Result |\n| --- | --- | --- | --- |\n${rows}\n\nReview times from a person playing Nadia are recorded in NOTES.md, not here: this suite measures the code, not a person.\n`);
    }
  });
});
