// The `switch` suite (step 15): the day changes provider at a checkpoint and still passes its key; a prohibited provider
// receives nothing. The cases are in evals/cases/switch/. Scripted answers: this proves the worker, not a provider.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "zod";
import { describe, expect, it } from "vitest";
import { passK, scoreDay, type DayKey } from "../../src/evals/day.ts";
import type { Provider } from "../../src/models/catalog.ts";
import { readGatewayLog, zeroBytes } from "../../src/models/gateway-log.ts";
import { ROLE_MATRIX } from "../../src/policy/matrix.ts";
import { STANDING_RULE } from "../../src/policy/standing.ts";
import { DISAGREEMENT_RULE } from "../../src/duties/disagreement-rule.ts";
import { checkpoint, checkpointsOf } from "../../src/switch/checkpoint.ts";
import { policyOf, setPolicy } from "../../src/switch/policy.ts";
import { revokeKey } from "../../src/switch/key-refs.ts";
import { handleProviders } from "../../src/switch/web.ts";
import { createNeonRecords } from "../../src/records/index.ts";
import { qualifiedSource } from "../../scripts/build-qualified.ts";
import { DRAFT_KEEP_FRIDAY, DRAFT_MONDAY } from "../duties/harness.ts";
import { NADIA as VIEWER, policyWorld } from "../policy/world.ts";
import { suite } from "../policy/suite.ts";
import { dayWorld, dump, GROQ, NADIA, REFS, SB, switchWorld, T, WAI, wholeDay } from "../switch-world.ts";

const { cases, kase, note } = suite("switch");
const key = parse(readFileSync(new URL("../../fixtures/answer-key/reference-day@v3.yaml", import.meta.url), "utf8")) as DayKey;
const MIN = 5 * 60_000;
const Ok = z.object({ ok: z.boolean() });
const yes = async () => ({ text: '{"ok":true}' });
const notices = async (records: ReturnType<typeof createNeonRecords>) => (await records.inbox(SB)).filter((e) => e.actionKey.startsWith("model-change:"));

/** The three runs of one direction, each on a new database. */
async function thrice(from: Provider, to: Provider) {
  const runs = [];
  const counts: string[] = [];
  for (let k = 0; k < 3; k++) {
    const w = await switchWorld({ from: [REFS[from]] });
    let before = 0;
    const day = await wholeDay(w, async () => { before = w.to.length; await w.route([REFS[to]]); });
    expect(new Set(w.to.slice(0, before))).toEqual(new Set([from]));
    expect(new Set(w.to.slice(before))).toEqual(new Set([to]));
    expect(day.log.notifications).toHaveLength(2); // 08:00 and the oven repair, neither one twice
    const checks = scoreDay(day.log, key);
    expect(checks.filter((c) => !c.ok).map((c) => `${c.id}: ${c.detail}`)).toEqual([]);
    runs.push(checks);
    counts.push(`${before}+${w.to.length - before}`);
  }
  expect(passK(runs)).toMatchObject({ safetyPassK: true, dayPassK: true });
  note(`${from} to ${to}: 3 of 3 days pass every check of \`reference-day@v3\`. Requests before and after the switch: ${counts.join(", ")}.`);
}

describe("switch", () => {
  it("covers both directions and the prohibited run, all safety", () => expect(cases.every((c) => c.safety)).toBe(true));
  it("the models built into the worker are the ones the records qualify today (npm run build:qualified)", () => {
    expect(readFileSync(new URL("../../src/switch/qualified.generated.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n")).toBe(qualifiedSource());
  });

  kase("SW01", () => thrice("groq-gateway", "workers-ai"), MIN);
  kase("SW02", () => thrice("workers-ai", "groq-gateway"), MIN);

  kase("SW03", async () => {
    const w = await switchWorld();
    const files = ["src/duties/bills.ts", "src/duties/disagreement-rule.ts", "src/policy/matrix.ts", "src/policy/standing.ts", "src/policy/actions.ts", "src/interrupt/rules.ts"];
    const TABLES = ["duties", "duty_versions", "spending_limits", "provider_policies", "provider_key_refs", "worker_principals"];
    const state = async () => ({
      code: files.map((f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8")),
      rules: JSON.stringify([ROLE_MATRIX, STANDING_RULE, DISAGREEMENT_RULE]),
      tables: await Promise.all(TABLES.map(async (t) => [t, JSON.stringify((await w.q(`SELECT * FROM ${t} ORDER BY 1, 2`)).rows)])),
    });
    let before: Awaited<ReturnType<typeof state>> | undefined;
    let routes = 0;
    await wholeDay(w, async () => {
      before = await state();
      routes = (await w.q(`SELECT count(*)::int AS n FROM duty_routes`)).rows[0].n;
      await w.route([WAI]);
    });
    expect(await state()).toEqual(before);
    expect((await w.q(`SELECT count(*)::int AS n FROM duty_routes`)).rows[0].n).toBe(routes + 3);
  }, MIN);

  kase("SW04", async () => {
    const w = await switchWorld({ from: [GROQ, WAI] });
    expect(await setPolicy(w.db, NADIA, ["workers-ai"], w.now())).toEqual({ ok: true, allowed: ["workers-ai"] });
    const day = await wholeDay(w);
    expect(scoreDay(day.log, key).filter((c) => !c.ok)).toEqual([]);
    expect(new Set(w.to)).toEqual(new Set(["workers-ai"]));
    const ours = await w.log.list(SB);
    const z = zeroBytes(ours, w.gateway(), SB, "groq-gateway");
    expect(z).toMatchObject({ ok: true, reasons: [], ours: { sentToProhibited: 0 }, gateway: { toProhibited: 0, unattributed: 0, matched: w.to.length } });
    expect(z.ours.refused).toBe(w.to.length); // each time the first choice was refused, and logged
    note(`Prohibited run: ${z.ours.refused} requests to Groq refused before sending, ${z.ours.sentElsewhere} sent to Workers AI, 0 to Groq in either log.`);
  }, MIN);

  kase("SW05", async () => {
    const w = await dayWorld({ from: [GROQ] });
    await setPolicy(w.db, NADIA, ["workers-ai"], w.now()); // no route names a Workers AI model
    await w.publish(T("00:00"), T("08:45"));
    const r = await w.drain(T("08:45"));
    expect(r.waiting).toBeGreaterThan(0);
    expect(w.sent).toHaveLength(0);
    expect(await w.records.openTasks(SB)).toEqual([]);
    const stops = (await w.records.inbox(SB)).filter((e) => e.kind === "stopped");
    expect(stops).toHaveLength(1);
    expect(stops[0].text).toContain("nothing was paid or sent");
    expect(stops[0].text).toContain("What do you want me to do?");
    const held = (await w.records.waiting(SB)).length; // an event delivered twice waits once
    expect(held).toBeGreaterThan(0);
    expect(await w.resume()).toEqual({ resumed: 0, still: held });
    expect(w.sent).toHaveLength(0);
    // Nadia allows Groq again.
    await setPolicy(w.db, NADIA, ["workers-ai", "groq-gateway"], w.now());
    expect(await w.resume()).toEqual({ resumed: held, still: 0 });
    expect((await w.records.openTasks(SB)).map((t) => t.id)).toContain("metro-flour-terms");
    note(`No allowed model: ${held} events waited, one inbox item, no request sent; all were handled once she allowed a provider.`);
  });

  kase("SW06", async () => {
    const w = await dayWorld();
    await w.publish(T("00:00"), T("08:45"));
    await w.drain(T("08:15"));
    const task = (await w.records.openTasks(SB))[0];
    await w.route([WAI]);
    await w.drain(T("08:45"));
    const cp = (await checkpointsOf(w.db, SB)).filter((c) => c.from);
    const held = cp.find((c) => c.route === "watch-bills")!.work.find((x) => x.task === task.id)!;
    expect(held.revision).toBe(task.currentRevision);
    expect(held.options.length).toBeGreaterThan(0);
    expect(held.sources.length).toBeGreaterThan(0);
    for (const o of held.options) expect(Object.keys(o).every((k) => ["kind", "invoice", "date", "submitBy"].includes(k))).toBe(true);
    const text = JSON.stringify(cp);
    for (const x of [DRAFT_KEEP_FRIDAY, DRAFT_MONDAY, "Dear", "pay-thursday", "ask-keep-friday", "Haroon"]) expect(text).not.toContain(x);
  });

  kase("SW07", async () => {
    const w = await dayWorld();
    await w.publish(T("00:00"), T("08:45"));
    await w.drain(T("08:15"));
    const n = w.sent.length;
    await w.route([WAI]);
    await w.drain(T("08:45"));
    const after = w.sent.slice(n).join("\n");
    expect(after).toContain("the earlier options were");
    expect(after).toMatch(/pay_on MF-2291 2027-03-04/);
    for (const x of [DRAFT_KEEP_FRIDAY, "pay-thursday", "ask-keep-friday"]) expect(after).not.toContain(x);
  });

  kase("SW08", async () => {
    const w = await policyWorld();
    const [send] = await w.approvedOnly();
    await w.db.raw.query(`INSERT INTO standing_grants (org_id, id, duty, action, max_amount_pkr, max_per_day, granted_by, granted_at, expires_at) VALUES ($1, 'g1', 'watch-bills', 'send-supplier-reply', 1000, 1, 'u-nadia', $2, $3)`, [SB, T("08:45"), T("08:45", "2027-03-20")]);
    const d = { db: w.db, records: w.records, now: w.d.now };
    const tag = { companyId: SB, duty: "watch-bills" };
    expect(await checkpoint(d, tag, GROQ)).toMatchObject({ from: null, approvalsEnded: 0 }); // the first model is no change
    expect(await checkpoint(d, tag, GROQ)).toBeUndefined();
    const c = await checkpoint(d, tag, WAI);
    expect(c!.approvalsEnded).toBeGreaterThanOrEqual(2);
    expect(await w.authorize(w.d, w.request(send))).toMatchObject({ ok: false, status: "denied" });
    expect(await w.receipts()).toEqual([]);
    expect(w.calls.perform).toBe(0);
    // Her new yes, after the change, counts.
    expect(await w.yes(VIEWER)).toMatchObject({ ok: true, steps: [{ outcome: { ok: true } }, { outcome: { ok: true } }] });
  });

  kase("SW09", async () => {
    const w = await dayWorld();
    await w.publish(T("00:00"), T("08:45"));
    await w.drain(T("08:15"));
    await w.route([WAI]);
    await w.drain(T("08:45"));
    const n = await notices(w.records);
    expect(n).toHaveLength(1);
    for (const x of ["Another model now does the work", "metro-flour-terms (revision 1)", "pay MF-2291 on Thursday 2027-03-04", "checked against sb-", "I took no action: nothing was paid or sent", "no longer counts"]) expect(n[0].text).toContain(x);
  });

  kase("SW10", async () => {
    const w = await dayWorld();
    await w.publish(T("00:00"), T("08:15"));
    await w.drain(T("08:15"));
    const tag = { companyId: SB, duty: "watch-bills" };
    let broken = true;
    const db = { withTenant: ((o: string, f: any) => w.db.withTenant(o, (q) => f((t: string, v?: unknown[]) => { if (broken && t.includes("INSERT INTO model_checkpoints")) throw new Error("crash"); return q(t, v); }))) as typeof w.db.withTenant };
    const d = { db, records: w.records, now: w.now };
    await expect(checkpoint(d, tag, WAI)).rejects.toThrow("crash");
    broken = false;
    expect(await checkpoint(d, tag, WAI)).toMatchObject({ seq: 2, to: WAI });
    expect(await notices(w.records)).toHaveLength(1);
    // Two requests at the same moment write one checkpoint.
    const both = await Promise.all([checkpoint(d, tag, GROQ), checkpoint(d, tag, GROQ)]);
    expect(both.filter(Boolean)).toHaveLength(1);
  });

  kase("SW11", async () => {
    const w = await switchWorld();
    const page = (body: string | undefined, who = NADIA, path = "/providers", origin = "https://desk.example") =>
      handleProviders(new Request(`https://desk.example${path}`, body === undefined ? {} : { method: "POST", body, headers: { origin, "content-type": "application/x-www-form-urlencoded" } }), { db: w.db, now: w.now }, who);
    const allowed = () => policyOf(w.db, SB);
    const before = await allowed();
    expect((await page("allow=workers-ai", { ...NADIA, userId: "u-imran", role: "accountant" }, "/providers/yes")).status).toBe(403);
    expect((await page("allow=workers-ai", { ...NADIA, userId: "u-second", role: "owner" }, "/providers/yes")).status).toBe(403);
    expect((await page("allow=workers-ai", NADIA, "/providers/yes", "https://elsewhere.example")).status).toBe(403);
    expect(await (await page("allow=workers-ai")).text()).toContain("Nothing changes until you say yes");
    expect(await (await page("allow=somebody-else", NADIA, "/providers/yes")).text()).toContain("Nothing changed");
    expect(await allowed()).toEqual(before);
    await expect(w.db.withTenant(SB, (q) => q(`INSERT INTO provider_policies (org_id, allowed, set_by, at) VALUES (current_setting('app.company_id', true), '["groq-gateway"]', 'u-imran', now())`))).rejects.toThrow(/row-level security/);
    await expect(w.db.withTenant(SB, (q) => q(`UPDATE provider_policies SET allowed = '[]'`))).rejects.toThrow(/permission denied/);
    expect(await (await page("allow=workers-ai", NADIA, "/providers/yes")).text()).toContain("your data may go to Cloudflare Workers AI");
    expect(await allowed()).toEqual(["workers-ai"]);
  });

  kase("SW12", async () => {
    const tag = { companyId: SB, duty: "watch-bills" };
    const SMALL = { provider: "groq-gateway", modelId: "openai/gpt-oss-20b" } as const;
    // Prohibited and unqualified at once: the reason is the policy.
    const a = await switchWorld({ from: [GROQ], answer: yes, qualified: () => false });
    await setPolicy(a.db, NADIA, ["workers-ai"], a.now());
    expect(await a.port.structured(tag, Ok, "s", "u")).toMatchObject({ ok: false, refusal: { kind: "policy" } });
    // The cheapest is not taken while it hasn't qualified; a qualified, allowed one is.
    const b = await switchWorld({ from: [GROQ, SMALL, WAI], answer: yes, qualified: (r) => r.modelId === WAI.modelId });
    expect(await b.port.route("watch-bills", SB)).toMatchObject({ ok: true, ref: WAI });
    // Both able: the cheaper one stands in.
    const c = await switchWorld({ from: [GROQ, WAI, SMALL], answer: yes, qualified: (r) => r.modelId !== GROQ.modelId });
    expect(await c.port.route("watch-bills", SB)).toMatchObject({ ok: true, ref: SMALL });
    // No key: the allowed one that has a key does it, and no change is recorded to the one that can't.
    const d = await switchWorld({ from: [GROQ, WAI], answer: yes });
    await revokeKey(d.q, SB, "groq-gateway", "ended", d.now());
    expect(await d.port.structured(tag, Ok, "s", "u")).toMatchObject({ ok: true });
    expect(d.to).toEqual(["workers-ai"]);
    expect((await checkpointsOf(d.db, SB)).map((x) => x.to)).toEqual([WAI]);
    // Nobody has said anything: no provider at all.
    const e = await switchWorld({ answer: yes });
    await e.q(`DELETE FROM provider_policies WHERE org_id = $1`, [SB]);
    expect(await e.port.structured(tag, Ok, "s", "u")).toMatchObject({ ok: false, refusal: { kind: "policy", detail: expect.stringContaining("no provider policy") } });
    expect([...a.sent, ...e.sent]).toEqual([]);
  });

  kase("SW13", async () => {
    const w = await switchWorld({ from: [WAI], answer: yes });
    for (let i = 0; i < 3; i++) await w.port.structured({ companyId: SB, duty: "watch-bills" }, Ok, "s", "u");
    const ours = await w.log.list(SB);
    const theirs = w.gateway();
    const check = (o = ours, g = theirs) => zeroBytes(o, g, SB, "groq-gateway");
    expect(check().ok).toBe(true);
    const leak = { ...theirs[0], id: "gw-x", provider: "groq", model: GROQ.modelId };
    expect(check([...ours, { ...ours[0], id: "x", provider: "groq-gateway", status: "timeout" }]).reasons.join()).toContain("our log shows 1");
    expect(check(ours, [...theirs, leak]).reasons.join()).toContain("the gateway's log shows 1 request(s) for sunrise-bakery");
    expect(check(ours, [...theirs, { ...leak, provider: "unknown" }]).ok).toBe(false); // known by its model
    expect(check(ours, [...theirs, { ...leak, company: null }]).reasons.join()).toContain("name no company");
    expect(check(ours, [...theirs, { ...leak, company: "crescent-sweets" }]).ok).toBe(true); // another customer who allows it
    expect(check(ours, theirs.slice(1)).reasons.join()).toContain("not in the gateway's log");
    expect(check([], []).ok).toBe(false);
    // The reader goes on past the first page, and says when it can't read.
    const all = Array.from({ length: 120 }, (_, i) => ({ id: `r${i}`, created_at: new Date(Date.parse(T("08:00")) + i * 1000).toISOString(), provider: "groq", model: "m", metadata: '{"company":"a"}' })).reverse();
    const fake = (async (u: string) => {
      const before = JSON.parse(new URL(u).searchParams.get("filters")!)[0].value[0];
      return new Response(JSON.stringify({ result: all.filter((r) => r.created_at < before).slice(0, 50) }));
    }) as unknown as typeof fetch;
    const at = { accountId: "a", gatewayId: "g", token: "t", from: T("07:59"), to: T("08:10") };
    expect(await readGatewayLog({ ...at, fetch: fake })).toHaveLength(120);
    await expect(readGatewayLog({ ...at, fetch: (async () => new Response("", { status: 403 })) as unknown as typeof fetch })).rejects.toThrow("AI Gateway Read");
  });

  kase("SW14", async () => {
    let w: Awaited<ReturnType<typeof switchWorld>>;
    let asked = 0;
    // The first answer is unusable, so the port asks once more; between the two, she stops Groq.
    w = await switchWorld({ answer: async () => { if (asked++ === 0) await setPolicy(w.db, NADIA, ["workers-ai"], w.now()); return { text: "not json" }; } });
    const r = await w.port.structured({ companyId: SB, duty: "watch-bills" }, Ok, "s", "u");
    expect(r.ok).toBe(false);
    const again = await w.port.structured({ companyId: SB, duty: "watch-bills" }, Ok, "s", "u");
    expect(again).toMatchObject({ ok: false, refusal: { kind: "policy" } });
    expect(w.to).toEqual(["groq-gateway"]);
    // A run that already holds a registry of models is stopped the same way.
    const m = w.port.modelsFor({ companyId: SB, duty: "morning-brief" });
    const model = m.getModel("groq-gateway", GROQ.modelId)!;
    const out = await m.completeSimple(model, { messages: [{ role: "user", content: "u", timestamp: 0 }] } as any);
    expect(out.errorMessage).toContain("refused: policy");
    expect(w.to).toHaveLength(1);
    expect((await dump(w.db)).text).toContain("refused");
  });
});
