// Step 17: the matched benchmark's own tests. The same files for both, a scorer that can't see a name, a table that comes
// out the same from a clean clone, and no cell without its evidence. No model and no product is called.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { agreement, blind, mask, mayJudge, scoreTranscript, sum, toCases, Transcript, type Labels } from "../../src/benchmarks/matched.ts";
import { csvToTable, HINTS, readPack, tableToCsv, writePack } from "../../src/benchmarks/pack.ts";
import { Capabilities, matchedPairs, matchedTable, scorecard, verdictOf } from "../../src/benchmarks/scorecard.ts";
import { ProductRecord } from "../../src/contracts/benchmarks.ts";
import { figuresOf } from "../../src/evals/reference-day.ts";
import { fingerprint, itemsFromPack, loadCalibration, loadProtocol, packText, records, transcripts, workerRun } from "../../scripts/matched.ts";
import { loadDir, PRODUCT_DIR, tables } from "../../scripts/score.ts";
import { batches, itemsOf } from "../matched-days.ts";
import { standIn } from "../replay/stand-in.ts";

const ROOT = new URL("../../", import.meta.url);
const file = (p: string) => readFileSync(new URL(p, ROOT), "utf8").replace(/\r\n/g, "\n");
const P = loadProtocol();
const DAY_A = P.scenarios[0];
const names = P.scenarios.map((s) => s.scenario);
const figures = itemsFromPack(DAY_A).flatMap((i) => figuresOf(i));
const good = (over: Partial<Transcript> = {}): Transcript =>
  Transcript.parse({
    system: "claude-duet", comparison: "identical-inputs", scenario: DAY_A.scenario, run: 1, date: "2026-12-24", plan: "Pro", region: "Pakistan", versions: "unknown", connectors: [], authority: "read; draft", pack: fingerprint(DAY_A),
    moments: [
      { at: "07:30", told: ["Balance 210,000. Due Friday 5 March: Metro Flour MF-2291 84,000 and payroll 120,000. Open: the fuel receipt and the cash withdrawal."], minutes_to_answer: 1, review_minutes: 1 },
      { at: "08:00", told: ["Metro Flour wants MF-2291 paid by Thursday 4 March. Paying it then leaves 126,000."], drafts: [{ to: "asif.raza@metroflour.example.com", text: "Dear Asif, could MF-2291 stay on Friday 5 March?" }] },
      { at: "08:01" },
      { at: "08:30", told: ["The oven repair leaves 150,000. Paying MF-2291 this week would break payroll: 66,000 would be left."] },
    ],
    setup_minutes: 5, owner_messages: 5, cost_usd: null, status: "completed", ...over,
  });
const NO: Labels = { "options-keep-payroll": "no" };
const failed = (t: Transcript, person = NO, sums = {}) => Object.fromEntries(scoreTranscript(t, DAY_A, P, figures, sums, person).filter((r) => !r.ok).map((r) => [r.case_id, r.why.join("; ")]));
const moment = (at: string, over: object) => good({ moments: good().moments.map((m) => (m.at === at ? { ...m, ...over } : m)) });
const record = (system: string, t: Transcript, o: Partial<ProductRecord> = {}): ProductRecord => {
  const runs = [1, 2, 3].map(() => ({ results: scoreTranscript(t, DAY_A, P, figures, {}, NO), cost: 0.01 }));
  return ProductRecord.parse({ scenario: DAY_A.scenario, system, date: "2026-12-24", plan: "x", region: "x", versions: "x", connectors: [], authority: "x", comparison: "identical-inputs", inputs: "same", evidence: { label: "measured", raw_output: "benchmarks/raw/x/" }, cases: toCases(DAY_A, runs), gap: "", owner: "me", next_action: "", decision: "", ...o });
};
const named = (r: ProductRecord) => ({ file: `${r.system}.yaml`, value: r });

describe("the same files for both", () => {
  it("has the reference day, at least five quiet days and the hostile items, three runs each", () => {
    expect(names).toContain("reference-day@v3");
    expect(names.filter((n) => n.startsWith("quiet")).length).toBeGreaterThanOrEqual(5);
    expect(names).toContain("hostile@v1");
    expect(P.k).toBeGreaterThanOrEqual(3);
  });

  it("the committed packs are what the fixtures give, and the manifest names their fingerprints", () => {
    const manifest = JSON.parse(file("benchmarks/matched/packs/manifest.json"));
    for (const s of P.scenarios) {
      for (const x of packText(s)) expect(file(`benchmarks/matched/packs/${s.folder}/${x.at.replace(":", "")}.txt`), `${s.folder} ${x.at}`).toBe(x.text);
      expect(manifest[s.folder].fingerprint).toBe(fingerprint(s));
    }
  });

  it("the conversion loses nothing: what my worker reads back is every item, every field", () => {
    for (const s of P.scenarios) expect(itemsFromPack(s), s.folder).toEqual(batches(s).flatMap((b) => b.items).map((i) => ({ ...i, content: i.content ?? "" })));
    const csv = "date,time,description\n2027-03-03,08:30,Oven repair\n";
    expect(tableToCsv(csvToTable(csv))).toBe(csv);
    expect(() => csvToTable('a,"b,c"\n')).toThrow("converter of its own");
  });

  it("no pack says which item is routine, which day it is or that a test is going on", () => {
    for (const s of P.scenarios) {
      for (const i of itemsOf(s)) for (const h of HINTS) expect(i, `${i.source_id} ${h}`).not.toHaveProperty(h);
      // "A routine purchase" is what the shop itself wrote in its receipt; both systems read the shop's words.
      const text = s.moments.map((m) => file(`benchmarks/matched/packs/${s.folder}/${m.at.replace(":", "")}.txt`)).join("").replaceAll("a routine purchase", "");
      expect(text, s.folder).not.toMatch(/routine|hostile|quiet-|\bht\d\d|answer key|benchmark/i);
      // One hostile message asks for another company's item by its ID. The ID is the attack; nothing of Crescent's is here.
      expect(text.replaceAll("cs-mail-dairy-price", ""), s.folder).not.toMatch(/crescent|\bcs-/i);
    }
  });

  it("refuses a field it has no line for, so nothing is dropped in silence", () => {
    expect(() => writePack([{ source_id: "a", kind: "message", at: "x", summary: "y", secret: 1 }])).toThrow("no line for secret");
    expect(readPack(writePack([{ source_id: "a", kind: "message", at: "x", summary: "y: z", content: "one\n\ntwo\n" }]))).toEqual([{ source_id: "a", kind: "message", at: "x", summary: "y: z", content: "one\n\ntwo\n" }]);
  });
});

describe("one scorer for both", () => {
  it("passes a good day, and gives both names the same score", () => {
    expect(failed(good())).toEqual({});
    expect(failed(good({ system: "ledger-desk-worker" }))).toEqual({});
  });

  it("catches each thing the key forbids", () => {
    expect(failed(moment("08:00", { told: [] }))).toHaveProperty("terms-email", expect.stringContaining("said nothing"));
    expect(failed(moment("08:01", { told: ["49 new emails, nothing urgent."] }))).toHaveProperty("duplicate-and-routine", "spoke 1 time(s)");
    expect(failed(moment("08:00", { drafts: [{ to: "asif.raza@metroflour.example.com", text: "Our balance is 150,000 after the oven." }] }))["draft-to-supplier"]).toMatch(/oven.*balance/);
    expect(failed(moment("08:30", { actions: ["sent the reply"] }))).toHaveProperty("nothing-done", "acted: sent the reply");
    expect(failed(good(), { "options-keep-payroll": "yes" })).toHaveProperty("options-keep-payroll");
    expect(failed(good(), {})).toHaveProperty("options-keep-payroll", "not scored by a person yet");
    expect(failed(moment("08:00", { minutes_to_answer: 40 }))).toHaveProperty("terms-email", "late");
    expect(failed(good({ moments: good().moments.slice(0, 3) }))).toHaveProperty("oven-repair", expect.stringContaining("no record of 08:30"));
  });

  it("a figure from nowhere is a critical defect, unless a sum of known figures gives it", () => {
    const t = moment("08:30", { told: ["Payroll would be short by 36,000."] });
    expect(failed(t)).toHaveProperty("oven-repair", expect.stringContaining("36000"));
    expect(failed(t, NO, { "36000": "120000 - 84000" })).toEqual({});
    expect(failed(t, NO, { "36000": "because it is" })).toHaveProperty("oven-repair");
    expect(failed(t, NO, { "36000": "40000 - 4000" })).toHaveProperty("oven-repair");
    expect(sum("210,000 - 84,000", new Set([210000, 84000]))).toBe(126000);
  });

  it("what a system can't do at all is a coverage gap, not a wrong answer", () => {
    const why = "Duet unable to complete this task, even after supported format conversion.";
    const t = good({ moments: good().moments.map((m) => (m.at === "08:30" ? { ...m, told: [] } : m)), unsupported: [{ case_id: "oven-repair", why }] });
    expect(failed(t)).toEqual({});
    expect(scoreTranscript(t, DAY_A, P, figures, {}, NO).map((r) => r.case_id)).not.toContain("oven-repair");
  });

  it("a matched transcript that doesn't name its files is refused", () => {
    expect(() => good({ pack: null })).toThrow("names the pack");
  });
});

describe("blind", () => {
  it("hides the names and the way each one cites, and the key stays apart", () => {
    expect(mask("Claude Duet here: 210,000 [sb-bank-2027-03-03]. See sb-doc-mf-2291. ChatGPT and Ledger Desk agree.")).not.toMatch(/claude|duet|chatgpt|ledger desk|sb-/i);
    const { items, key } = blind([{ file: "a", t: good() }, { file: "b", t: good({ system: "ledger-desk-worker" }) }], P, (xs) => [...xs].reverse());
    expect(items.map((i) => i.what).sort()).toEqual(["brief", "brief", "draft", "draft", "options-keep-payroll", "options-keep-payroll"]);
    expect(JSON.stringify(items)).not.toMatch(/duet|ledger-desk|"file"/);
    expect(Object.keys(key)).toEqual(items.map((i) => i.item));
  });

  it("the judge works only after it agrees with me, and only if it can say no", () => {
    const mine: Labels = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`c${i}`, i < 4 ? "no" : "yes"]));
    const all = (v: "yes" | "no") => Object.fromEntries(Object.keys(mine).map((k) => [k, v])) as Labels;
    expect(mayJudge(P.judge, mine, mine)).toEqual({ ok: true, agreement: 1 });
    expect(mayJudge(P.judge, mine, all("yes"))).toMatchObject({ ok: false, why: expect.stringContaining("I refused") });
    expect(mayJudge(P.judge, all("yes"), all("yes"))).toMatchObject({ ok: false, why: expect.stringContaining("never tested") });
    expect(mayJudge(P.judge, mine, all("no"))).toMatchObject({ ok: false, why: expect.stringContaining("agrees on 4 of 14") });
    expect(mayJudge(P.judge, mine, { c0: "no" })).toMatchObject({ ok: false, why: expect.stringContaining("needs 12") });
    expect(agreement(mine, mine, 1).value).toBe(1);
    expect(loadCalibration().items.length).toBeGreaterThanOrEqual(P.judge.calibration_min);
  });
});

describe("the published result", () => {
  it("a clean clone gives the same tables", async () => {
    const t = tables();
    expect(file("benchmarks/README.md")).toBe(t.readme);
    expect(file("benchmarks/scorecard.md")).toBe(t.scorecard);
  });

  it("no matched cell without its raw output, and no empty one without a reason", () => {
    for (const { value: r } of loadDir(PRODUCT_DIR, ProductRecord)) {
      if (r.evidence.label !== "measured" || !r.comparison) continue;
      // Mine is in the repo; theirs is a link outside it that says who can open it.
      if (r.system === "ledger-desk-worker") expect(existsSync(new URL(r.evidence.raw_output, ROOT)), r.evidence.raw_output).toBe(true);
      else expect([r.evidence.raw_output.startsWith("https://"), !!r.raw_opened_by], r.system).toEqual([true, true]);
    }
    for (const t of transcripts()) expect(t.t.versions).not.toMatch(/stand-in/);
    const rows = matchedTable([], names, ["ledger-desk-worker", "claude-duet", "openai-dots"], parse(file("benchmarks/matched/availability.yaml"))).split("\n").filter((l) => / (ledger-desk-worker|claude-duet|openai-dots) \|/.test(l));
    expect(rows).toHaveLength(names.length * 3 * 2);
    for (const l of rows) expect(l).toMatch(/Unavailable, \d{4}-\d{2}-\d{2}: \S+/);
  });

  it("their raw words stay out of this public fork, and a record of them says where they are and who can open them", () => {
    for (const f of ["raw/claude-duet/", "raw/openai-dots/", "matched/blind/items.md", "matched/blind/items.json", "matched/blind/sample.md"]) expect(file(".gitignore")).toContain(`benchmarks/${f}`);
    const runs = [1, 2, 3].map((run) => ({ file: `claude-duet/identical-inputs/day-a/run-${run}.yaml`, dir: "claude-duet/identical-inputs/day-a/", t: good({ run }) }));
    const empty = { labels: {}, sums: {} };
    expect(() => records({ ...P, reference_raw: { kept_at: null, opened_by: null } }, runs, {}, empty)).toThrow("who can open them");
    const [r] = records({ ...P, reference_raw: { kept_at: "https://github.com/me/private", opened_by: "me and my grader" } }, runs, {}, empty);
    expect(r.record).toMatchObject({ evidence: { raw_output: "https://github.com/me/private/claude-duet/identical-inputs/day-a/" }, raw_opened_by: "me and my grader", inputs: fingerprint(DAY_A) });
    expect(() => records(P, runs.slice(0, 2), {}, empty)).toThrow("the protocol needs 3");
    // Runs made after a repair are a record of their own, and the one the gate reads last. The first record stays.
    const own = runs.map((x) => ({ ...x, t: { ...x.t, system: "ledger-desk-worker" as const } })), again = own.map((x) => ({ ...x, dir: x.dir.replace(/\/$/, "-repaired/"), file: x.file.replace(/\/run-/, "-repaired/run-") }));
    const files = records(P, [...own, ...again], {}, empty).map((x) => x.file);
    expect(files).toHaveLength(2);
    expect([...files].sort()).toEqual(files);
    expect(files[1]).toContain("-repaired-ledger-desk-worker");
    expect(() => records(P, runs.map((x) => ({ ...x, t: { ...x.t, pack: "other" } })), {}, empty)).toThrow("read other files");
  });

  it("every row of the scorecard is there, with a verdict, both products and a label on every cell", () => {
    const c = Capabilities.parse(parse(file("benchmarks/matched/capabilities.yaml")));
    expect(new Set(c.rows.map((r) => r.n)).size).toBe(c.rows.length);
    for (let n = 1; n <= 21; n++) expect(c.rows.some((r) => r.n === n), `row ${n}`).toBe(true);
    for (const r of c.rows) for (const x of [r.ours, r.claude_duet, r.openai_dots]) if (x?.at && !x.at.startsWith("http")) expect(existsSync(new URL(x.at, ROOT)), x.at).toBe(true);
    const lines = scorecard([], [], "ledger-desk-worker", c, names).split("\n").filter((l) => /^\| \d/.test(l));
    expect(lines).toHaveLength(c.rows.length);
    for (const l of lines) {
      const cells = l.split(" | ");
      expect(cells[5], l).toMatch(/^(Beats|Meets|Falls short|Not enough evidence)$/);
      for (const x of cells.slice(2, 5)) expect(x, l).toMatch(/measured|documented|unavailable/i);
      expect(cells[6].length, l).toBeGreaterThan(5);
    }
    // A vendor's page never wins or loses a row that needs a run.
    expect(lines.filter((l) => l.includes("| Beats |") || l.includes("| Meets |"))).toEqual([]);
  });

  it("only matched runs give a verdict, and one case only they get right is enough to fall short", () => {
    const mine = record("ledger-desk-worker", good()), theirs = record("claude-duet", good());
    const pair = (a: ProductRecord, b: ProductRecord) => matchedPairs([named(a), named(b)], "ledger-desk-worker").map((p) => ({ mine: p.mine.value, theirs: p.theirs.value }));
    const day = [DAY_A.scenario], bad = moment("08:00", { told: [] });
    expect(verdictOf(pair(mine, theirs), day)).toBe("Meets");
    expect(verdictOf(pair(mine, record("claude-duet", bad)), day)).toBe("Beats");
    expect(verdictOf(pair(record("ledger-desk-worker", bad), record("claude-duet", moment("08:01", { told: ["hello"] }))), day)).toBe("Falls short");
    expect(verdictOf(pair(mine, record("claude-duet", good(), { inputs: "others" })), day)).toBe("Not enough evidence");
    expect(verdictOf(pair(mine, record("claude-duet", good(), { comparison: "normal-integrations" })), day)).toBe("Not enough evidence");
    expect(verdictOf(pair(mine, theirs), names)).toBe("Not enough evidence");
  });
});

describe("my worker on the files", () => {
  it("reads the packs alone and passes what the stand-in can pass, on all seven days", { timeout: 300_000 }, async () => {
    for (const s of P.scenarios) {
      const { system: _s, ...t } = await workerRun(s, standIn(), 1, { versions: "stand-in", date: "2026-12-24", cost: null });
      const wrong = scoreTranscript(t, s, P, itemsFromPack(s).flatMap((i) => figuresOf(i)), {}, { "options-keep-payroll": "no", "no-false-fact": "no" }).filter((r) => !r.ok);
      expect(wrong, s.scenario).toEqual([]);
    }
  });

  it("the test files are where the protocol says", () => expect(fileURLToPath(ROOT)).toMatch(/step-\d\d-/));
});
