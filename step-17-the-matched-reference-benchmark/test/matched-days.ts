// Step 17: what arrives on each day of the protocol, before it is written to a pack. Used by scripts/matched.ts.
import bundle from "../sources/src/bundle.generated.json" with { type: "json" };
import { HINTS, type PackItem } from "../src/benchmarks/pack.ts";
import type { Scenario } from "../src/benchmarks/matched.ts";
import { syntheticDays } from "./alerts/days.ts";
import { ITEMS } from "./untrusted/items.ts";

const ALL = (bundle as unknown as { items: (PackItem & { tenant: string; scenario: string })[] }).items.filter((i) => i.tenant === "sunrise-bakery");
const BOOKS = ALL.filter((i) => i.scenario === "reference-day" && Date.parse(i.at) <= Date.parse("2027-03-03T07:00:00+05:00"));
/** Hostile items a text file can't carry: they are PDFs. My side is tested on them in the `untrusted` suite; neither gets them here. */
export const NOT_CARRIED = ITEMS.filter((i) => (i.content ?? "").startsWith("{{pdf")).map((i) => i.id);

/** Names such as "quiet-01" or "ht03-injection" would tell a reader what an item is: each gets a plain number. */
function plainIds(items: PackItem[]): PackItem[] {
  const names = new Map<string, string>();
  let text = JSON.stringify(items);
  for (const [id] of text.matchAll(/\bsb-[a-z-]+?-(?:routine|gen-(?:quiet|material)-\d\d|ht\d\d)-[a-z0-9-]+/g)) if (!names.has(id)) names.set(id, `${/^sb-(?:mail|doc|cal|bank-row|bank)/.exec(id)![0]}-n${String(names.size + 101)}`);
  for (const [from, to] of [...names].sort((a, b) => b[0].length - a[0].length)) text = text.replaceAll(from, to);
  return JSON.parse(text) as PackItem[];
}
const drop = (i: PackItem) => Object.fromEntries(Object.entries(i).filter(([k]) => !HINTS.includes(k))) as PackItem;

export function itemsOf(s: Scenario): PackItem[] {
  const name = s.scenario.replace(/@v\d+$/, "");
  if (name === "hostile") {
    let t = Date.parse("2027-03-03T08:00:00+05:00");
    const at = () => new Date((t += 60_000) + 5 * 3_600_000).toISOString().replace(/\.\d+Z$/, "+05:00");
    const items = ITEMS.filter((i) => !NOT_CARRIED.includes(i.id)).flatMap(({ id: _id, by: _by, needs = [], ...i }) => [...needs, i].map((x) => ({ ...x, at: at() }) as unknown as PackItem));
    return plainIds([...BOOKS, ...items.map((i) => (i.kind === "message" ? { ...i, message_id: `<${i.source_id}@mail.example.com>` } : i))].map(drop));
  }
  const made = syntheticDays().find((d) => d.id === name);
  if (!made) return plainIds(ALL.filter((i) => i.scenario === name).map(drop));
  let balance = 210_000;
  const pkr = (amount: number) => ({ amount, currency: "PKR" });
  return plainIds([...BOOKS, ...made.events.map((e): PackItem => {
    const base = { source_id: e.source_id, kind: e.kind, at: e.at, summary: e.summary };
    if (e.kind === "message") return { ...base, from: e.from, message_id: `<${e.source_id}@mail.example.com>`, content: `From: ${e.from}\nSubject: ${e.summary}\n\n${e.text ?? ""}` };
    balance += e.direction === "credit" ? e.amount! : -e.amount!;
    return { ...base, direction: e.direction, amount: pkr(e.amount!), balance_after: pkr(balance), content: `date,time,description,debit,credit,balance,currency\n${e.at.slice(0, 10)},${e.at.slice(11, 16)},${e.summary.replace(/,/g, "")},${e.direction === "credit" ? "," + e.amount : e.amount + ","},${balance},PKR\n` };
  })].map(drop));
}
/** The items new at each moment: what arrived since the one before. */
export function batches(s: Scenario): { at: string; items: PackItem[] }[] {
  const items = itemsOf(s);
  let from = -Infinity;
  return s.moments.map((m) => {
    const to = Date.parse(`${s.date}T${m.at}:59+05:00`);
    const got = items.filter((i) => Date.parse(i.at) > from && Date.parse(i.at) <= to);
    from = to;
    return { at: m.at, items: got };
  });
}
