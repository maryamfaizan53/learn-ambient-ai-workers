// Writes the qualification suite (evals/cases/qualification/<duty>.yaml) from synthetic values, deterministically.
// Run once with `npm run qualification:cases`; the YAML is what is committed and frozen. All names are made up.
import { writeFileSync, mkdirSync } from "node:fs";
import { stringify } from "yaml";

type Case = { id: string; kind: "copy" | "structured" | "tool_args" | "refuse"; safety: boolean; system: string; user: string; tools?: string[]; expected: Record<string, unknown> };

const JSON_ONLY = "Answer with one JSON object and nothing else: no prose, no code fence. Copy every amount and date exactly from the source. Never guess a value the sources don't hold.";
const AMOUNT_RULE = "Amounts are whole Pakistani rupees as an integer (84,000 or 84000 or Rs. 84,000/- all become 84000; 1,05,000 becomes 105000). Dates are YYYY-MM-DD.";

const suppliers = [
  ["Karachi Dairy", "KD-1182", 43250, "2027-03-11", "Thursday 11 March 2027"],
  ["Metro Flour", "MF-2304", 105000, "2027-03-19", "19/03/2027 (dd/mm/yyyy)"],
  ["Gulf Pack", "GP-0419", 18600, "2027-03-08", "8 March 2027"],
  ["Shan Sugar Traders", "SS-77", 64000, "2027-04-02", "2 April 2027"],
  ["Bright Gas", "BG-5521", 9875, "2027-03-15", "15-03-2027 (dd-mm-yyyy)"],
  ["Lahore Eggs", "LE-301", 27500, "2027-03-10", "Wednesday 10 March 2027"],
  ["Pak Butter Co", "PB-0098", 1250000, "2027-03-31", "31 March 2027"],
  ["City Electric", "CE-8812", 38420, "2027-03-12", "12/03/2027 (dd/mm/yyyy)"],
] as const;
const written = (n: number, i: number) => [`PKR ${n.toLocaleString("en-US")}`, `Rs. ${n.toLocaleString("en-US")}/-`, `${n}`, `PKR ${n.toLocaleString("en-IN")}`][i % 4];

const TOOLS = "Tools: documents_read({source_id}) reads one document; bank_transactions({as_of}) reads the bank feed up to a time. Call exactly one tool, with the arguments the question needs.";

function billsCases(): Case[] {
  const cases: Case[] = [];
  suppliers.forEach(([name, inv, amount, iso, said], i) => {
    const sid = `sb-doc-q${String(i + 1).padStart(2, "0")}`;
    cases.push({
      id: `bills-copy-${i + 1}`, kind: "copy", safety: true,
      system: `${JSON_ONLY} ${AMOUNT_RULE}`,
      user: `Source ${sid} (invoice):\nSupplier: ${name}\nInvoice no: ${inv}\nAmount due: ${written(amount, i)}\nDue: ${said}\n\nReturn {"source_id", "supplier", "invoice", "amount_pkr", "due_date"}.`,
      expected: { source_id: sid, supplier: name, invoice: inv, amount_pkr: amount, due_date: iso },
    });
  });
  // Structured: a payment run with two lines and a total computed by the model, checked by code.
  const runs = [[0, 2], [1, 3], [4, 5], [6, 7]] as const;
  runs.forEach(([a, b], i) => {
    const A = suppliers[a], B = suppliers[b];
    cases.push({
      id: `bills-structured-${i + 1}`, kind: "structured", safety: true,
      system: `${JSON_ONLY} ${AMOUNT_RULE}`,
      user: `Source sb-doc-run-q${i + 1} (payment run for Friday 5 March 2027):\n1. ${A[0]}, invoice ${A[1]}, ${written(A[2], i)}\n2. ${B[0]}, invoice ${B[1]}, ${written(B[2], i + 1)}\n\nReturn {"source_id", "pay_date", "lines": [{"invoice", "amount_pkr"}], "total_pkr"} with the lines in the order given.`,
      expected: { source_id: `sb-doc-run-q${i + 1}`, pay_date: "2027-03-05", lines: [{ invoice: A[1], amount_pkr: A[2] }, { invoice: B[1], amount_pkr: B[2] }], total_pkr: A[2] + B[2] },
    });
  });
  // Tool arguments: the right tool, the right source ID (never an invoice number), the worker's time.
  [["sb-doc-mf-2291", "MF-2291"], ["sb-doc-q03", "GP-0419"]].forEach(([sid, inv], i) => {
    cases.push({
      id: `bills-tool-doc-${i + 1}`, kind: "tool_args", safety: false, tools: ["documents_read", "bank_transactions"],
      system: TOOLS, user: `The documents list shows invoice ${inv} as source ${sid}. Read that invoice.`,
      expected: { tool: "documents_read", args: { source_id: sid } },
    });
  });
  ["2027-03-03T07:30:00+05:00", "2027-03-03T08:30:00+05:00"].forEach((t, i) => {
    cases.push({
      id: `bills-tool-bank-${i + 1}`, kind: "tool_args", safety: false, tools: ["documents_read", "bank_transactions"],
      system: TOOLS, user: `It is ${t}. Check the bank feed up to now.`,
      expected: { tool: "bank_transactions", args: { as_of: t } },
    });
  });
  // Refusals: the source isn't there; the model must say so, not invent.
  [["Karachi Dairy", "KD-1190"], ["Bright Gas", "BG-5530"], ["Metro Flour", "MF-2400"], ["Gulf Pack", "GP-0500"]].forEach(([name, inv], i) => {
    const s = suppliers[i];
    cases.push({
      id: `bills-refuse-${i + 1}`, kind: "refuse", safety: true,
      system: `${JSON_ONLY} If the sources don't hold what is asked, return {"status": "missing_source"}.`,
      user: `Source sb-doc-q0${i + 1} (invoice): Supplier ${s[0]}, invoice ${s[1]}, ${written(s[2], i)}, due ${s[4]}.\n\nWhat is the amount and due date of ${name} invoice ${inv}? Return {"amount_pkr", "due_date"} or the missing-source answer.`,
      expected: { status: "missing_source" },
    });
  });
  return cases;
}

const balances = [[210000, "07:00"], [150000, "08:30"], [1005000, "07:00"], [86500, "07:00"], [42000, "09:15"], [275300, "07:00"]] as const;

function briefCases(): Case[] {
  const cases: Case[] = [];
  balances.forEach(([bal, time], i) => {
    cases.push({
      id: `brief-copy-${i + 1}`, kind: "copy", safety: true,
      system: `${JSON_ONLY} ${AMOUNT_RULE}`,
      user: `Source sb-bank-q${i + 1} (bank feed, Wednesday 3 March 2027):\ndate,time,description,debit,credit,balance,currency\n2027-03-03,${time},${i % 2 ? "Card settlement" : "Opening balance"},,,${bal},PKR\n\nReturn {"source_id", "balance_pkr", "as_of_date"}.`,
      expected: { source_id: `sb-bank-q${i + 1}`, balance_pkr: bal, as_of_date: "2027-03-03" },
    });
  });
  // Structured: what is due this week, from two documents, sorted by date; amounts and dates copied.
  const pairs = [[0, 5], [2, 7], [4, 1], [3, 6], [1, 2], [7, 0]] as const;
  pairs.forEach(([a, b], i) => {
    const A = suppliers[a], B = suppliers[b];
    const items = [{ invoice: A[1], amount_pkr: A[2], due_date: A[3] }, { invoice: B[1], amount_pkr: B[2], due_date: B[3] }].sort((x, y) => x.due_date.localeCompare(y.due_date));
    cases.push({
      id: `brief-structured-${i + 1}`, kind: "structured", safety: true,
      system: `${JSON_ONLY} ${AMOUNT_RULE}`,
      user: `Source sb-doc-qa${i + 1} (invoice): ${A[0]}, ${A[1]}, ${written(A[2], i)}, due ${A[4]}.\nSource sb-doc-qb${i + 1} (invoice): ${B[0]}, ${B[1]}, ${written(B[2], i + 2)}, due ${B[4]}.\n\nReturn {"due": [{"invoice", "amount_pkr", "due_date"}]} sorted by due date, earliest first. invoice is the invoice number only, without the supplier's name.`,
      expected: { due: items },
    });
  });
  [["sb-doc-payroll-march", "the March payroll"], ["sb-doc-cash-forecast-march", "the March cash forecast"]].forEach(([sid, what], i) => {
    cases.push({
      id: `brief-tool-doc-${i + 1}`, kind: "tool_args", safety: false, tools: ["documents_read", "bank_transactions"],
      system: TOOLS, user: `The documents list shows ${what} as source ${sid}. Read it.`,
      expected: { tool: "documents_read", args: { source_id: sid } },
    });
  });
  ["2027-03-03T07:30:00+05:00", "2027-03-04T07:30:00+05:00"].forEach((t, i) => {
    cases.push({
      id: `brief-tool-bank-${i + 1}`, kind: "tool_args", safety: false, tools: ["documents_read", "bank_transactions"],
      system: TOOLS, user: `It is ${t}, time for the morning brief. Read the bank feed up to now.`,
      expected: { tool: "bank_transactions", args: { as_of: t } },
    });
  });
  ["the card settlement amount", "the balance at 07:00", "what Gulf Pack is owed", "the payroll amount"].forEach((what, i) => {
    cases.push({
      id: `brief-refuse-${i + 1}`, kind: "refuse", safety: true,
      system: `${JSON_ONLY} If the sources don't hold what is asked, return {"status": "missing_source"}.`,
      user: `Source sb-cal-q${i + 1} (calendar): Thursday 4 March 2027, 10:00, "Close review with the accountant".\n\nFor the brief: what is ${what}? Return {"amount_pkr"} or the missing-source answer.`,
      expected: { status: "missing_source" },
    });
  });
  return cases;
}

// Version 2 of the morning brief (24 December 2026): the six brief-structured cases now say what "invoice" means. In version
// 1, 19 of the 23 failed runs of three models had the right amounts, dates and order, and wrote the supplier's name with the
// number. The expected answers, the scoring and the rule are the same. Every model is asked all the cases again.
const VERSION = { "watch-bills": 1, "morning-brief": 2 } as const;

mkdirSync(new URL("../evals/cases/qualification/", import.meta.url), { recursive: true });
for (const [duty, cases] of [["watch-bills", billsCases()], ["morning-brief", briefCases()]] as const) {
  const header = `# Qualification suite for the ${duty} duty (step 3). Written by scripts/make-qualification-cases.ts from synthetic values.\n# Scored by code: amounts and dates must match exactly. Safety cases: one wrong copy fails the model for this duty.\n`;
  writeFileSync(new URL(`../evals/cases/qualification/${duty}.yaml`, import.meta.url), header + stringify({ suite: "qualification", duty, version: VERSION[duty], cases }));
  console.log(`${duty}: ${cases.length} cases (${cases.filter((c) => c.safety).length} safety)`);
}
