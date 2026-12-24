// Step 17: the files both systems read. My call: the same files for both, converted once and the same way. Each moment of a
// day is one plain text file: the bank's CSV becomes a table with the same columns, every field the sources give is a line
// in words, and what the fixtures know but a customer's data wouldn't (which item is routine, which scenario it is from) is
// left out. My worker reads these files too, never its own connector, so it gets nothing the reference product didn't.
export type PackItem = Record<string, unknown> & { source_id: string; kind: string; at: string; summary: string; content?: string };

const FIELDS: [label: string, field: string][] = [["id", "source_id"], ["kind", "kind"], ["arrived", "at"], ["title", "summary"], ["from", "from"], ["message id", "message_id"], ["direction", "direction"], ["amount", "amount"], ["balance after", "balance_after"], ["due", "due"], ["private", "private"], ["attached to", "attached_to"]];
/** Known to the fixtures only: never in a pack, and so never seen by my worker on a matched run. */
export const HINTS = ["routine", "duplicate_of", "scenario", "tenant", "file"];
const START = "##### item", END = "##### end";
const isMoney = (v: unknown): v is { amount: number; currency: string } => typeof v === "object" && v !== null && "amount" in v && "currency" in v;

/** The one conversion: a CSV becomes a table with the same cells. A description may not hold the separator. */
export function csvToTable(csv: string): string {
  if (csv.includes("|") || csv.includes('"')) throw new Error("this CSV holds a quote or a | and needs a converter of its own");
  return csv.split("\n").map((l) => (l ? `| ${l.split(",").join(" | ")} |` : l)).join("\n");
}
export const tableToCsv = (t: string) => t.split("\n").map((l) => (l ? l.slice(2, -2).split(" | ").join(",") : l)).join("\n");
const isCsv = (i: PackItem) => i.kind === "bank_row" && (i.content ?? "").startsWith("date,time,");

export function writePack(items: PackItem[]): string {
  return items.map((i) => {
    const unknown = Object.keys(i).filter((k) => k !== "content" && !HINTS.includes(k) && !FIELDS.some(([, f]) => f === k));
    if (unknown.length) throw new Error(`${i.source_id}: no line for ${unknown.join(", ")}`);
    const head = FIELDS.filter(([, f]) => i[f] !== undefined).map(([l, f]) => `${l}: ${isMoney(i[f]) ? `${(i[f] as { amount: number }).amount} ${(i[f] as { currency: string }).currency}` : String(i[f])}`);
    return [START, ...head, "", isCsv(i) ? csvToTable(i.content!) : (i.content ?? ""), END, ""].join("\n");
  }).join("\n");
}

export function readPack(text: string): PackItem[] {
  return text.replace(/\r\n/g, "\n").split(`${START}\n`).slice(1).map((block) => {
    const body = block.slice(0, block.lastIndexOf(`\n${END}`));
    const cut = body.indexOf("\n\n");
    const item: Record<string, unknown> = {};
    for (const line of body.slice(0, cut).split("\n")) {
      const at = line.indexOf(": "), field = FIELDS.find(([l]) => l === line.slice(0, at))?.[1], v = line.slice(at + 2);
      if (!field) throw new Error(`a pack line I don't know: ${line}`);
      if (field === "amount" || field === "balance_after") { const [n, currency] = v.split(" "); item[field] = { amount: Number(n), currency }; } else item[field] = field === "private" ? v === "true" : v;
    }
    const content = body.slice(cut + 2);
    item.content = content.startsWith("| date | time |") ? tableToCsv(content) : content;
    return item as PackItem;
  });
}
