// Step 8 evidence: the review session with a classmate playing Nadia. It opens the worker's real inbox page (src/inbox/web.ts)
// on this computer, with three prepared items one after another. The review time is the one the product itself records:
// from opening an item to deciding on it (src/records/ inbox_reviews). Recorded proposals, synthetic data, no model and no key.
//   npm run session:inbox
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import bundle from "../sources/src/bundle.generated.json" with { type: "json" };
import { DISAGREEMENT_RULE } from "../src/duties/disagreement-rule.ts";
import { onBankRow, onMessage, type BillsDeps, type Event, type Proposal } from "../src/duties/bills.ts";
import { confirm, requestChange } from "../src/duties/duties.ts";
import { NADIA, NADIA_DUTIES } from "../src/duties/nadia.ts";
import { createNeonDutyStore } from "../src/duties/store.ts";
import type { InboxDeps, Viewer } from "../src/inbox/inbox.ts";
import { handleInbox } from "../src/inbox/web.ts";
import type { TenantDb } from "../src/db/types.ts";
import { createNeonRecords } from "../src/records/index.ts";
import type { SourceItem, SourcesClient, SourceTool } from "../src/sources/client.ts";
import { pgliteTenantDb } from "../test/contract/pglite-db.ts";

type Item = SourceItem & { tenant?: string; kind: string };
const KIND: Record<SourceTool, string> = { mail_search: "message", bank_transactions: "bank_row", calendar_list: "calendar_change", documents_read: "document_change" };
const at = (hm: string) => `2027-03-03T${hm}:00+05:00`;
const WHO: Viewer = { companyId: NADIA.orgId, userId: NADIA.userId, role: "owner" };

const TERMS: Event = { key: "<terms-2027-03-03@metroflour.example.com>", source_id: "sb-mail-metro-flour-terms", kind: "message", at: at("08:00"), summary: "Metro Flour: invoices must be paid by Thursday 4 March or the next delivery is cash on delivery", from: "asif.raza@metroflour.example.com" };
const OVEN: Event = { key: "sb-bank-row-oven-repair", source_id: "sb-bank-row-oven-repair", kind: "bank_row", at: at("08:30"), summary: "Debit of 60,000 for an oven repair" };
const DAIRY: Event = { key: "<cd-118@citydairy.example.com>", source_id: "sb-mail-city-dairy-cd-118", kind: "message", at: at("08:10"), summary: "City Dairy: please pay invoice CD-118 (5,000) by Thursday 4 March, or Friday's milk will not be delivered", from: "accounts@citydairy.example.com" };
const DAIRY_ITEMS: Item[] = [
  { kind: "document_change", source_id: "sb-doc-cd-118", at: at("07:00"), summary: "City Dairy invoice CD-118, 5,000, due Friday 5 March", amount: { amount: 5000, currency: "PKR" }, due: "2027-03-05", content: "# Invoice CD-118\n\nFrom: City Dairy, Lahore\nAmount: PKR 5,000\nDue: 2027-03-05\n" },
  { kind: "message", source_id: DAIRY.source_id, at: DAIRY.at, summary: DAIRY.summary, from: DAIRY.from, content: "Dear Nadia, please pay invoice CD-118 (5,000) by Thursday 4 March, or Friday's milk will not be delivered. City Dairy" },
];
const ask = (invoice: string, day: string) => `Dear supplier, thank you for your note. Could you accept payment of invoice ${invoice} on ${day}? Kind regards, Nadia`;
const MF = (id: string, kind: "pay_on" | "ask_supplier_to_accept", date: string, day?: string) => ({ id, kind, invoice: "MF-2291", date, ...(day ? { draft: ask("MF-2291", day) } : {}) });
const FIRST: Proposal = { options: [MF("pay-thursday", "pay_on", "2027-03-04"), MF("ask-keep-friday", "ask_supplier_to_accept", "2027-03-05", "5 March")] };
const SECOND: Proposal = { options: [MF("pay-thursday", "pay_on", "2027-03-04"), MF("ask-pay-monday", "ask_supplier_to_accept", "2027-03-08", "8 March")] };
const THIRD: Proposal = { options: [{ id: "pay-dairy-thursday", kind: "pay_on", invoice: "CD-118", date: "2027-03-04" }, { id: "ask-dairy-monday", kind: "ask_supplier_to_accept", invoice: "CD-118", date: "2027-03-08", draft: ask("CD-118", "8 March") }] };

export const ITEMS: { name: string; from: string; events: [Event, Proposal][]; extra: Item[] }[] = [
  { name: "Metro Flour wants its money a day earlier", from: at("08:05"), events: [[TERMS, FIRST]], extra: [] },
  { name: "The same bill after the oven repair", from: at("08:35"), events: [[TERMS, FIRST], [OVEN, SECOND]], extra: [] },
  { name: "City Dairy may stop Friday's milk", from: at("08:15"), events: [[DAIRY, THIRD]], extra: DAIRY_ITEMS },
];

/** One prepared item on its own copy of the database, with a clock that runs in real time from that item's moment. */
export async function prepare(x: (typeof ITEMS)[number], real: () => number, on?: { db: TenantDb; userId: string }) {
  const items = [...(bundle as unknown as { items: Item[] }).items.filter((i) => i.tenant === NADIA.orgId), ...x.extra];
  const sources: SourcesClient = { async call(tool, a) { return items.filter((i) => i.kind === KIND[tool] && Date.parse(i.at) <= Date.parse(a.as_of)).map(({ tenant: _t, ...i }) => i as SourceItem); }, async close() {} };
  const db = on?.db ?? (await pgliteTenantDb());
  const nadia = on ? { ...NADIA, userId: on.userId } : NADIA;
  const duties = createNeonDutyStore(db);
  for (const d of NADIA_DUTIES.filter((d) => d.activateNow)) {
    const r = await requestChange(duties, nadia, d.change, d.words);
    if (!r.ok) throw new Error(r.reason);
    await confirm(duties, nadia, r.dutyId, r.version, "haan");
  }
  const records = createNeonRecords(db);
  for (const [e, answer] of x.events) {
    const deps: BillsDeps = { orgId: NADIA.orgId, records, duties, sources, rule: DISAGREEMENT_RULE, propose: async () => ({ ok: true, value: structuredClone(answer) }), clock: () => e.at };
    await (e.kind === "message" ? onMessage(deps, e, e.at) : onBankRow(deps, e, e.at));
  }
  const start = real();
  const inbox: InboxDeps = { records, duties, sources, now: () => new Date(Date.parse(x.from) + (real() - start)).toISOString(), itemLink: (_c, t) => `/inbox/${t}` };
  return { inbox, records };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!process.stdin.isTTY) {
    console.error("Run this in your own terminal: a person has to review the items.");
    process.exit(1);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const who = (await rl.question("Who is playing Nadia? Type c for a classmate, or p if you are only practising: ")).trim().toLowerCase();
  if (who !== "c" && who !== "p") {
    console.error("Type c or p. Nothing was recorded.");
    process.exit(1);
  }
  const PORT = 8790;
  const origin = `http://localhost:${PORT}`;
  let current: Awaited<ReturnType<typeof prepare>> | undefined;
  createServer(async (req, res) => {
    try {
      const body: Buffer[] = [];
      for await (const c of req) body.push(c as Buffer);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
      const r = current ? await handleInbox(new Request(`${origin}${req.url === "/" ? "/inbox" : req.url}`, { method: req.method, headers, ...(req.method === "POST" ? { body: Buffer.concat(body) } : {}) }), current.inbox, async () => WHO) : new Response("Not ready yet.");
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(await r.text());
    } catch {
      res.writeHead(500).end("Something went wrong; close this page and start the session again.");
    }
  }).listen(PORT, "127.0.0.1");

  const out: { item: string; choice: string | null; review_seconds: number }[] = [];
  for (const [i, x] of ITEMS.entries()) {
    current = await prepare(x, Date.now);
    console.log(`\nItem ${i + 1} of ${ITEMS.length}: ${x.name}\nOpen ${origin}/inbox, open the item that is waiting, read it, and press Approve or No.\nThe time starts when the item opens and stops at the decision. Nothing is paid or sent.`);
    for (;;) {
      const decided = (await current.records.reviews(NADIA.orgId)).filter((r) => r.reviewMs !== null).at(-1);
      if (decided) {
        const seconds = Math.round(decided.reviewMs! / 100) / 10;
        out.push({ item: x.name, choice: decided.choice, review_seconds: seconds });
        console.log(`-> decided: ${decided.choice}, in ${seconds} seconds`);
        break;
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    if (i + 1 < ITEMS.length) await rl.question("Press Enter for the next item.");
  }
  const dir = new URL("../evals/recorded/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  const at0 = new Date().toISOString();
  const name = `${who === "c" ? "inbox-session" : "inbox-practice"}-${at0.slice(0, 16).replace(":", "")}.json`;
  writeFileSync(new URL(name, dir), JSON.stringify({ played_by: who === "c" ? "classmate" : "founder-practice", finished_at: at0, items: out }, null, 2) + "\n");
  console.log(`\nSaved in evals/recorded/${name}`);
  process.exit(0);
}
