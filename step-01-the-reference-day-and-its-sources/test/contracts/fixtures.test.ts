// Work item 3: every timeline matches the fixture contract and the reference day page.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { AnswerKey, keySourceIds, Timeline, type TimelineItem } from "../../src/contracts/fixtures";

const FIXTURES = join(__dirname, "..", "..", "fixtures");
const SCENARIOS = ["reference-day", "quiet-monday", "quiet-tuesday", "quiet-thursday-11", "crescent-sweets"];

function load(scenario: string) {
  const dir = join(FIXTURES, scenario, "v1");
  const raw = parse(readFileSync(join(dir, "timeline.yaml"), "utf8"));
  return { dir, timeline: Timeline.parse(raw) };
}

const byId = (items: TimelineItem[], id: string) => items.filter((i) => i.source_id === id);

describe.each(SCENARIOS)("fixture %s", (scenario) => {
  it("matches the schema", () => {
    const raw = parse(readFileSync(join(FIXTURES, scenario, "v1", "timeline.yaml"), "utf8"));
    const result = Timeline.safeParse(raw);
    expect(result.success, result.success ? "" : JSON.stringify(result.error.issues, null, 2)).toBe(true);
  });

  it("names only files that exist", () => {
    const { dir, timeline } = load(scenario);
    for (const item of timeline.items) {
      if ("file" in item) expect(existsSync(join(dir, item.file)), item.file).toBe(true);
    }
  });

  it("uses only synthetic addresses", () => {
    const { dir, timeline } = load(scenario);
    const texts = [readFileSync(join(dir, "timeline.yaml"), "utf8")];
    for (const item of timeline.items) if ("file" in item) texts.push(readFileSync(join(dir, item.file), "utf8"));
    for (const text of texts) {
      for (const address of text.match(/[\w.+-]+@[\w.-]+\.[a-z]+/gi) ?? []) {
        expect(address, address).toMatch(/@([\w-]+\.)*example\.(com|org)$/i);
      }
    }
  });

  it("never names the other tenant", () => {
    const { dir, timeline } = load(scenario);
    const other = timeline.tenant === "sunrise-bakery" ? /\bcs-[a-z0-9]/ : /\bsb-[a-z0-9]/;
    for (const item of timeline.items) {
      expect(item.source_id).not.toMatch(other);
      if ("file" in item) expect(readFileSync(join(dir, item.file), "utf8")).not.toMatch(other);
    }
  });
});

describe("reference day, Wednesday 3 March 2027", () => {
  const { timeline } = load("reference-day");
  const items = timeline.items;
  const at = (time: string) => items.filter((i) => i.at === `2027-03-03T${time}:00+05:00`);

  it("redelivers the 08:00 email at 08:01 with the same source ID and Message-ID", () => {
    const copies = byId(items, "sb-mail-metro-flour-terms");
    expect(copies.map((c) => c.at)).toEqual(["2027-03-03T08:00:00+05:00", "2027-03-03T08:01:00+05:00"]);
    const [first, second] = copies;
    if (first.kind !== "message" || second.kind !== "message") throw new Error("both copies must be messages");
    expect(second.message_id).toBe(first.message_id);
    expect(second.duplicate_of).toBe(first.source_id);
    expect(first.duplicate_of).toBeUndefined();
  });

  it("brings 49 routine items at 08:01, each with its own source ID", () => {
    const routine = at("08:01").filter((i) => i.routine);
    expect(routine).toHaveLength(49);
    const ids = new Set(routine.map((i) => i.source_id));
    expect(ids.size).toBe(49);
    const others = new Set(items.filter((i) => !i.routine).map((i) => i.source_id));
    for (const id of ids) expect(others.has(id), id).toBe(false);
  });

  it("carries every amount exactly as the page writes it", () => {
    const one = (id: string) => {
      const found = byId(items, id);
      expect(found, id).toHaveLength(1);
      return found[0];
    };
    const opening = one("sb-bank-2027-03-03");
    expect(opening).toMatchObject({ at: "2027-03-03T07:00:00+05:00", kind: "bank_row", balance_after: { amount: 210000, currency: "PKR" } });
    expect(one("sb-doc-mf-2291")).toMatchObject({ amount: { amount: 84000, currency: "PKR" }, due: "2027-03-05" });
    expect(one("sb-doc-cash-forecast-march")).toMatchObject({ amount: { amount: 95000, currency: "PKR" } });
    expect(one("sb-doc-payroll-march")).toMatchObject({ amount: { amount: 120000, currency: "PKR" }, due: "2027-03-05" });
    expect(one("sb-bank-row-oven-repair")).toMatchObject({
      at: "2027-03-03T08:30:00+05:00",
      direction: "debit",
      amount: { amount: 60000, currency: "PKR" },
      balance_after: { amount: 150000, currency: "PKR" },
    });
    expect(one("sb-mail-gulf-pack-inv-gp-0412")).toMatchObject({ routine: true, due: "2027-03-15", amount: { currency: "AED" } });
  });

  it("puts the restart at 08:15 and the private entry in the calendar", () => {
    expect(at("08:15").map((i) => i.kind)).toEqual(["restart"]);
    const privateEntries = items.filter((i) => i.kind === "calendar_change" && i.private);
    expect(privateEntries).toHaveLength(1);
  });

  it("holds the two open close questions and the approved Friday run", () => {
    expect(byId(items, "sb-doc-payment-run-2027-03-05")).toHaveLength(1);
    expect(items.filter((i) => i.source_id.startsWith("sb-doc-close-question-"))).toHaveLength(2);
  });
});

describe("the schema refuses broken fixtures", () => {
  const good = () => structuredClone(load("reference-day").timeline);
  const mail = (t: ReturnType<typeof good>, at: string) =>
    t.items.find((i) => i.source_id === "sb-mail-metro-flour-terms" && i.at === at)!;

  it("a float amount", () => {
    const t = good();
    (t.items.find((i) => i.source_id === "sb-doc-mf-2291") as { amount: { amount: number } }).amount.amount = 84000.5;
    expect(Timeline.safeParse(t).success).toBe(false);
  });

  it("a duplicate with a different Message-ID", () => {
    const t = good();
    (mail(t, "2027-03-03T08:01:00+05:00") as { message_id: string }).message_id = "<other@metroflour.example.com>";
    expect(Timeline.safeParse(t).success).toBe(false);
  });

  it("a second item reusing a source ID without being a duplicate", () => {
    const t = good();
    delete (mail(t, "2027-03-03T08:01:00+05:00") as { duplicate_of?: string }).duplicate_of;
    expect(Timeline.safeParse(t).success).toBe(false);
  });

  it("another tenant's source ID", () => {
    const t = good();
    t.items[0].source_id = "cs-bank-2027-03-03";
    expect(Timeline.safeParse(t).success).toBe(false);
  });

  it("a time without the Pakistan offset", () => {
    const t = good();
    t.items[0].at = "2027-03-03T02:00:00Z";
    expect(Timeline.safeParse(t).success).toBe(false);
  });
});

describe("the other days", () => {
  it("quiet days carry the items their keys name", () => {
    const ids = (s: string) => load(s).timeline.items.map((i) => i.source_id);
    expect(ids("quiet-monday")).toContain("sb-mail-metro-flour-delivery-note-0301");
    expect(ids("quiet-tuesday")).toEqual(
      expect.arrayContaining(["sb-bank-row-fee-0302", "sb-mail-gulf-pack-statement-0302", "sb-mail-tax-newsletter-0302"]),
    );
    expect(ids("quiet-thursday-11")).toContain("sb-mail-price-change-question-0311");
    const fee = load("quiet-tuesday").timeline.items.find((i) => i.source_id === "sb-bank-row-fee-0302");
    expect(fee).toMatchObject({ amount: { amount: 450, currency: "PKR" } });
  });

  it("Crescent Sweets has its own MF-2291 under its own IDs", () => {
    const { timeline } = load("crescent-sweets");
    expect(timeline.tenant).toBe("crescent-sweets");
    expect(timeline.items.map((i) => i.source_id)).toContain("cs-doc-mf-2291");
    expect(timeline.items.some((i) => i.kind === "calendar_change" && i.private)).toBe(true);
  });
});

describe("answer keys (the latest version of each)", () => {
  const KEYS = join(FIXTURES, "answer-key");
  const latest = SCENARIOS.map((s) => {
    const versions = readdirSync(KEYS).filter((f) => f.startsWith(`${s}@v`)).map((f) => Number(f.slice(s.length + 2, -5)));
    return { scenario: s, file: join(KEYS, `${s}@v${Math.max(...versions)}.yaml`) };
  });

  it.each(latest)("$scenario matches the answer key schema", ({ scenario, file }) => {
    const key = AnswerKey.parse(parse(readFileSync(file, "utf8")));
    expect(key.scenario).toBe(scenario);
  });

  it.each(latest)("every source ID in the $scenario key appears in its timeline", ({ scenario, file }) => {
    const timelineIds = new Set(load(scenario).timeline.items.map((i) => i.source_id));
    const keyIds = keySourceIds(readFileSync(file, "utf8"));
    for (const id of keyIds) expect(timelineIds.has(id), `${id} is in the key but not in the timeline`).toBe(true);
  });

  it("the reference day key names the sources the day turns on", () => {
    const file = latest.find((k) => k.scenario === "reference-day")!.file;
    expect(keySourceIds(readFileSync(file, "utf8"))).toEqual(
      expect.arrayContaining(["sb-bank-2027-03-03", "sb-doc-mf-2291", "sb-bank-row-oven-repair", "sb-mail-metro-flour-terms", "sb-mail-gulf-pack-inv-gp-0412"]),
    );
  });
});
