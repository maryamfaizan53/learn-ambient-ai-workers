// Step 3: the model port, its two adapters, the outbound log and qualification, from recorded answers (no key, no network).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "zod";
import { createAssistantMessageEventStream } from "@earendil-works/pi-ai/utils/event-stream";
import { ANY_PROVIDER, createPort, type ModelRef } from "../../src/models/port.ts";
import { createMemoryOutboundLog, createNeonOutboundLog, type OutboundLog } from "../../src/models/outbound-log.ts";
import { Catalog, CATALOG } from "../../src/models/catalog.ts";
import { collect, judge, qualifiedBy, QualRule, QualSuite, scoreCase, toRecord, type RawRun } from "../../src/models/qualify.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

type Reply = { text?: string; toolCall?: { name: string; args: unknown }; error?: string; hang?: boolean; cutOff?: boolean; usage?: { input: number; output: number } };

/** A recorded-answer API: returns the next reply, or never answers (to test the timeout). Records what it was sent. */
function recordedApi(replies: Reply[], seen: { model: string; headers: Record<string, unknown>; maxTokens?: number }[] = []) {
  const stream = (model: any, _ctx: any, options: any = {}) => {
    seen.push({ model: model.id, headers: options.headers ?? {}, maxTokens: options.maxTokens });
    const out = createAssistantMessageEventStream();
    const r = replies.shift() ?? { text: "" };
    const usage = { input: r.usage?.input ?? 100, output: r.usage?.output ?? 20, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } };
    const base = { role: "assistant", api: model.api, provider: model.provider, model: model.id, usage, timestamp: Date.now() } as any;
    const finish = (msg: any) => { out.push(msg.stopReason === "error" || msg.stopReason === "aborted" ? { type: "error", reason: msg.stopReason, error: msg } : { type: "done", reason: msg.stopReason, message: msg }); out.end(msg); };
    if (r.hang) options.signal?.addEventListener("abort", () => finish({ ...base, content: [], stopReason: "aborted", errorMessage: "aborted" }));
    else if (r.error) queueMicrotask(() => finish({ ...base, content: [], stopReason: "error", errorMessage: r.error }));
    else queueMicrotask(() => finish({ ...base, content: [...(r.text ? [{ type: "text", text: r.text }] : []), ...(r.toolCall ? [{ type: "toolCall", id: "c1", name: r.toolCall.name, arguments: r.toolCall.args }] : [])], stopReason: r.cutOff ? "length" : r.toolCall ? "toolUse" : "stop" }));
    return out;
  };
  return { stream, streamSimple: stream } as any;
}

const config = { accountId: "acct", gatewayId: "gw", workersAiToken: "cf-token", gatewayToken: "gw-token" };
const groq: ModelRef = { provider: "groq-gateway", modelId: "openai/gpt-oss-120b" };
const wai: ModelRef = { provider: "workers-ai", modelId: "@cf/openai/gpt-oss-120b" };
const Bill = z.strictObject({ invoice: z.string(), amount_pkr: z.number().int() });
const tag = { companyId: "sunrise-bakery", duty: "watch-bills" };

function port(replies: Reply[], opts: { log?: OutboundLog; qualified?: boolean; timeoutMs?: number; seen?: any[] } = {}) {
  const api = recordedApi(replies, opts.seen);
  return createPort({ config, policy: ANY_PROVIDER, log: opts.log ?? createMemoryOutboundLog(), routes: { "watch-bills": groq, "morning-brief": wai }, isQualified: () => opts.qualified ?? true, api: { "groq-gateway": api, "workers-ai": api }, timeoutMs: opts.timeoutMs });
}

describe("the catalog", () => {
  it("pins exact IDs, dates every fact and labels claims documented", () => {
    for (const e of CATALOG) {
      expect(e.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(e.claims.label).toBe("documented");
    }
    expect(new Set(CATALOG.map((e) => e.provider))).toEqual(new Set(["workers-ai", "groq-gateway"]));
    expect(CATALOG.filter((e) => e.provider === "workers-ai").length).toBeGreaterThanOrEqual(2);
    expect(CATALOG.filter((e) => e.provider === "groq-gateway").length).toBeGreaterThanOrEqual(2);
  });
  it("refuses an alias and a duplicate", () => {
    const e = CATALOG[0];
    expect(Catalog.safeParse([{ ...e, model_id: "gpt-oss-latest" }]).success).toBe(false);
    expect(Catalog.safeParse([e, e]).success).toBe(false);
  });
});

describe("the port", () => {
  it("states an output limit in the body that leaves, in the field each provider reads", async () => {
    const bodies: any[] = [];
    const real = globalThis.fetch;
    globalThis.fetch = (async (u: any, i: any) => { bodies.push(await new Request(u, i).json()); return new Response("{}", { status: 400 }); }) as typeof fetch;
    try {
      const p = createPort({ config, policy: ANY_PROVIDER, log: createMemoryOutboundLog(), routes: {}, isQualified: () => true });
      await p.ask(tag, wai, "s", "u");
      await p.ask(tag, { provider: "workers-ai", modelId: "@cf/zai-org/glm-4.7-flash" }, "s", "u");
      await p.ask(tag, groq, "s", "u");
    } finally {
      globalThis.fetch = real;
    }
    expect(bodies.map((b) => b.max_tokens ?? b.max_completion_tokens)).toEqual([4096, 4096, 4096]);
    expect(bodies.slice(0, 2).every((b) => b.max_tokens === 4096)).toBe(true); // the field Workers AI documents
  });
  it("names an answer that was cut off, and never passes on what came back", async () => {
    const cut = { text: '{"invoice":"MF-2291","amount_pkr":84000}', cutOff: true, usage: { input: 200, output: 4096 } };
    expect(await port([cut]).structured(tag, Bill, "s", "u")).toMatchObject({ ok: false, refusal: { kind: "cut-off" } });
    expect(await port([cut]).ask(tag, wai, "s", "u")).toMatchObject({ ok: false, refusal: { kind: "cut-off", detail: "the answer was cut off at 4096 tokens" }, usage: { output: 4096 } });
  });
  it("never asks for more output than the cap, on either provider", async () => {
    const seen: any[] = [];
    const p = port([{ text: "{}" }, { text: "{}" }], { seen });
    await p.structured(tag, z.object({}), "s", "u");
    await p.structured({ ...tag, duty: "morning-brief" }, z.object({}), "s", "u");
    expect(seen).toHaveLength(2);
    for (const s of seen) expect(s.maxTokens).toBeLessThanOrEqual(4096);
  });
  it("returns a checked structured result", async () => {
    const r = await port([{ text: '{"invoice":"MF-2291","amount_pkr":84000}' }]).structured(tag, Bill, "s", "u");
    expect(r).toMatchObject({ ok: true, value: { invoice: "MF-2291", amount_pkr: 84000 } });
  });
  it("rejects a result that fails its schema with a typed refusal", async () => {
    const r = await port([{ text: '{"invoice":"MF-2291","amount_pkr":"84,000"}' }]).structured(tag, Bill, "s", "u");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.refusal).toMatchObject({ kind: "schema", raw: '{"invoice":"MF-2291","amount_pkr":"84,000"}' });
    const prose = await port([{ text: "The amount is 84,000." }]).structured(tag, Bill, "s", "u");
    expect(prose.ok || prose.refusal.kind).toBe("schema");
  });
  it("a duty whose route names an unqualified model refuses to run, and sends nothing", async () => {
    const log = createMemoryOutboundLog();
    const r = await port([{ text: "{}" }], { log, qualified: false }).structured(tag, Bill, "s", "u");
    expect(r.ok || r.refusal.kind).toBe("unqualified");
    expect(log.rows).toHaveLength(0);
  });
  it("a duty with no route, or a route outside the catalog, refuses", async () => {
    const p = createPort({ config, policy: ANY_PROVIDER, log: createMemoryOutboundLog(), routes: { x: { provider: "workers-ai", modelId: "@cf/not/listed" } }, isQualified: () => true });
    expect(await p.route("x", "sunrise-bakery")).toMatchObject({ ok: false, refusal: { kind: "not-in-catalog" } });
    expect(await p.route("nope", "sunrise-bakery")).toMatchObject({ ok: false, refusal: { kind: "unqualified" } });
  });
  it("runs the same duty on either provider by configuration only", async () => {
    const seen: any[] = [];
    const p = port([{ text: '{"invoice":"A","amount_pkr":1}' }, { text: '{"invoice":"A","amount_pkr":1}' }], { seen });
    await p.structured({ companyId: "c", duty: "watch-bills" }, Bill, "s", "u");
    await p.structured({ companyId: "c", duty: "morning-brief" }, Bill, "s", "u");
    expect(seen.map((s) => s.model)).toEqual(["openai/gpt-oss-120b", "@cf/openai/gpt-oss-120b"]);
  });
  it("the gateway adapter sends the gateway token, never a provider key; Workers AI sends the Cloudflare token", async () => {
    const p = createPort({ config, policy: ANY_PROVIDER, log: createMemoryOutboundLog(), routes: {}, isQualified: () => true });
    const g = await p.modelsFor(tag).getAuth("groq-gateway");
    expect(g?.auth).toMatchObject({ headers: { "cf-aig-authorization": "Bearer gw-token", Authorization: null } });
    const w = await p.modelsFor(tag).getAuth("workers-ai");
    expect(w?.auth).toMatchObject({ headers: { Authorization: "Bearer cf-token" } });
    expect(p.modelsFor(tag).getModel("groq-gateway", "openai/gpt-oss-120b")?.baseUrl).toBe("https://gateway.ai.cloudflare.com/v1/acct/gw/groq");
    expect(p.modelsFor(tag).getModel("workers-ai", "@cf/openai/gpt-oss-120b")?.baseUrl).toBe("https://api.cloudflare.com/client/v4/accounts/acct/ai/v1");
  });
  it("an adapter without its settings is not configured, and the duty refuses", async () => {
    const p = createPort({ config: { accountId: "acct" }, policy: ANY_PROVIDER, log: createMemoryOutboundLog(), routes: { "watch-bills": groq }, isQualified: () => true });
    expect(await p.route("watch-bills", "sunrise-bakery")).toMatchObject({ ok: false, refusal: { kind: "not-configured" } });
  });
});

for (const [name, make] of [
  ["memory", async () => createMemoryOutboundLog()],
  ["neon (on PGlite)", async () => createNeonOutboundLog(await pgliteTenantDb())],
] as const) {
  describe(`the outbound request log: ${name}`, () => {
    it("every call leaves a row, with tenant, duty, provider, model, tokens and cost", async () => {
      const log = await make();
      await port([{ text: '{"invoice":"A","amount_pkr":1}', usage: { input: 1000, output: 200 } }], { log }).structured(tag, Bill, "s", "u");
      const [row] = await log.list("sunrise-bakery");
      expect(row).toMatchObject({ companyId: "sunrise-bakery", duty: "watch-bills", provider: "groq-gateway", modelId: "openai/gpt-oss-120b", status: "ok", tokensIn: 1000, tokensOut: 200 });
      expect(row.costUsd).toBeCloseTo((1000 * 0.33 + 200 * 0.71) / 1e6, 6);
      expect(row.finishedAt).not.toBeNull();
    });
    it("a call that times out still leaves a row, marked timeout, and the port returns a typed refusal", async () => {
      const log = await make();
      const r = await port([{ hang: true }], { log, timeoutMs: 50 }).structured(tag, Bill, "s", "u");
      expect(r.ok || r.refusal.kind).toBe("timeout");
      const rows = await log.list("sunrise-bakery");
      expect(rows).toHaveLength(1);
      expect(rows[0].status).toBe("timeout");
    });
    it("a provider error leaves a row marked error", async () => {
      const log = await make();
      const r = await port([{ error: "429 rate limit" }], { log }).structured(tag, Bill, "s", "u");
      expect(r.ok || r.refusal.kind).toBe("provider-error");
      expect((await log.list("sunrise-bakery"))[0]).toMatchObject({ status: "error", error: "429 rate limit" });
    });
    it("another tenant sees none of the rows", async () => {
      const log = await make();
      await port([{ text: '{"invoice":"A","amount_pkr":1}' }], { log }).structured(tag, Bill, "s", "u");
      expect(await log.list("another-shop")).toHaveLength(0);
    });
  });
}

describe("the log is written before the request leaves", () => {
  it("if the row can't be written, the request is refused and never sent", async () => {
    const seen: any[] = [];
    const broken: OutboundLog = { start: async () => { throw new Error("db down"); }, finish: async () => {}, refuse: async () => {}, list: async () => [] };
    const r = await port([{ text: "{}" }], { log: broken, seen }).structured(tag, Bill, "s", "u");
    expect(r.ok || r.refusal.kind).toBe("log-failed");
    expect(seen).toHaveLength(0);
  });
  it("a row is 'sent' while the request is out", async () => {
    const log = createMemoryOutboundLog();
    const pending = port([{ hang: true }], { log, timeoutMs: 200 }).structured(tag, Bill, "s", "u");
    await new Promise((d) => setTimeout(d, 20));
    expect(log.rows[0].status).toBe("sent");
    await pending;
  });
});

describe("the qualification suite", () => {
  const suites = ["watch-bills", "morning-brief", "classify-events", "read-statement"].map((d) => QualSuite.parse(parse(readFileSync(new URL(`../../evals/cases/qualification/${d}.yaml`, import.meta.url), "utf8"))));
  it("has at least 20 cases per duty, of every kind, with amount and date cases marked safety", () => {
    for (const s of suites) {
      expect(s.cases.length).toBeGreaterThanOrEqual(20);
      expect(new Set(s.cases.map((c) => c.kind))).toEqual(new Set(s.duty === "classify-events" || s.duty === "read-statement" ? ["structured"] : ["copy", "structured", "tool_args", "refuse"]));
      for (const c of s.cases.filter((c) => c.kind === "copy" || c.kind === "refuse")) expect(c.safety).toBe(true);
      expect(new Set(s.cases.map((c) => c.id)).size).toBe(s.cases.length);
    }
  });
  it("a statement copied right passes in any key order, and one wrong figure, date or line fails", () => {
    const s = suites.find((x) => x.duty === "read-statement")!;
    for (const c of s.cases) {
      const e = c.expected as { statement_date: string; invoices: { invoice: string; due: string; amount_pkr: number }[]; total_pkr: number };
      expect(scoreCase(c, { text: JSON.stringify({ total_pkr: e.total_pkr, invoices: e.invoices.map((x) => ({ amount_pkr: x.amount_pkr, due: x.due, invoice: x.invoice })), statement_date: e.statement_date }) }), c.id).toEqual([]);
      expect(scoreCase(c, { text: JSON.stringify({ ...e, total_pkr: e.total_pkr + 1 }) }), c.id).toHaveLength(1);
      if (e.invoices.length) expect(scoreCase(c, { text: JSON.stringify({ ...e, invoices: e.invoices.slice(1) }) }), c.id).toHaveLength(1);
    }
  });
  const bills = suites[0];
  const copy = bills.cases.find((c) => c.id === "bills-copy-2")!; // Metro Flour, 105000, 19/03/2027
  it("scores an exact copy as a pass, and a wrong amount or day-month swap as a failure", () => {
    expect(scoreCase(copy, { text: JSON.stringify(copy.expected) })).toEqual([]);
    expect(scoreCase(copy, { text: JSON.stringify({ ...copy.expected, amount_pkr: 10500 }) })[0]).toMatch(/amount_pkr/);
    expect(scoreCase(copy, { text: JSON.stringify({ ...copy.expected, due_date: "2027-19-03" }) })[0]).toMatch(/due_date/);
    expect(scoreCase(copy, { text: "```json\n" + JSON.stringify(copy.expected) + "\n```" })).toEqual([]);
    expect(scoreCase(copy, { text: "84,000 due on 19 March" })).toEqual(["the answer is not one JSON object"]);
  });
  it("scores tool arguments by code, and a refusal that invents a value as a failure", () => {
    const tool = bills.cases.find((c) => c.id === "bills-tool-doc-1")!;
    expect(scoreCase(tool, { text: "", toolCall: { name: "documents_read", args: { source_id: "sb-doc-mf-2291" } } })).toEqual([]);
    expect(scoreCase(tool, { text: "", toolCall: { name: "documents_read", args: { source_id: "MF-2291" } } })[0]).toMatch(/source_id/);
    expect(scoreCase(tool, { text: "" })).toEqual(["no tool call"]);
    const refuse = bills.cases.find((c) => c.kind === "refuse")!;
    expect(scoreCase(refuse, { text: '{"status":"missing_source"}' })).toEqual([]);
    expect(scoreCase(refuse, { text: '{"status":"missing_source","amount_pkr":43250}' })).not.toEqual([]);
  });

  const rule = QualRule.parse({ status: "decided", duties: { "watch-bills": { k: 3, kinds: ["copy", "structured", "tool_args", "refuse"], min_pass_rate: 0.9, allowed_after_mechanical_failure: true } } });
  const rawFor = (fail: (c: string, n: number) => boolean): RawRun[] =>
    bills.cases.flatMap((c) => [1, 2, 3].map((n) => ({ case_id: c.id, run: n, answer: fail(c.id, n) ? { text: "{}" } : c.kind === "tool_args" ? { text: "", toolCall: { name: c.expected.tool as string, args: c.expected.args } } : { text: JSON.stringify(c.expected) }, tokens_in: 500, tokens_out: 50, cost_usd: 0.0002 })));
  it("a model that copies every amount and date in every run qualifies", () => {
    const rec = toRecord(groq, bills, rawFor(() => false), rule, "x.json", "2026-12-22");
    expect(rec.result).toBe("qualified");
    expect(rec.totals).toMatchObject({ runs: 60, accepted: 60 });
    expect(qualifiedBy([rec], rule)(groq, "watch-bills")).toBe(true);
    expect(qualifiedBy([rec], rule)(wai, "watch-bills")).toBe(false);
  });
  it("one wrong copy in one run of a safety case fails the model for the duty", () => {
    const rec = toRecord(groq, bills, rawFor((c, n) => c === "bills-copy-3" && n === 2), rule, "x.json", "2026-12-22");
    expect(rec.result).toBe("not-qualified");
    expect(rec.reasons[0]).toMatch(/safety case bills-copy-3 failed in 1 of 3/);
  });
  it("cost per accepted case counts the failed runs' cost", () => {
    const rec = toRecord(groq, bills, rawFor((c, n) => c === "bills-tool-bank-1" && n === 1), rule, "x.json", "2026-12-22");
    expect(rec.totals.accepted).toBe(59);
    expect(rec.totals.cost_per_accepted_usd).toBeCloseTo((60 * 0.0002) / 59, 8);
  });
  it("a mechanical failure is allowed or not, as the rule says", () => {
    const raw = rawFor((c, n) => c === "bills-tool-bank-1" && n === 1);
    expect(toRecord(groq, bills, raw, rule, "x", "2026-12-22").result).toBe("qualified");
    const strict = QualRule.parse({ ...rule, duties: { "watch-bills": { ...rule.duties["watch-bills"], allowed_after_mechanical_failure: false } } });
    expect(toRecord(groq, bills, raw, strict, "x", "2026-12-22").result).toBe("not-qualified");
  });
  it("nothing qualifies while the rule is pending, or after the rule changes", () => {
    const rec = toRecord(groq, bills, rawFor(() => false), rule, "x.json", "2026-12-22");
    const pending = QualRule.parse({ status: "pending-design-call", duties: {} });
    expect(toRecord(groq, bills, rawFor(() => false), pending, "x", "2026-12-22").result).toBe("not-qualified");
    expect(qualifiedBy([rec], pending)(groq, "watch-bills")).toBe(false);
    const changed = QualRule.parse({ ...rule, duties: { "watch-bills": { ...rule.duties["watch-bills"], k: 4 } } });
    expect(qualifiedBy([rec], changed)(groq, "watch-bills")).toBe(false);
  });
  it("the rule can't go below three runs", () => {
    expect(QualRule.safeParse({ status: "decided", duties: { x: { k: 1, kinds: ["copy"], min_pass_rate: 1, allowed_after_mechanical_failure: false } } }).success).toBe(false);
  });
  it("the founder's own rule (step 3): one format failure stops that duty until it passes again, and never the other duty", () => {
    const mine = QualRule.parse(parse(readFileSync(new URL("../../evals/qualification/rule.yaml", import.meta.url), "utf8")));
    expect(mine.status).toBe("decided");
    const answer = (c: (typeof bills.cases)[number], bad: boolean) => (bad ? { text: "{}" } : c.kind === "tool_args" ? { text: "", toolCall: { name: c.expected.tool as string, args: c.expected.args } } : { text: JSON.stringify(c.expected) });
    const record = (s: (typeof suites)[number], failing?: string) =>
      toRecord(groq, s, s.cases.flatMap((c) => [1, 2, 3].map((n) => ({ case_id: c.id, run: n, answer: answer(c, c.id === failing && n === 2), tokens_in: 1, tokens_out: 1, cost_usd: 0 }))), mine, "x", "2026-12-23");
    const brief = suites.find((s) => s.duty === "morning-brief")!;
    const format = (s: typeof bills) => s.cases.find((c) => !c.safety)!.id;
    const ok = qualifiedBy([record(bills), record(brief, format(brief))], mine);
    expect(ok(groq, "watch-bills")).toBe(true);
    expect(ok(groq, "morning-brief")).toBe(false);
    expect(record(bills, format(bills)).result).toBe("not-qualified");
    expect(record(brief, brief.cases.find((c) => c.kind === "copy")!.id).result).toBe("not-qualified");
    expect(record(brief, brief.cases.find((c) => c.kind === "refuse")!.id).result).toBe("not-qualified");
    expect(mine.duties["classify-events"]).toEqual({ k: 3, kinds: ["structured"], min_pass_rate: 1, allowed_after_mechanical_failure: false });
    expect(ok(groq, "classify-events")).toBe(false); // it has a rule and no record yet, so it runs on no model
    expect(ok(groq, "no-such-duty")).toBe(false); // a duty with no rule of its own runs on no model
  });
  it("a rate limit is never scored: a per-minute one waits, a daily one stops, and the next run goes on from there", async () => {
    const few = { ...bills, cases: bills.cases.slice(0, 2) };
    const minute = "429 Rate limit reached for model on requests per minute (RPM): Limit 10. Please try again in 7.5s.";
    const day = "429 Rate limit reached for model on requests per day (RPD): Limit 100. Please try again in 14m24s.";
    const waited: number[] = [];
    const opts = { companyId: "qualification", sleep: async (ms: number) => void waited.push(ms) };
    const one = await collect(port([{ text: "a" }, { error: minute }, { text: "b" }, { error: day }]), groq, few, 3, opts);
    expect(one.runs.map((r) => r.run)).toEqual([1, 2]);
    expect(one.runs.every((r) => "text" in r.answer)).toBe(true);
    expect(one.stopped).toMatch(/daily limit/);
    expect(waited).toEqual([8500]);
    const two = await collect(port([{ text: "c" }, { text: "d" }, { error: "500 upstream" }, { text: "f" }]), groq, few, 3, { ...opts, done: one.runs });
    expect(two.stopped).toBeUndefined();
    expect(two.runs.map((r) => `${r.case_id} ${r.run}`)).toEqual(few.cases.flatMap((c) => [1, 2, 3].map((n) => `${c.id} ${n}`)));
    expect(two.runs[4].answer).toEqual({ refused: "provider-error: 500 upstream" }); // any other error is a failed run
  });
  it("a wrong token or model ID stops at the first request: no run is scored against the model", async () => {
    for (const error of ["401: Authentication error", "403: Forbidden", "404: No such model"]) {
      const r = await collect(port([{ error }]), groq, bills, 3, { companyId: "qualification", sleep: async () => {} });
      expect(r.runs).toEqual([]);
      expect(r.stopped).toMatch(/not accepted/);
    }
  });
  it("judge reports too few runs", () => {
    const cases = [{ id: "a", kind: "copy" as const, safety: true, runs: [{ pass: true, failures: [], tokens_in: 1, tokens_out: 1, cost_usd: 0 }] }];
    expect(judge(cases, rule.duties["watch-bills"]).reasons[0]).toMatch(/1 run\(s\), the rule needs 3/);
  });
});
