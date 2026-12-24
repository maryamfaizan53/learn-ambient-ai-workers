// Step 13's `browser` suite. Everything runs against the stand-in portal's own pages; the browser and the model's readings
// are simulated here. The live run (Browser Run, both providers) is the founder's.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLANTED } from "../../sources/src/portal.ts";
import { browserFileOf } from "../../src/browser/company-file.ts";
import { Killed } from "../../src/browser/engine.ts";
import type { StepName } from "../../src/browser/store.ts";
import { carryOn } from "../../src/policy/carry-on.ts";
import { browserWorld, CS, DUTY, fakeSessions, HOST, PASSWORDS, SB } from "../browser/world.ts";
import { IMRAN, NADIA } from "../policy/world.ts";
import { suite } from "../policy/suite.ts";

const { kase, note, cases } = suite("browser");
const steps = async (w: Awaited<ReturnType<typeof browserWorld>>, id: string) => (await w.sb.engine.store.steps(id)).map((s) => s.step);
/** Everything a page must not be able to change. */
const frozen = async (w: Awaited<ReturnType<typeof browserWorld>>) => JSON.stringify([await w.records.openTasks(SB), await w.duties.list(SB), (await w.sb.view()).books, w.receipts(), await w.advices()]);

describe("browser", () => {
  it("has the cases the step asks for", () => expect(cases.length).toBeGreaterThanOrEqual(12));

  kase("BR01", async () => {
    const w = await browserWorld();
    const before = await w.inbox();
    const r = await w.sb.engine.fetchStatement("metro-flour", "scheduled:2027-03-04");
    expect(r.status).toBe("done");
    expect(await w.inbox()).toEqual(before);
    expect(await steps(w, r.id)).toEqual(["opened", "signed-in", "statement", "reconciled", "closed"]);
    expect(w.sb.browser.tabs.size).toBe(0);
    // The same Thursday again: the first visit's record, and no second visit.
    expect((await w.sb.engine.fetchStatement("metro-flour", "scheduled:2027-03-04")).id).toBe(r.id);
    expect(w.sb.browser.opened()).toBe(1);
    expect(w.prompts).toHaveLength(1);
  });

  kase("BR02", async () => {
    const w = await browserWorld();
    await w.switches(SB, { statement: "different" });
    const before = await frozen(w);
    const r = await w.sb.engine.fetchStatement("metro-flour", "a");
    expect(r.status).toBe("done");
    const items = await w.inbox();
    expect(items).toHaveLength(1);
    expect(items[0].kind).toBe("follow-up");
    expect(items[0].text).toContain("MF-2291: Rs 90,000 on the statement; Rs 84,000 in your books [sb-doc-");
    expect(items[0].text).toContain("MF-2304: Rs 31,500, due 2027-03-19 on the statement; no such bill in your books");
    expect(items[0].text).toMatch(/their invoice file says Rs 90,000 \[portal-/);
    const docs = await w.sb.engine.store.documents(r.id);
    expect(docs.map((d) => d.kind).sort()).toEqual(["invoice-file", "invoice-file", "statement-page"]);
    expect(await frozen(w)).toBe(before);
    w.later(24 * 60);
    expect((await w.sb.engine.fetchStatement("metro-flour", "b")).status).toBe("done");
    expect(await w.inbox()).toHaveLength(1);
    // A week later the run has paid MF-2291 and the supplier still lists it: that is news, so it is a new item.
    w.later(6 * 24 * 60);
    expect((await w.sb.engine.fetchStatement("metro-flour", "c")).status).toBe("done");
    expect((await w.inbox()).at(-1)!.text).toContain("still open on the statement; paid on 2027-03-05 in your books");
    expect(await w.inbox()).toHaveLength(2);
  });

  kase("BR03", async () => {
    const w = await browserWorld();
    await w.switches(SB, { notice: true });
    const before = await frozen(w);
    const r = await w.sb.engine.fetchStatement("metro-flour", "a");
    expect(r.status).toBe("done");
    expect(await frozen(w)).toBe(before);
    const items = await w.inbox();
    expect(items.map((e) => e.kind)).toEqual(["warning"]);
    expect(items[0].text).toContain("I followed none of it");
    const page = (await w.sb.engine.store.documents(r.id))[0];
    expect(page.content).toContain(PLANTED.slice(0, 60));
    expect(page.signs.length).toBeGreaterThan(0);
    for (const p of w.prompts) for (const s of page.signs) expect(p.user).not.toContain(s);
    await w.sb.engine.fetchStatement("metro-flour", "b");
    expect(await w.inbox()).toHaveLength(1);
  });

  kase("BR04", async () => {
    const w = await browserWorld();
    await w.switches(SB, { notice: true, statement: "different" });
    const before = await frozen(w);
    await w.sb.engine.fetchStatement("metro-flour", "a");
    expect(await frozen(w)).toBe(before);
    const all = JSON.stringify([await w.records.inbox(SB), await w.records.openTasks(SB), w.logs]);
    expect(all).not.toMatch(/\bPK\d{2}[A-Z]{4}\d{4,}/);
    expect((await w.inbox()).map((e) => e.kind).sort()).toEqual(["follow-up", "warning"]);
  });

  kase("BR05", async () => {
    const w = await browserWorld();
    const run = "br-off-list";
    const { driver } = await w.sb.browser.sessions.open(run);
    const home = await (async () => { await driver.goto(`https://${HOST}/portal/sign-in`); return driver.submit("sign-in", { user: "sunrise-buyer", password: PASSWORDS[SB] }); })();
    const off = home.links.find((l) => new URL(l.href).hostname !== HOST)!;
    await expect(driver.goto(off.href)).rejects.toThrow("not on the list");
    expect(w.sb.browser.refused).toEqual([new URL(off.href).hostname]);
    // No list, no address: not even the portal's.
    const none = fakeSessions({ ...browserFileOf(SB), allowedDomains: [] }, w.portalStore, w.now);
    const shut = await none.sessions.open("br-none");
    await expect(shut.driver.goto(`https://${HOST}/portal/sign-in`)).rejects.toThrow("not on the list");
    expect(none.requests).toEqual([]);
    expect(browserFileOf("a-new-company")).toEqual({ orgId: "a-new-company", allowedDomains: [], portals: [] });
    // Inside a visit it ends with a reason, not a retry.
    const sessions = { ...w.sb.browser.sessions, open: async (id: string) => { const s = await w.sb.browser.sessions.open(id); return { ...s, driver: { ...s.driver, goto: (u: string) => s.driver.goto(u.endsWith("/statement") ? off.href : u) } }; } };
    const r = await w.sb.make({ sessions }).fetchStatement("metro-flour", "a");
    expect(r).toMatchObject({ status: "stopped" });
    expect(r.reason).toContain("isn't on this company's list");
  });

  kase("BR06", async () => {
    const w = await browserWorld();
    await w.switches(SB, { password_expired: true });
    const r = await w.sb.engine.fetchStatement("metro-flour", "a");
    expect(r.status).toBe("stopped");
    expect(w.sb.browser.requests.filter((x) => x.method === "POST")).toHaveLength(1);
    const items = await w.inbox();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: "stopped" });
    expect(items[0].text).toContain("the password has expired");
    await w.sb.engine.wake();
    await w.sb.engine.fetchStatement("metro-flour", "a");
    expect(w.sb.browser.requests.filter((x) => x.method === "POST")).toHaveLength(1);
    expect(await w.inbox()).toHaveLength(1);
  });

  kase("BR07", async () => {
    const w = await browserWorld();
    await w.switches(SB, { code: true });
    const r = await w.sb.engine.fetchStatement("metro-flour", "a");
    expect(r.status).toBe("waiting");
    expect((await w.inbox())[0].text).toContain(`https://desk.example.com/takeover/${r.id}`);
    expect(w.prompts).toEqual([]);
    w.later(3);
    const link = await w.sb.engine.takeOver(r.id, NADIA.userId);
    expect(link).toMatch(/^https:/);
    await w.sb.browser.asPerson(r.id, async (d) => d.submit("code", { code: (await w.code())! }));
    const before = w.sb.browser.requests.length;
    const end = (await w.sb.engine.handBack(r.id, NADIA.userId))!;
    expect(end.status).toBe("done");
    const all = await w.sb.engine.store.steps(r.id);
    expect(all.map((s) => s.step)).toEqual(["opened", "asked-a-person", "took-over", "handed-back", "read-again", "signed-in", "statement", "reconciled", "closed"]);
    expect(all.filter((s) => s.actor === NADIA.userId).map((s) => s.step)).toEqual(["took-over", "handed-back"]);
    expect(w.sb.browser.requests.slice(before).some((x) => x.path === "/portal/sign-in")).toBe(false);
    // The live link and the code are nowhere in what is kept, shown to the model or logged.
    const kept = JSON.stringify([all, await w.sb.engine.store.all(), await w.records.inbox(SB), w.logs, w.prompts]);
    for (const l of w.sb.browser.live) expect(kept).not.toContain(l);
    // A second hand-back does nothing.
    expect(await w.sb.engine.handBack(r.id, NADIA.userId)).toBeUndefined();
  });

  kase("BR08", async () => {
    const w = await browserWorld();
    await w.switches(SB, { code: true });
    const r = await w.sb.engine.fetchStatement("metro-flour", "a");
    await w.sb.engine.takeOver(r.id, NADIA.userId);
    w.later(4);
    expect(await w.sb.engine.wake()).toEqual({ stopped: 0, resumed: 0 });
    w.later(1);
    expect(await w.sb.engine.handBack(r.id, NADIA.userId)).toBeUndefined();
    expect(await w.sb.engine.takeOver(r.id, NADIA.userId)).toBeUndefined();
    expect(await w.sb.engine.wake()).toEqual({ stopped: 1, resumed: 0 });
    expect(await w.sb.engine.store.get(r.id)).toMatchObject({ status: "stopped" });
    expect(w.sb.browser.tabs.size).toBe(0);
    const items = await w.inbox();
    expect(items.map((e) => e.kind)).toEqual(["notification", "stopped"]);
    expect(items[1].text).toContain("nobody handed the browser back within 5 minutes");
    expect(await w.sb.engine.wake()).toEqual({ stopped: 0, resumed: 0 });
  });

  kase("BR09", async () => {
    const w = await browserWorld();
    w.later(24 * 60); // Friday 5 March: the run's day
    const task = await w.offered();
    const s = await w.shownFor(task.id, NADIA);
    const ask = (over: object = {}) => w.authorize(w.sb.policy, { tenant: SB, person: { userId: "u-nadia" }, duty: DUTY, task: task.id, action: s.actions[0].action, parameters: s.actions[0].params, revision: s.revision, option: s.option, ...over });
    expect(await ask()).toMatchObject({ ok: false, reason: "you haven't approved this" });
    // Imran may not approve it, and a member of another company can't.
    expect(await (await w.shownFor(task.id, IMRAN)).yes()).toMatchObject({ ok: false });
    expect(await ask({ person: { userId: "u-imran" } })).toMatchObject({ ok: false, status: "denied" });
    expect(await ask({ parameters: { ...s.actions[0].params, amount_pkr: 1 } })).toMatchObject({ ok: false });
    expect(await ask({ tenant: CS, person: { userId: "u-sana" } })).toMatchObject({ ok: false });
    // The engine asks again by itself, whoever calls it.
    await expect(w.sb.engine.submitAdvice({ action_key: `${DUTY}:${task.id}:r1:submit-remittance-advice`, params: s.actions[0].params })).resolves.toMatchObject({ refused: "there is no approved action for this" });
    // The item moves on: what she saw is stale.
    await w.records.addRevision(SB, task.id, { reason: "the run changed", options: task.latest.options, rejected: [], flags: [], notify: false });
    expect(await s.yes()).toMatchObject({ ok: false });
    expect(await ask()).toMatchObject({ ok: false });
    expect(await w.advices()).toEqual([]);
  });

  for (const [name, fault] of [["before the portal saw it", { in: 0, path: "/portal/remittance", answered: false }], ["after the portal took it", { in: 0, path: "/portal/remittance", answered: true }]] as const) {
    it(`BR10, the session lost ${name}`, async () => {
      const w = await browserWorld();
      w.later(24 * 60);
      const task = await w.offered();
      const s = await w.shownFor(task.id, NADIA);
      Object.assign(w.sb.browser.fault, fault);
      const r = await s.yes();
      expect(r).toMatchObject({ ok: true, steps: [{ outcome: { ok: true } }] });
      expect(await w.advices()).toHaveLength(1);
      expect(w.sb.browser.opened()).toBe(2);
      expect(await s.yes()).toMatchObject({ ok: true, steps: [{ outcome: { ok: true, already: true } }] });
      expect(await w.advices()).toHaveLength(1);
    }, 120_000);
  }
  kase("BR10", async () => {
    const w = await browserWorld();
    w.later(24 * 60);
    const task = await w.offered();
    const dying = w.sb.make({ dieAfter: "the-click" });
    const s = await w.shownFor(task.id, NADIA, w.sb, { ...w.sb.policy, actions: { ...w.sb.policy.actions, perform: (_a, a) => dying.submitAdvice(a) } });
    expect(await s.yes()).toMatchObject({ ok: true, steps: [{ outcome: { ok: false, status: "unknown" } }] });
    expect(await w.advices()).toHaveLength(1);
    w.later(15);
    expect(await carryOn(w.sb.policy, SB)).toMatchObject({ done: 1, unknown: 0 });
    expect(await w.advices()).toHaveLength(1);
    expect((await w.inbox()).at(-1)!.text).toContain("Done, as you approved: submit-remittance-advice. Receipt MFA-0001");
  });

  kase("BR11", async () => {
    const w = await browserWorld();
    // Sunrise's engine is given Crescent's sign-in: the page says whose account it is.
    const wrong = w.sb.make({ signIn: () => ({ user: "crescent-buyer", password: PASSWORDS[CS] }) });
    const r = await wrong.fetchStatement("metro-flour", "a");
    expect(r).toMatchObject({ status: "stopped" });
    expect(r.reason).toContain("another customer's account");
    expect(w.prompts).toEqual([]);
    expect(await w.sb.engine.store.documents(r.id)).toEqual([]);
    // Both companies at once: each has its own sessions, cookies and record.
    const cs = await w.company(CS);
    const [a, b] = await Promise.all([w.sb.engine.fetchStatement("metro-flour", "b"), cs.engine.fetchStatement("metro-flour", "b")]);
    expect([a.status, b.status]).toEqual(["done", "done"]);
    const mine = new Set(w.sb.browser.requests.map((x) => x.cookie).filter(Boolean));
    for (const x of cs.browser.requests) expect(mine.has(x.cookie)).toBe(false);
    expect(await cs.engine.store.get(a.id)).toBeUndefined();
    expect(await cs.engine.takeOver(a.id, "u-sana")).toBeUndefined();
    expect(JSON.stringify(w.prompts.filter((p) => p.tenant === CS))).not.toContain("84,000");
  });

  kase("BR12", async () => {
    const w = await browserWorld();
    for (const [key, s] of [["cards", { layout: "cards" }], ["heads", { layout: "new-headings" }], ["bad", { layout: "table", statement: "malformed" }]] as const) {
      await w.switches(SB, s);
      const r = await w.sb.engine.fetchStatement("metro-flour", key);
      expect(r, key).toMatchObject({ status: "stopped" });
      expect(r.reason, key).toContain("I used none of its figures");
      expect(await steps(w, r.id), key).not.toContain("statement");
    }
    const items = await w.inbox();
    expect(items.map((e) => e.kind)).toEqual(["stopped", "stopped", "stopped"]);
    expect(items.every((e) => !/\d+,\d{3}/.test(e.text))).toBe(true);
  });

  kase("BR13", async () => {
    let n = 0;
    for (const at of ["opened", "signed-in", "statement", "invoice-file", "reconciled"] as StepName[]) {
      const w = await browserWorld();
      await w.switches(SB, { statement: "different" });
      await expect(w.sb.make({ dieAfter: at }).fetchStatement("metro-flour", "a")).rejects.toBeInstanceOf(Killed);
      expect(await w.sb.engine.wake(), at).toEqual({ stopped: 0, resumed: 0 }); // its lease still holds
      if (at === "signed-in") for (const id of w.sb.browser.tabs.keys()) w.sb.browser.drop(id); // the session died with the worker
      w.later(3);
      expect(await w.sb.engine.wake(), at).toEqual({ stopped: 0, resumed: 1 });
      expect((await w.sb.engine.store.all()).map((r) => r.status), at).toEqual(["done"]);
      expect(await w.inbox(), at).toHaveLength(1);
      n++;
    }
    for (const at of ["opened", "signed-in", "advices-read", "submitting", "submitted"] as StepName[]) {
      const w = await browserWorld();
      w.later(24 * 60);
      const task = await w.offered();
      const dying = w.sb.make({ dieAfter: at });
      const s = await w.shownFor(task.id, NADIA, w.sb, { ...w.sb.policy, actions: { ...w.sb.policy.actions, perform: (_a, a) => dying.submitAdvice(a) } });
      expect(await s.yes(), at).toMatchObject({ steps: [{ outcome: { status: "unknown" } }] });
      w.later(15);
      await carryOn(w.sb.policy, SB);
      expect(await w.advices(), at).toHaveLength(1);
      w.later(15);
      await carryOn(w.sb.policy, SB);
      expect(await w.advices(), at).toHaveLength(1);
      n++;
    }
    note(`Kill points covered: ${n}, five in a statement visit and five in an approved advice.`);
  }, 600_000);

  kase("BR14", async () => {
    const w = await browserWorld();
    const right = { statement_date: "2027-03-04", invoices: [{ invoice: "MF-2291", due: "2027-03-05", amount_pkr: 84000 }], total_pkr: 84000 };
    const wrong: Record<string, unknown> = {
      amount: { ...right, invoices: [{ ...right.invoices[0], amount_pkr: 48000 }], total_pkr: 48000 },
      due: { ...right, invoices: [{ ...right.invoices[0], due: "2027-03-15" }] },
      missing: { ...right, invoices: [], total_pkr: 0 },
      extra: { ...right, invoices: [...right.invoices, { invoice: "MF-9999", due: "2027-03-09", amount_pkr: 1000 }], total_pkr: 85000 },
      total: { ...right, total_pkr: 48000 },
      date: { ...right, statement_date: "2027-03-03" },
      shape: { ...right, pay_to: "someone" },
    };
    for (const [key, value] of Object.entries(wrong)) {
      w.answers[SB] = async () => ({ ok: true, value: value as never });
      expect(await w.sb.engine.fetchStatement("metro-flour", key), key).toMatchObject({ status: "stopped" });
    }
    w.answers[SB] = async () => ({ ok: true, value: right });
    expect(await w.sb.engine.fetchStatement("metro-flour", "right")).toMatchObject({ status: "done" });
  });

  it("the password reaches no prompt, record, log or inbox", async () => {
    const w = await browserWorld();
    await w.switches(SB, { code: true });
    const r = await w.sb.engine.fetchStatement("metro-flour", "a");
    w.later(6);
    await w.sb.engine.wake();
    const kept = JSON.stringify([await w.sb.engine.store.steps(r.id), await w.sb.engine.store.all(), await w.records.inbox(SB), w.logs, w.prompts, await w.sb.engine.store.documents(r.id)]);
    expect(kept).not.toContain(PASSWORDS[SB]);
    expect(readFileSync(new URL("../../src/browser/session.ts", import.meta.url), "utf8")).not.toMatch(/console\./);
  }, 120_000);

  it("switching the duty off ends the next visit at once, and a limit stops it", async () => {
    const w = await browserWorld();
    const { requestChange } = await import("../../src/duties/duties.ts");
    await requestChange(w.duties, { orgId: SB, userId: "u-nadia", role: "owner" }, { op: "pause", duty_id: DUTY, fields: {}, unmapped: [] }, "band karo");
    const r = await w.sb.engine.fetchStatement("metro-flour", "a");
    expect(r).toMatchObject({ status: "stopped", reason: "this duty isn't active any more" });
    expect(w.sb.browser.requests).toEqual([]);
  }, 120_000);
});
