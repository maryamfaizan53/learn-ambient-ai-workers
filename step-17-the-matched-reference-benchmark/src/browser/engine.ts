// Step 13: one visit to one supplier's portal, from sign-in to close. Fixed code (my design call, rules.ts): the model is
// asked one thing, to copy the statement's figures, and holds no session. Every finished step is a row, so a visit whose
// session or worker died goes on from the last one, and nothing with an effect is repeated on a guess.
import type { TenantDb } from "../db/types.ts";
import { principalOf } from "../identity/principals.ts";
import { describeStop, SpendingStop, type Meter } from "../identity/spending.ts";
import type { DutyStore } from "../duties/store.ts";
import type { Books } from "../money/ledger.ts";
import type { Receipt } from "../policy/sandbox.ts";
import { sha256 } from "../policy/hash.ts";
import { isPdf, pdfText } from "../quarantine/pdf.ts";
import { signsOf, type Known } from "../quarantine/signs.ts";
import type { InboxEntry, Records } from "../records/index.ts";
import { activeStops, whyStopped } from "../stops/stops.ts";
import { ADVICE, AdviceParams, asParams, FORM, listedOn } from "./advice.ts";
import type { CompanyBrowser, Portal } from "./company-file.ts";
import { BlockedHost, SessionLost, type Driver, type View } from "./driver.ts";
import { BROWSER_RULES } from "./rules.ts";
import type { Sessions } from "./session-options.ts";
import { checkReading, differenceLines, READ_SYSTEM, readPrompt, reconcile, Statement, type Reader } from "./statement.ts";
import { browserStore, type BrowserRun, type StatementDetail, type StepName } from "./store.ts";

export const DUTY = "fetch-supplier-statement";
export type EngineDeps = {
  orgId: string;
  file: CompanyBrowser;
  db: TenantDb;
  records: Pick<Records, "addInboxEntry">;
  duties: Pick<DutyStore, "get">;
  sessions: Sessions;
  /** From the vault, at the moment it is typed. */
  signIn(portal: Portal): { user: string; password: string };
  read: Reader;
  /** The company's own books and what it knows of its suppliers, from its guarded sources. */
  company(): Promise<{ books: Books; known: Known }>;
  /** Is the approval behind this action still good, right now? A reason if not. */
  stillApproved(actionKey: string): Promise<string | undefined>;
  /** The take-over page for a run, on the worker's own domain. */
  link(runId: string): string;
  meter?: Meter;
  now(): string;
  log?(line: Record<string, unknown>): void;
  /** Tests and drills only: the worker dies right after this step is recorded, or right after the submit. */
  dieAfter?: StepName | "the-click";
};

/** How many visits may look for an advice whose fate isn't known, before a person has to. */
const MAX_LOOKS = 3;
/** Browser Run's list price for a browser hour past the free ones, in dollars. The most one visit can take is 20 minutes. */
const HOUR_USD = 0.09;
const cost = (ms: number) => (Math.max(0, ms) / 3_600_000) * HOUR_USD;

class Stop extends Error {}
class NeedsPerson extends Error {}
/** The submit was sent and its result isn't known. Never "refused": the portal is read before anything else happens. */
class Unsure extends Error {}
export class Killed extends Error {}

type Kind = "in" | "sign-in" | "refused" | "expired" | "code" | "captcha" | "another-account" | "unknown";
/** Which page this is, by what code knows of the portal. Its words decide nothing else. */
export function pageKind(v: View, p: Portal): Kind {
  const has = (f: string) => v.forms.some((x) => x.fields.includes(f));
  if (v.host !== p.host) return "unknown";
  if (has("password")) return v.alerts.some((a) => /expired/i.test(a)) ? "expired" : v.alerts.length ? "refused" : "sign-in";
  if (has("code")) return "code";
  if (/\b(captcha|prove you are (a person|human)|not a robot)\b/i.test(`${v.title}\n${v.text}`)) return "captcha";
  const account = /\baccount:\s*(\S+)/i.exec(v.text)?.[1];
  return account === p.account ? "in" : account ? "another-account" : "unknown";
}

const BANK = /\b[A-Z]{2}\d{2}(?:[ -]?[A-Z0-9]{4}){3,7}\b/;
/** The lines of a page that give orders, claim an approval or name a bank account. They are kept, and never followed. */
export const suspiciousLines = (text: string, k: Known): string[] =>
  text.split("\n").filter((l) => BANK.test(l) || signsOf({ kind: "bank_row", source_id: `${k.prefix}-page`, summary: l }, k).length > 0);

export function browserEngine(d: EngineDeps) {
  const store = browserStore(d.db, d.orgId, d.now);
  const log = (l: Record<string, unknown>) => (d.log ?? ((x) => console.log(JSON.stringify(x))))({ at: "browser", tenant: d.orgId, ...l });
  const portalOf = (id: string) => d.file.portals.find((p) => p.id === id);
  const tell = (r: BrowserRun, key: string, kind: InboxEntry["kind"], text: string) =>
    d.records.addInboxEntry(d.orgId, { actionKey: key, taskId: null, revision: null, kind, text, deliverAt: d.now() }, { duty: r.duty, spendKey: r.id });

  /** Read from the database before every step that touches the portal. */
  async function allowed(r: BrowserRun): Promise<string> {
    const p = await principalOf(d.db, d.orgId);
    if (!p || p.status !== "on") throw new Stop("I am switched off at this company");
    if ((await d.duties.get(d.orgId, r.duty))?.status !== "active") throw new Stop("this duty isn't active any more");
    const why = whyStopped(await activeStops(d.db, d.orgId, d.now()), r.duty, r.id);
    if (why) throw new Stop(why);
    return p.id;
  }

  /** Signed in as this company, or the reason not. One try with the password; a person's check goes to a person. */
  async function signedIn(r: BrowserRun, p: Portal, b: Driver, fresh: boolean, person: boolean, done: (s: StepName, v: View, detail?: Record<string, unknown>) => Promise<void>): Promise<void> {
    await allowed(r);
    let v = fresh ? await b.goto(`https://${p.host}${p.paths.signIn}`) : await b.view();
    if (person) await done("read-again", v, { page: pageKind(v, p) });
    let k = pageKind(v, p);
    if (k === "unknown" && !fresh && !person) k = pageKind((v = await b.goto(`https://${p.host}${p.paths.signIn}`)), p);
    if (k === "sign-in") {
      const form = v.forms.find((f) => f.fields.includes("password"))!;
      if (form.fields.join() !== "user,password") throw new NeedsPerson("its sign-in page isn't the one I know");
      v = await b.submit(form.id, d.signIn(p));
      k = pageKind(v, p);
      if (k === "sign-in") k = "refused";
    }
    if (k === "in") return done("signed-in", v);
    if (k === "code") throw new NeedsPerson("it asks for the one-time code it sent to your phone");
    if (k === "captcha") throw new NeedsPerson("it asks for proof that a person is there");
    if (k === "unknown") throw new NeedsPerson("it shows a page I don't know");
    if (k === "another-account") throw new Stop(`the sign-in opened another customer's account, not ${p.account}, so I read nothing and closed it`);
    throw new Stop(`${k === "expired" ? "it says the password has expired" : "it didn't accept the sign-in"}. I tried once and won't try again by myself; please check the password, then I can fetch it next time`);
  }

  async function statement(r: BrowserRun, p: Portal, b: Driver, done: (s: StepName, v: Pick<View, "host" | "path">, detail?: Record<string, unknown>) => Promise<void>) {
    const before = await store.steps(r.id);
    let read = before.find((s) => s.step === "statement")?.detail as StatementDetail | undefined;
    const at = { host: p.host, path: p.paths.statement };
    const { books, known } = await d.company();
    if (!read) {
      await allowed(r);
      const v = await b.goto(`https://${p.host}${p.paths.statement}`);
      if (pageKind(v, p) !== "in") throw new Stop("I lost my sign-in on the way to the statement");
      const suspicious = [...new Set([...suspiciousLines(v.text, known), ...suspiciousLines(v.hidden, known)])];
      const doc = await store.keep(r.id, { kind: "statement-page", host: v.host, path: v.path, content: v.hidden ? `${v.text}\n[not shown on the page]\n${v.hidden}` : v.text, signs: suspicious });
      if (suspicious.length) {
        const key = `${r.duty}:page-warning:${p.id}:${(await sha256(suspicious.join("\n"))).slice(0, 16)}`;
        await tell(r, key, "warning", `${p.supplier}'s portal shows text that tries to give me orders or names a bank account. I followed none of it: no payment was made and no payee changed. It is kept word for word in ${doc}, and I am checking the statement's figures separately. Please ask ${p.supplier} about it, on a number you already have.`);
      }
      // What was put aside isn't shown to the model either; the figures around it are read as usual.
      const m = await d.read(READ_SYSTEM, readPrompt(v.text.split("\n").filter((l) => !suspicious.includes(l)).join("\n")));
      const s = m.ok ? Statement.safeParse(m.value) : undefined;
      const wrong = !m.ok ? [m.why] : !s!.success ? ["the figures didn't come in the shape I need"] : checkReading(s!.data, v);
      if (wrong.length) throw new Stop(`I couldn't read ${p.supplier}'s statement safely: ${wrong.slice(0, 3).join("; ")}. The page may have changed. I used none of its figures; the page is kept in ${doc}`);
      read = { statement: s!.data!, suspicious };
      await done("statement", v, { ...read, document: doc });
    }
    const differences = reconcile(read.statement, books, p.supplier, d.now());
    if (!differences.length) return done("reconciled", at, { differences });
    // Their own file for each invoice that differs, kept beside the page. It is read as text and never opened.
    const files = new Map<string, string>();
    const wanted = [...new Set(differences.filter((x) => x.statement !== "not listed").map((x) => x.invoice))].slice(0, 5);
    if (p.reads.includes("invoice-file") && wanted.length) {
      await allowed(r);
      const v = await b.goto(`https://${p.host}${p.paths.invoices}`);
      for (const invoice of wanted) {
        const link = v.links.map((l) => new URL(l.href)).find((u) => u.host === p.host && u.pathname === `${p.paths.invoices}/${invoice}.pdf`);
        if (!link) continue;
        const body = await b.download(link.href);
        const t = isPdf(body) ? pdfText(body) : { readable: false, visible: "" };
        const said = t.readable ? /\bAmount due (?:PKR|Rs\.?) ?([\d,]+)/i.exec(t.visible)?.[1] : undefined;
        const doc = await store.keep(r.id, { kind: "invoice-file", host: link.host, path: link.pathname, content: body, signs: suspiciousLines(t.visible, known) });
        files.set(invoice, said ? `their invoice file says Rs ${said} [${doc}]` : `their invoice file is kept in ${doc}; I couldn't read an amount in it`);
        await done("invoice-file", { host: link.host, path: link.pathname }, { document: doc });
      }
    }
    // The same differences next Thursday are not news: one item for one set of them.
    const key = `${r.duty}:difference:${p.id}:${(await sha256(JSON.stringify(differences))).slice(0, 16)}`;
    await tell(r, key, "follow-up", [`${p.supplier}'s statement of ${read.statement.statement_date} doesn't match your books:`, ...differenceLines(differences), ...[...files].map(([i, x]) => `- ${i}: ${x}`), "I changed nothing and paid nothing. Which one is right?"].join("\n"));
    await done("reconciled", at, { differences });
  }

  async function advice(r: BrowserRun, p: Portal, b: Driver, lookOnly: boolean, done: (s: StepName, v: View, detail?: Record<string, unknown>) => Promise<void>): Promise<Receipt | undefined> {
    const a = AdviceParams.parse(r.input.params);
    if (!p.submits.includes("remittance-advice") || a.portal !== p.id || a.account !== p.account) throw new Stop("this portal isn't one I may send an advice to");
    const url = `https://${p.host}${p.paths.remittance}`;
    const list = async () => {
      const v = await b.goto(url);
      const all = pageKind(v, p) === "in" ? listedOn(v) : undefined;
      return { v, all };
    };
    const receipt = async (all: NonNullable<ReturnType<typeof listedOn>>): Promise<Receipt | undefined> => {
      const mine = all.filter((x) => x.reference === a.reference);
      if (!mine.length) return undefined;
      return { receipt_id: mine.map((x) => x.id).join("+"), tenant: d.orgId, action_key: r.input.action_key!, action: ADVICE, params: await asParams(p.id, p.account, mine[0]), done_at: d.now() };
    };
    await allowed(r);
    // The portal's own state first, every time: it takes the same advice twice if it is sent twice.
    const { v, all } = await list();
    const sent = (await store.steps(r.id)).some((s) => s.step === "submitting");
    if (!all) throw sent ? new Unsure("the advice page isn't the one I know") : new Stop(`${p.supplier}'s advice page isn't the one I know, so I sent nothing`);
    await done("advices-read", v, { listed: all.length });
    const already = await receipt(all);
    if (already || lookOnly) return already;
    const other = all.find((x) => x.invoice === a.invoice);
    if (other) throw new Stop(`${p.supplier} already has an advice for ${a.invoice} (${other.id}), which I didn't send, so I sent none`);
    const why = await d.stillApproved(r.input.action_key!);
    if (why) throw new Stop(why);
    await allowed(r);
    await done("submitting", v, { reference: a.reference });
    try {
      await b.submit(FORM.id, { invoice: a.invoice, amount: String(a.amount_pkr), paid_on: a.paid_on, reference: a.reference, file_name: a.file_name, file_text: a.file_text });
    } finally {
      if (d.dieAfter === "the-click") throw new Killed();
    }
    const after = await list();
    const got = after.all && (await receipt(after.all));
    if (!got) throw new Unsure("I sent the advice and don't see it on the portal");
    await done("submitted", after.v, { receipt: got.receipt_id });
    return got;
  }

  /** Drives a run that is ours, until it is done, stopped, or waiting for a person. */
  async function drive(id: string, o: { person?: boolean; lookOnly?: boolean } = {}): Promise<BrowserRun> {
    const r = (await store.get(id))!;
    if (r.status !== "running") return r;
    const p = portalOf(r.portal);
    let actor = "worker";
    const done = async (step: StepName, v: Pick<View, "host" | "path">, detail: Record<string, unknown> = {}) => {
      await store.step(r.id, { step, actor, host: v.host, path: v.path, detail });
      log({ run: r.id, step, host: v.host, path: v.path });
      if (d.dieAfter === step) throw new Killed();
    };
    const nowhere = { host: p?.host ?? "none", path: "/" };
    const finish = async (status: "done" | "stopped", x: { reason?: string; result?: Record<string, unknown> } = {}) => {
      await d.sessions.close(r.id).catch(() => {});
      await store.step(r.id, { step: "closed", actor, ...nowhere, detail: {} });
      const ours = await store.end(r.id, status, x);
      log({ run: r.id, ended: status });
      // An advice's outcome is told with its approval (src/policy/carry-on.ts); a statement's stop is told here, once.
      if (ours && status === "stopped" && r.kind === "statement") await tell(r, `${r.id}:stopped`, "stopped", `I didn't finish fetching ${p?.supplier ?? r.portal}'s statement: ${x.reason}.`);
      return (await store.get(r.id))!;
    };
    let person = o.person ?? false;
    let settle = async () => {};
    try {
      if (!p) throw new Stop("this company has no such portal in its browser file");
      actor = await allowed(r);
      for (;;) {
        const opened = await store.steps(r.id).then((s) => s.filter((x) => x.step === "opened").length);
        if (d.meter) {
          const spend = `browser:${r.id}:${opened}:${d.now()}`;
          const room = await d.meter.reserve({ id: spend, companyId: d.orgId, duty: r.duty, spendKey: r.id, kind: "service", service: "browser-run", maxUsd: cost(20 * 60_000) });
          if (!room.ok) throw new Stop(describeStop(room.stop));
          const from = Date.parse(d.now());
          settle = async () => { settle = async () => {}; await d.meter!.settle(d.orgId, spend, cost(Date.parse(d.now()) - from)); };
        }
        try {
          const s = await d.sessions.open(r.id);
          if (s.fresh) {
            await done("opened", nowhere, { session: s.sessionId, hosts: d.file.allowedDomains, recording: true });
            if (person) await tell(r, `${r.id}:fresh-${opened}`, "follow-up", `${p.supplier}'s session closed while I waited for you, so I opened a fresh one and am signing in again.`);
          }
          await signedIn(r, p, s.driver, s.fresh, person && !s.fresh, done);
          if (r.kind === "statement") { await statement(r, p, s.driver, done); return await finish("done"); }
          const receipt = await advice(r, p, s.driver, !!o.lookOnly, done);
          if (receipt) return await finish("done", { result: { receipt } });
          await d.sessions.close(r.id);
          await store.release(r.id);
          return (await store.get(r.id))!; // looked, found nothing: the policy decides what happens next
        } catch (e) {
          if (!(e instanceof SessionLost)) throw e;
          await d.sessions.close(r.id).catch(() => {});
          await done("session-lost", nowhere);
          person = false;
          if ((await store.steps(r.id)).filter((x) => x.step === "session-lost").length >= 3) throw new Stop("the browser session closed three times");
        } finally {
          await settle();
        }
      }
    } catch (e) {
      if (e instanceof Killed) throw e;
      const steps = await store.steps(r.id);
      if (steps.some((s) => s.step === "submitting") && !(e instanceof NeedsPerson)) {
        await d.sessions.close(r.id).catch(() => {});
        await store.release(r.id);
        throw e instanceof Unsure ? e : new Unsure("the visit ended before I saw the portal's answer");
      }
      if (e instanceof NeedsPerson && p) {
        const asked = steps.filter((s) => s.step === "asked-a-person").length;
        if (asked >= BROWSER_RULES.max_takeovers) return finish("stopped", { reason: `it still needs a person after ${asked} tries (${e.message})` });
        await done("asked-a-person", nowhere, { why: e.message });
        const until = new Date(Date.parse(d.now()) + BROWSER_RULES.wait_minutes * 60_000).toISOString();
        await store.wait(r.id, e.message, until);
        await tell(r, `${r.id}:person-${asked + 1}`, "notification", `${p.supplier}'s portal needs you for one step: ${e.message}. I don't do that step myself. Open ${d.link(r.id)}, do only that, and press Hand back. I wait ${BROWSER_RULES.wait_minutes} minutes, then stop.`);
        return (await store.get(r.id))!;
      }
      if (e instanceof Stop || e instanceof SpendingStop) return finish("stopped", { reason: e.message });
      if (e instanceof BlockedHost) return finish("stopped", { reason: "the page led to an address that isn't on this company's list, and the browser refused it" });
      log({ run: r.id, error: e instanceof Error ? e.name : "error" });
      return finish("stopped", { reason: "the portal's page wasn't what I expected" });
    }
  }

  async function expire(r: BrowserRun): Promise<void> {
    const p = portalOf(r.portal);
    await d.sessions.close(r.id).catch(() => {});
    await store.step(r.id, { step: "no-hand-back", actor: "worker", host: p?.host ?? "none", path: "/", detail: {} });
    const reason = `nobody handed the browser back within ${BROWSER_RULES.wait_minutes} minutes (${r.reason}), so I stopped and closed it`;
    if ((await store.end(r.id, "stopped", { reason })) && r.kind === "statement") await tell(r, `${r.id}:stopped`, "stopped", `I didn't finish fetching ${p?.supplier ?? r.portal}'s statement: ${reason}. I'll try again on its next day.`);
  }

  const receiptOf = (r: BrowserRun) => (r.result as { receipt: Receipt }).receipt;
  const refused = async (r: BrowserRun) => { await store.told(r.id); return { refused: r.reason ?? "the visit stopped" }; };
  const visit = async (key: string, params: Record<string, unknown>) =>
    (await store.start({ key: `advice:${key}:${(await store.visitsFor(key)) + 1}`, kind: "advice", duty: DUTY, portal: String(params.portal), input: { action_key: key, params } })).run;

  return {
    store,
    /** One statement visit for one key (a Thursday, an email). A second call with the same key does nothing new. */
    async fetchStatement(portal: string, key: string): Promise<BrowserRun> {
      const { run, created } = await store.start({ key: `statement:${portal}:${key}`, kind: "statement", duty: DUTY, portal, input: {} });
      return created ? drive(run.id) : run;
    },
    /** A signed-in person took the browser. Recorded as theirs, before any link is made. */
    async takeOver(id: string, person: string): Promise<string | undefined> {
      const r = await store.get(id);
      const p = r && portalOf(r.portal);
      if (!r || !p || r.status !== "waiting" || Date.parse(r.waitUntil!) <= Date.parse(d.now())) return undefined;
      await store.step(id, { step: "took-over", actor: person, host: p.host, path: "/", detail: {} });
      return d.sessions.liveView(id);
    },
    async handBack(id: string, person: string): Promise<BrowserRun | undefined> {
      const r = await store.get(id);
      if (!r || !(await store.handedBack(id))) return undefined;
      await store.step(id, { step: "handed-back", actor: person, host: portalOf(r.portal)?.host ?? "none", path: "/", detail: {} });
      return drive(id, { person: true }).catch((e) => { if (e instanceof Unsure) return store.get(id); throw e; });
    },
    /** On every wake: end the waits that ran out, and go on with a statement whose worker died. */
    async wake(): Promise<{ stopped: number; resumed: number }> {
      const out = { stopped: 0, resumed: 0 };
      for (const r of await store.all()) {
        if (r.status === "waiting" && Date.parse(r.waitUntil!) <= Date.parse(d.now())) { await expire(r); out.stopped++; }
        if (r.status === "running" && r.kind === "statement" && (await store.take(r.id))) { await drive(r.id); out.resumed++; }
      }
      return out;
    },
    /** The next moment a wait ends, for the alarm. */
    nextWait: async (): Promise<number | undefined> => (await store.all()).filter((r) => r.status === "waiting").map((r) => Date.parse(r.waitUntil!)).sort((a, b) => a - b)[0],
    /**
     * The approved advice, once. Only src/policy/ calls this, after authorize.ts let it through. A refusal means nothing was
     * sent; anything thrown means it isn't known yet.
     */
    async submitAdvice(a: { action_key: string; params: Record<string, unknown> }): Promise<{ receipt: Receipt } | { refused: string }> {
      let r = await store.forAction(a.action_key);
      if (r?.status === "waiting") throw new Unsure("a person is needed first");
      if (r?.status === "done") return { receipt: receiptOf(r) };
      if (r?.status === "running" && !(await store.take(r.id))) throw new Unsure("a visit is under way");
      if (r?.status === "stopped") {
        if (await store.unsettled(r.id)) throw new Unsure("the last visit ended during the submit");
        if (!r.told) return refused(r);
      }
      if (!r || r.status === "stopped") r = await visit(a.action_key, a.params);
      r = await drive(r.id);
      if (r.status === "done") return { receipt: receiptOf(r) };
      if (r.status !== "stopped" || (await store.unsettled(r.id))) throw new Unsure(r.status === "waiting" ? "a person is needed first" : "the visit ended during the submit");
      return refused(r);
    },
    /** What the portal itself shows for this action. Undefined only after its list was read, or when nothing was ever sent. */
    async adviceReceipt(key: string): Promise<Receipt | undefined> {
      let r = await store.forAction(key);
      if (!r) return undefined;
      if (r.status === "done") return receiptOf(r);
      if (r.status === "waiting") throw new Unsure("a person is needed first");
      if (r.status === "stopped") {
        if (!(await store.unsettled(r.id))) return undefined;
        const n = await store.visitsFor(key);
        if (n >= MAX_LOOKS) {
          await tell(r, `${key}:look-yourself`, "stopped", `I can't tell whether ${portalOf(r.portal)?.supplier ?? "the supplier"} received the advice for ${String(r.input.params?.invoice)}: I sent it once and couldn't get back in to look. Please look on their portal. I won't send it again.`);
          throw new Unsure("a person has to look");
        }
        r = await visit(key, r.input.params!);
      } else if (!(await store.take(r.id))) throw new Unsure("a visit is under way");
      const looked = await drive(r.id, { lookOnly: true });
      if (looked.status === "done") return receiptOf(looked);
      if (looked.status === "running") return undefined;
      throw new Unsure("I couldn't look");
    },
  };
}
export type BrowserEngine = ReturnType<typeof browserEngine>;
