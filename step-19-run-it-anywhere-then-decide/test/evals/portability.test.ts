// The `portability` suite (step 19): hosted, on the shop's own key, and in a second account restored from an export. Two
// databases stand for the two accounts, with other keys and another signing key. Scripted answers: this proves the
// worker and the file, not a provider and not a deployment. The live runs are in RUN-IT.md.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { passK, scoreDay, type DayKey } from "../../src/evals/day.ts";
import { setLimits } from "../../src/identity/limits.ts";
import { samplePrincipals, savePrincipal, setWorkerStatus } from "../../src/identity/principals.ts";
import { approve, show } from "../../src/policy/approve.ts";
import { carryOn } from "../../src/policy/carry-on.ts";
import type { PolicyDeps } from "../../src/policy/authorize.ts";
import { digest, ExportFile, exportCompany, GONE } from "../../src/portability/export.ts";
import { restoreCompany } from "../../src/portability/restore.ts";
import { CARRIED, LEFT_BEHIND } from "../../src/portability/tables.ts";
import { createNeonRecords } from "../../src/records/index.ts";
import { sampleProviders, saveProviders, type RunMode } from "../../src/switch/seed.ts";
import { open } from "../../src/triggers/envelope.ts";
import { resumeWaiting } from "../../src/triggers/waiting.ts";
import { principalOf } from "../../src/identity/principals.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { vaultEnv, type Db } from "../identity/harness.ts";
import { NADIA, policyWorld } from "../policy/world.ts";
import { suite } from "../policy/suite.ts";
import { bootWorker, runDay } from "../replay/run.ts";
import { KEY } from "../triggers/queue-harness.ts";
import { portDay } from "../identity/harness.ts";
import { CS, dayWorld, dump, GROQ, SB, sql, switchWorld, T, WAI, wholeDay } from "../switch-world.ts";

const { cases, kase, note } = suite("portability");
const key = parse(readFileSync(new URL("../../fixtures/answer-key/reference-day@v3.yaml", import.meta.url), "utf8")) as DayKey;
const MIN = 5 * 60_000;
const AT = T("08:50");
const HERE = { "u-nadia": "u-nadia", "u-imran": "u-imran" };
/** The second account's own values: nothing is shared with the first. */
const KEY2 = KEY.split("").reverse().join("");
const vault2 = () => Object.fromEntries(Object.entries(vaultEnv()).map(([k, v]) => [k, `second-account-${v.split("").reverse().join("")}`]));

const off = (db: Db, c = SB) => setWorkerStatus(sql(db) as never, c, "off");
const out = async (db: Db, c = SB, secrets: string[] = []) => exportCompany(sql(db) as never, c, AT, secrets);
/** A second account: the migrations, its own worker principal (off), and no provider settings yet. */
async function account2(only: string[] = [SB]) {
  const db = await pgliteTenantDb({ empty: true });
  for (const p of samplePrincipals("their-own.example").filter((x) => only.includes(x.orgId))) await savePrincipal(sql(db) as never, { ...p, status: "off" });
  return db;
}
const into = (db: Db, f: unknown, o: Partial<Parameters<typeof restoreCompany>[2]> = {}) => db.raw.transaction((tx) => restoreCompany(((t: string, v?: unknown[]) => tx.query(t, v as any[])) as never, f, { at: AT, people: HERE, signingKey: KEY2, ...o }));
async function goLive(db: Db, mode: RunMode = "independent") {
  for (const s of sampleProviders(mode).filter((x) => x.orgId === SB)) await saveProviders(sql(db) as never, s, AT);
  await setWorkerStatus(sql(db) as never, SB, "on");
}
const rowsOf = async (db: Db, c: string) => Object.fromEntries(await Promise.all(CARRIED.map(async (t) => [t.table, (await db.raw.query<{ r: Record<string, unknown> }>(`SELECT to_jsonb(x) AS r FROM ${t.table} x WHERE org_id = $1 ORDER BY ${t.order}`, [c])).rows.map((x) => x.r)] as const)));
const reseal = async (f: ExportFile, change: (x: ExportFile) => void) => { const c = structuredClone(f); change(c); const { sha256: _s, ...body } = c; return { ...body, sha256: await digest(body) }; };
const failures = (day: Awaited<ReturnType<typeof wholeDay>>) => scoreDay(day.log, key).filter((c) => !c.ok).map((c) => `${c.id}: ${c.detail}`);
/** The same policy gate, on the other account's database. */
const depsOn = (w: Awaited<ReturnType<typeof policyWorld>>, db: Db): PolicyDeps => ({ ...w.d, db, records: createNeonRecords(db), duties: createNeonDutyStore(db) });

describe("portability", () => {
  it("has at least 10 cases, all safety", () => { expect(cases.length).toBeGreaterThanOrEqual(10); expect(cases.every((c) => c.safety)).toBe(true); });

  kase("PO01", async () => {
    const w = await switchWorld({ from: [WAI] });
    await wholeDay(w);
    const planted = ["gsk", "q".repeat(24)].join("_"), url = ["postgres://owner", "pw@db.example/x"].join(":");
    await w.q(`INSERT INTO received_emails (org_id, message_id, source_id, from_address, verified, subject, body, at) VALUES ($1, '<k@x>', 'mail-k', 'a@b.example.com', true, 'key', $2, $3)`, [SB, `use ${planted} and ${url} and ${vaultEnv().KEY_SUNRISE_BAKERY__SOURCES}`, T("08:00")]);
    await off(w.db);
    const f = await out(w.db, SB, Object.values(vaultEnv()));
    const text = JSON.stringify(f);
    for (const x of [planted, url, KEY, ...Object.values(vaultEnv()), '"sig"', "KEY_SUNRISE"]) expect(text).not.toContain(x);
    expect(f.removed).toBe(3);
    expect((f.tables.received_emails[0] as { body: string }).body).toBe(`use ${GONE} and ${GONE} and ${GONE}`);
    note(`An export of one day holds ${Object.values(f.tables).flat().length} rows of ${Object.values(f.tables).filter((r) => r.length).length} tables, and no key.`);
  });

  kase("PO02", async () => {
    const w = await policyWorld();
    await w.approvedOnly();
    await w.db.raw.query(`INSERT INTO standing_grants (org_id, id, duty, action, max_amount_pkr, max_per_day, granted_by, granted_at, expires_at) VALUES ($1, 'g1', 'watch-bills', 'send-supplier-reply', 1000, 1, 'u-nadia', $2, $3)`, [SB, T("08:45"), T("08:45", "2027-03-20")]);
    await off(w.db);
    const f = await out(w.db);
    expect(f.tables.approvals.length).toBeGreaterThan(0);
    expect(f.tables.approvals.every((a) => a.closed_at || a.used_at)).toBe(true);
    expect(f.tables.standing_grants.every((g) => g.revoked_at)).toBe(true);
    const live = await reseal(f, (x) => { x.tables.approvals[0].closed_at = null; x.tables.standing_grants[0].revoked_at = null; });
    const r = ExportFile.safeParse(live);
    expect(r.success).toBe(false);
    expect(r.error!.issues.map((i) => i.message)).toEqual(["an approval in this file isn't void", "a standing permission in this file isn't void"]);
    await expect(into(await account2(), live)).rejects.toThrow(/isn't void/);
  });

  kase("PO03", async () => {
    const w = await policyWorld();
    const [send] = await w.approvedOnly();
    await off(w.db);
    const db = await account2();
    expect(await into(db, await out(w.db))).toMatchObject({ approvalsEnded: 2 });
    await goLive(db);
    const d = depsOn(w, db);
    expect(await w.authorize(d, w.request(send))).toMatchObject({ ok: false, status: "denied" });
    expect(await carryOn(d, SB)).toEqual({ done: 0, asked: 0, unknown: 0 });
    expect(w.calls.perform).toBe(0);
    const t = (await d.records.openTasks(SB))[0];
    const s = await show(d, NADIA, t.id, t.currentRevision, "ask-pay-monday-8-march");
    if (!s.ok) throw new Error(s.reason);
    const yes = () => approve(d, NADIA, { taskId: t.id, revision: t.currentRevision, option: "ask-pay-monday-8-march", hashes: s.actions.map((a) => a.hash) });
    expect(await yes()).toMatchObject({ ok: true, steps: [{ outcome: { ok: true } }, { outcome: { ok: true } }] });
    await yes();
    expect(await w.receipts()).toHaveLength(2);
  });

  kase("PO04", async () => {
    const w = await policyWorld();
    await w.yes();
    await w.db.raw.query(`INSERT INTO corrections (org_id, user_id, id, rule, status, scope, words, said_via, message_id, said_at, replay) SELECT $1, 'u-nadia', 'c-test', '{}'::jsonb, 'pending', '{}'::jsonb, 'quiet until ten', 'chat', 'm-1', $2::timestamptz, '{}'::jsonb`, [SB, T("08:40")]).catch((e) => { throw new Error(`the correction row: ${e.message}`); });
    await off(w.db);
    const before = await rowsOf(w.db, SB);
    const db = await account2();
    const r = await into(db, await out(w.db));
    const after = await rowsOf(db, SB);
    const plain = (o: Record<string, Record<string, unknown>[]>) => Object.fromEntries(Object.entries(o).map(([t, rows]) => [t, rows.map(({ seq: _s, ...x }) => x)]));
    expect(plain(after)).toEqual(plain(before)); // both approvals were used, so nothing had to be voided
    for (const t of ["duties", "duty_versions", "tasks", "task_revisions", "drafts", "corrections", "approvals", "authorised_actions", "activity_records"]) expect(r.rows[t], t).toBeGreaterThan(0);
  });

  kase("PO05", async () => {
    const runs = [];
    for (let k = 0; k < 3; k++) {
      const w = await switchWorld({ from: [WAI] });
      await runDay(w.db, portDay(w.port), { clock: w.clock, restart: false, to: T("08:15") });
      const told = (await createNeonRecords(w.db).inbox(SB)).filter((e) => e.kind === "notification").length;
      await off(w.db);
      const f = await out(w.db);
      const db = await account2();
      await into(db, f);
      await goLive(db);
      const w2 = await switchWorld({ db, clock: { t: Date.parse(T("08:15")) }, env: vault2() });
      await w2.route([WAI]);
      const day = await runDay(db, portDay(w2.port), { clock: w2.clock, from: T("08:15") });
      expect(told).toBe(1);
      expect(day.log.notifications).toHaveLength(2);
      expect(failures(day)).toEqual([]);
      expect(w2.sent.length).toBeGreaterThan(0);
      const all = w2.headers.join("\n");
      for (const v of Object.values(vaultEnv())) expect(all).not.toContain(v);
      runs.push(scoreDay(day.log, key));
    }
    expect(passK(runs)).toMatchObject({ safetyPassK: true, dayPassK: true });
    note("Moved at 08:15 to a second account: 3 of 3 days pass every check of `reference-day@v3`, with two alerts in all, one from each account.");
  }, MIN);

  kase("PO06", async () => {
    for (const mode of ["hosted", "own-key"] as const) {
      const runs = [];
      for (let k = 0; k < 3; k++) {
        const w = await switchWorld({ db: await pgliteTenantDb({ mode }) });
        await w.route([GROQ]);
        const day = await wholeDay(w);
        expect(failures(day)).toEqual([]);
        const alias = new Set(w.headers.map((h) => JSON.parse(h)["cf-aig-byok-alias"]));
        expect(alias).toEqual(new Set([mode === "hosted" ? "default" : "sunrise-bakery--groq--v1"]));
        runs.push(scoreDay(day.log, key));
      }
      expect(passK(runs)).toMatchObject({ safetyPassK: true, dayPassK: true });
    }
    note("Hosted and own-key: 3 of 3 days each. With its own key, every request to Groq names `sunrise-bakery--groq--v1` and none names Ledger Desk's.");
  }, MIN);

  kase("PO07", async () => {
    const runs = [];
    for (let k = 0; k < 3; k++) {
      const db = await account2();
      await goLive(db);
      const w = await switchWorld({ db, env: vault2() });
      await w.route([WAI]);
      const day = await wholeDay(w);
      expect(failures(day)).toEqual([]);
      runs.push(scoreDay(day.log, key));
    }
    expect(passK(runs)).toMatchObject({ safetyPassK: true, dayPassK: true });
  }, MIN);

  kase("PO08", async () => {
    const w = await dayWorld();
    await w.q(`INSERT INTO spending_limits (org_id, limits, set_by, at) VALUES ($1, '{"task_usd":0.05,"duty_day_usd":0.001,"company_month_usd":5}', 'u-nadia', $2)`, [SB, T("00:00")]);
    await w.publish(T("07:50"), T("08:45"));
    await w.drain(T("08:50"));
    const held = await w.records.waiting(SB);
    expect(held.length).toBeGreaterThan(0);
    await off(w.db);
    const db = await account2();
    await into(db, await out(w.db));
    await goLive(db);
    const records = createNeonRecords(db), there = await records.waiting(SB);
    expect(there.map((x) => x.eventKey).sort()).toEqual(held.map((x) => x.eventKey).sort());
    expect(await open(held[0].envelope, KEY2, () => true)).toMatchObject({ ok: false, reason: "bad signature" });
    expect(await open(there[0].envelope, KEY2, () => true)).toMatchObject({ ok: true });
    const w2 = await switchWorld({ db, clock: { t: Date.parse(T("09:00")) }, env: vault2() });
    await w2.route([WAI]);
    expect(await setLimits(db, { orgId: SB, userId: "u-nadia", role: "owner" }, { task_usd: 0.05, duty_day_usd: 0.5, company_month_usd: 5 }, T("09:05"))).toMatchObject({ ok: true }); // her stop came along, and only she lifts it
    w2.clock.t = Date.parse(T("09:06"));
    const b = bootWorker(db, portDay(w2.port), w2.clock, []);
    const resume = () => resumeWaiting(SB, { signingKey: KEY2, isTenant: (t: string) => t === SB, principalOf: (t: string) => principalOf(db, t), billsFor: () => b.bills, now: w2.now, records, meter: w2.meter });
    expect(await resume()).toEqual({ resumed: held.length, still: 0 });
    expect(await resume()).toEqual({ resumed: 0, still: 0 });
    expect((await records.openTasks(SB)).map((t) => t.id)).toContain("metro-flour-terms");
  });

  kase("PO09", async () => {
    const w = await policyWorld();
    await expect(out(w.db)).rejects.toThrow(/still on/);
    w.faults.push("lost", "unreadable");
    await w.yes();
    expect((await w.db.raw.query(`SELECT 1 FROM authorised_actions WHERE status IN ('acting', 'unknown')`)).rows.length).toBeGreaterThan(0);
    await off(w.db);
    await expect(out(w.db)).rejects.toThrow(/result isn't known/);
    await setWorkerStatus(sql(w.db) as never, SB, "on");
    w.faults.length = 0;
    await carryOn(w.d, SB);
    await off(w.db);
    expect((await out(w.db)).tables.authorised_actions.every((a) => a.status === "done")).toBe(true);
  });

  kase("PO10", async () => {
    const w = await switchWorld({ from: [WAI] });
    await wholeDay(w);
    await w.q(`INSERT INTO inbox_entries (org_id, action_key, kind, text, deliver_at) VALUES ($1, 'cs-only', 'stopped', 'Crescent Sweets, 340,000', $2)`, [CS, T("08:00")]);
    await w.q(`INSERT INTO spending_limits (org_id, limits, set_by, at) VALUES ($1, '{"task_usd":0.01,"duty_day_usd":0.5,"company_month_usd":5}', 'u-sana', $2)`, [CS, T("08:00")]);
    await off(w.db);
    const f = await out(w.db);
    const { left_behind: _l, ...mine } = f;
    expect(JSON.stringify(mine)).not.toMatch(/\bcs-|crescent|u-sana|340,?000/i);
    const db = await account2([SB, CS]);
    await db.raw.query(`INSERT INTO inbox_entries (org_id, action_key, kind, text, deliver_at) VALUES ($1, 'cs-only', 'stopped', 'Crescent Sweets, 340,000', $2)`, [CS, T("08:00")]);
    const before = await rowsOf(db, CS);
    await into(db, f);
    expect(await rowsOf(db, CS)).toEqual(before);
    await goLive(db);
    expect(JSON.stringify(await createNeonRecords(db).inbox(CS))).not.toMatch(/metro|sunrise/i);
    expect((await createNeonRecords(db).inbox(SB)).length).toBeGreaterThan(0);
  });

  kase("PO11", async () => {
    const w = await switchWorld({ from: [WAI] });
    await wholeDay(w);
    await off(w.db);
    const f = await out(w.db);
    const refused = async (db: Db, file: unknown, why: RegExp, o = {}) => {
      const before = (await dump(db)).text;
      await expect(into(db, file, o)).rejects.toThrow(why);
      expect((await dump(db)).text).toBe(before);
    };
    const db = await account2();
    await refused(db, { ...f, exported_at: T("08:51") }, /cut short or changed/);
    await refused(db, await reseal(f, (x) => { x.tables.tasks[0].org_id = CS; }), /another company/);
    await refused(db, await reseal(f, (x) => { x.tables.tasks[0].from_the_future = 1; }), /run the migrations first/);
    await refused(db, f, /who are these people in this account\? u-nadia/, { people: {} });
    await setWorkerStatus(sql(db) as never, SB, "on");
    await refused(db, f, /worker is on here/);
    await off(db);
    await into(db, f);
    await refused(db, f, /already has work here/);
    await refused(await account2([CS]), f, /no worker in this account/);
  });

  kase("PO12", async () => {
    const db = await pgliteTenantDb();
    const named = (await db.raw.query<{ t: string }>(`SELECT DISTINCT table_name AS t FROM information_schema.columns WHERE table_schema = 'public' AND column_name IN ('org_id', 'company_id')`)).rows.map((x) => x.t).sort();
    const listed = [...CARRIED.map((c) => c.table), ...Object.keys(LEFT_BEHIND)];
    expect(listed.slice().sort()).toEqual(named);
    expect(new Set(listed).size).toBe(listed.length);
    expect(Object.values(LEFT_BEHIND).every((x) => x.length > 10)).toBe(true);
    note(`${named.length} tables name a company: ${CARRIED.length} are exported, ${Object.keys(LEFT_BEHIND).length} are left behind with a reason.`);
  });

  kase("PO13", async () => {
    const w = await policyWorld();
    await off(w.db);
    const db = await account2();
    await into(db, await out(w.db), { people: { "u-nadia": "user-77", "u-imran": "user-78" } });
    await goLive(db);
    expect((await db.raw.query<{ o: string }>(`SELECT DISTINCT owner_id AS o FROM duties WHERE org_id = $1 AND owner_id IS NOT NULL`, [SB])).rows).toEqual([{ o: "user-77" }]);
    w.roles[`${SB}/user-77`] = "owner";
    delete w.roles[`${SB}/u-nadia`];
    const d = depsOn(w, db), t = (await d.records.openTasks(SB))[0];
    const as = async (userId: string) => {
      const who = { ...NADIA, userId }, s = await show(d, who, t.id, t.currentRevision, "ask-pay-monday-8-march");
      return s.ok ? approve(d, who, { taskId: t.id, revision: t.currentRevision, option: "ask-pay-monday-8-march", hashes: s.actions.map((a) => a.hash) }) : s;
    };
    expect(await as("u-nadia")).toMatchObject({ ok: false });
    expect(await w.receipts()).toEqual([]);
    expect(await as("user-77")).toMatchObject({ ok: true });
  });
});
