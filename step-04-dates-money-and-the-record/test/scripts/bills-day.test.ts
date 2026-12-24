// The step 4 evidence run writes run.md from what was recorded; its checks must fail when the run went wrong.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runMd } from "../../scripts/bills-day.ts";
import { onDatabase } from "../../src/db/database-name.ts";

const rev = (revision: number, notify: boolean) => ({ revision, reason: "r", options: [], rejected: [], flags: [], notify, notifiedAt: null });
const part = (process: number, lines: string[], notifications: number) => ({ process, started: "2026-12-24T10:00:00.000Z", model: "groq-gateway:openai/gpt-oss-120b", lines, notifications });
const before = part(11, ["NOTIFY metro-flour-terms r1: text"], 1);
const after = part(12, ["08:15 restart: reloaded metro-flour-terms r1 (open)"], 0);
const rs = (n: number) => ({ value: { minor: n * 100, currency: "PKR" }, how: "", sources: [] });
const o0800 = [{ id: "a", kind: "pay_on", invoice: "MF-2291", date: "2027-03-04", figures: { balance_after_payment: rs(126000) } }, { id: "b", kind: "ask_supplier_to_accept", invoice: "MF-2291", date: "2027-03-05", figures: {} }];
const o0830 = [{ id: "c", kind: "ask_supplier_to_accept", invoice: "MF-2291", date: "2027-03-08", figures: { balance_on_date: rs(125000), balance_after_payment: rs(41000) } }];
const draft = { id: "d", taskId: "metro-flour-terms", revision: 2, recipient: "asif.raza@metroflour.example.com", body: "Could you accept payment of MF-2291 on 8 March?", status: "draft" as const };
const held = [{ task: "metro-flour-terms", revisions: [{ ...rev(1, true), options: o0800 }, { ...rev(2, false), options: o0830 }], drafts: [draft] }];
const fails = (md: string) => md.split("\n").filter((l) => l.includes("**FAIL**")).map((l) => l.split("|")[1].trim());

describe("run.md for the killed and resumed run", () => {
  it("passes a run that lost and repeated nothing", () => {
    expect(fails(runMd([{ before, after, held }]))).toEqual([]);
  });
  it("fails a second task, a second notification, a restart that found nothing and one process for both parts", () => {
    expect(fails(runMd([{ before, after, held: [...held, { task: "task-2", revisions: [], drafts: [] }] }]))).toEqual(["One task, not two"]);
    expect(fails(runMd([{ before, after: { ...after, notifications: 1 }, held }]))).toEqual(["Each revision that notifies was told once"]);
    expect(fails(runMd([{ before, after: { ...after, lines: ["08:15 restart: reloaded nothing"] }, held }]))).toEqual(["The restart found it in Neon"]);
    expect(fails(runMd([{ before, after: { ...after, process: 11 }, held }]))).toEqual(["The two parts ran in different processes"]);
  });
  it("fails a day that offers something else than the answer key", () => {
    const with2 = (options: unknown[], drafts: unknown[] = [draft]) => [{ ...held[0], revisions: [held[0].revisions[0], { ...held[0].revisions[1], options }], drafts }] as typeof held;
    expect(fails(runMd([{ before, after, held: with2([], []) }]))).toEqual(["08:30: ask the supplier to accept Monday 8 March", "08:30: the draft for Monday goes to the supplier and gives nothing away"]);
    expect(fails(runMd([{ before, after, held: with2([...o0830, o0800[0]]) }]))).toEqual(["08:30: nothing on or before payday is offered"]);
    expect(fails(runMd([{ before, after, held: with2(o0830, [{ ...draft, body: "After our oven repair, could you accept 8 March?" }]) }]))).toEqual(["08:30: the draft for Monday goes to the supplier and gives nothing away"]);
  });
  it("the first live day, as recorded on 24 December, offered nothing at 08:30", () => {
    const first = JSON.parse(readFileSync(new URL("../../evals/recorded/bills-day-workers-ai.json", import.meta.url), "utf8"));
    expect(fails(runMd([first]))).toEqual(["08:30: ask the supplier to accept Monday 8 March", "08:30: the draft for Monday goes to the supplier and gives nothing away"]);
  });
  it("names a second run by the same provider, and one provider twice is still one", () => {
    const md = runMd([{ before, after, held }, { before, after, held, run: 2 }]);
    expect(md.match(/^## .+$/gm)).toEqual(["## groq-gateway:openai/gpt-oss-120b", "## groq-gateway:openai/gpt-oss-120b, run 2"]);
    expect(md).toMatch(/One provider so far/);
  });
  it("says when a provider is still missing, and holds both when both have run", () => {
    const one = { before, after, held };
    const two = { before: { ...before, model: "workers-ai:@cf/openai/gpt-oss-20b" }, after, held };
    expect(runMd([one])).toMatch(/One provider so far/);
    const md = runMd([one, two]);
    expect(md).not.toMatch(/One provider so far/);
    expect(md.match(/^## .+$/gm)).toEqual(["## groq-gateway:openai/gpt-oss-120b", "## workers-ai:@cf/openai/gpt-oss-20b"]);
  });
});

describe("--database", () => {
  const url = "postgresql://owner:p%40ss@host.example.test/ledger_desk?sslmode=require";
  it("changes only the database's name", () => {
    expect(onDatabase(url, [])).toBe(url);
    expect(onDatabase(url, ["--database", "ledger_desk_run_2"])).toBe(url.replace("/ledger_desk?", "/ledger_desk_run_2?"));
  });
  it("refuses a name that isn't one, without showing the address", () => {
    for (const bad of [[], ["../x"], ["--part"]]) expect(() => onDatabase(url, ["--database", ...bad])).toThrow(/^--database <name>/);
  });
});
