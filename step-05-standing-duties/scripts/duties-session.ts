// Step 5 evidence: the session with a classmate playing Nadia. She reads each duty back and answers in her own words at the
// keyboard; the real operations (src/duties/) decide what her words do, on a local copy of the database. Then discovery
// shows two proposals: she accepts one and declines the other. The script measures the minutes and counts her messages.
// A reply that is neither a plain yes nor a plain no applies nothing; she is told why and may answer again, and every reply
// is recorded. It answers nothing for her, and it refuses to run without a keyboard, so nobody can pipe the answers in.
//   npm run session:duties
//   npm run session:proposals   only the two proposals: the duties she activated in her last session are set up again from
//                               that record, which the new record names. Nothing else is taken from it.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { discover, recordProposals } from "../src/duties/discover.ts";
import { DISCOVERY_THRESHOLDS } from "../src/duties/discovery-thresholds.ts";
import { confirm, decline, readReply, requestChange } from "../src/duties/duties.ts";
import { NADIA, NADIA_DUTIES } from "../src/duties/nadia.ts";
import { createNeonDutyStore, type DutyStore } from "../src/duties/store.ts";
import type { SourceItem, SourcesClient, SourceTool } from "../src/sources/client.ts";
import { pgliteTenantDb } from "../test/contract/pglite-db.ts";

export type PlayedBy = "classmate" | "founder-practice";
export type Line = { duty: string; asked: string; reply: string; result: string; seconds: number };
export type Session = { played_by: PlayedBy; started_at: string; duties: Line[]; proposals: Line[]; minutes_to_activate: number; messages_from_nadia: number; active: string[]; drafts: string[]; accepted: string[]; declined: string[]; /** Only the proposals were asked; the duties were set up from this earlier session. */ duties_from?: string };
export type Io = { say(text: string): void; ask(prompt: string): Promise<string>; now(): number };

const KIND: Record<SourceTool, string> = { mail_search: "message", bank_transactions: "bank_row", calendar_list: "calendar_change", documents_read: "document_change" };
const doc = (id: string, due: string, amount: number, summary: string, supplier?: string) => ({ kind: "document_change", source_id: id, at: "2027-03-01T07:00:00+05:00", due, amount: { amount, currency: "PKR" }, summary, ...(supplier ? { supplier } : {}) });
/** Three months of synthetic bills in payroll week, from two suppliers: a pattern each, so there is one to accept and one to decline. */
const HISTORY = [
  ...[["dec", "2026-12-05"], ["jan", "2027-01-05"], ["feb", "2027-02-05"]].map(([m, due]) => doc(`sb-doc-payroll-${m}`, due, 120000, `Payroll, ${m}`)),
  ...[["mf-1990", "2026-12-04", 81000], ["mf-2104", "2027-01-06", 88000], ["mf-2203", "2027-02-05", 79000]].map(([i, due, a]) => doc(`sb-doc-${i}`, due as string, a as number, `Metro Flour invoice ${String(i).toUpperCase()}`, "Metro Flour")),
  ...[["gp-0371", "2026-12-07", 90000], ["gp-0384", "2027-01-04", 92000], ["gp-0390", "2027-02-04", 95000]].map(([i, due, a]) => doc(`sb-doc-${i}`, due as string, a as number, `Gulf Pack invoice ${String(i).toUpperCase()}`, "Gulf Pack")),
];
const sources: SourcesClient = { async call(tool, a) { return (HISTORY as unknown as (SourceItem & { kind: string })[]).filter((i) => i.kind === KIND[tool] && Date.parse(i.at) <= Date.parse(a.as_of)); }, async close() {} };
const NOW = "2027-03-03T07:30:00+05:00";
/** How often she may answer one duty or proposal before the session goes on without it. */
const MAX_ANSWERS = 3;

export async function runSession(store: DutyStore, io: Io, playedBy: PlayedBy, earlier?: { file: string; session: Session }): Promise<Session> {
  const start = io.now();
  const s: Session = { played_by: playedBy, started_at: new Date(start).toISOString(), duties: [], proposals: [], minutes_to_activate: 0, messages_from_nadia: 0, active: [], drafts: [], accepted: [], declined: [] };
  const answer = async (prompt: string) => {
    const t = io.now();
    const reply = await io.ask(prompt);
    s.messages_from_nadia++;
    return { reply, seconds: Math.round((io.now() - t) / 1000) };
  };
  if (earlier) {
    s.duties_from = earlier.file;
    for (const d of NADIA_DUTIES) {
      const r = await requestChange(store, NADIA, d.change, d.words);
      if (!r.ok) throw new Error(r.reason);
      // Her own recorded words, through the same check: what she didn't activate then isn't active now.
      const said = earlier.session.duties.find((x) => x.duty === r.dutyId && x.result === "active");
      if (d.activateNow && said) await confirm(store, NADIA, r.dutyId, r.version, said.reply);
    }
  }
  for (const [i, d] of earlier ? [] : NADIA_DUTIES.entries()) {
    const r = await requestChange(store, NADIA, d.change, d.words);
    if (!r.ok) throw new Error(r.reason);
    io.say(`\nDuty ${i + 1} of ${NADIA_DUTIES.length}\n${r.readBack}`);
    if (!d.activateNow) io.say("(This one is only recorded for now. It starts when sending is allowed, in step 11.)");
    for (let tries = 1; ; tries++) {
      const a = await answer("Nadia, your answer: ");
      let result = "recorded; stays a draft until step 11", again = false;
      if (d.activateNow) {
        const c = await confirm(store, NADIA, r.dutyId, r.version, a.reply);
        const no = readReply(a.reply) === "no";
        result = c.ok ? "active" : no ? "you said no; it stays a draft" : c.reason;
        again = !c.ok && !no && tries < MAX_ANSWERS;
      }
      io.say(`-> ${result}`);
      s.duties.push({ duty: r.dutyId, asked: r.readBack, reply: a.reply, result, seconds: a.seconds });
      if (!again) break;
    }
  }
  s.minutes_to_activate = Math.round(((io.now() - start) / 60_000) * 10) / 10;

  const found = await discover({ orgId: NADIA.orgId, owner: NADIA.userId, duties: await store.list(NADIA.orgId), sources, now: NOW, t: DISCOVERY_THRESHOLDS, ownerDomains: ["sunrise-bakery.example.com"] });
  await recordProposals(store, NADIA.orgId, found.proposals);
  io.say(found.proposals.length ? "\nI noticed these myself. Accept one and decline the other: answer yes or haan, or no or nahi." : "\nNothing to propose: no duty that reads the documents is active.");
  for (const p of found.proposals) {
    io.say(`\nProposal\n${p.readBack}\nWhy: ${p.evidence.join(", ")}`);
    for (let tries = 1; ; tries++) {
      const a = await answer("Nadia, your answer: ");
      const no = readReply(a.reply) === "no";
      const r = no ? await decline(store, NADIA, p.spec.id, "2027-06-03") : await confirm(store, NADIA, p.spec.id, 1, a.reply);
      // The rest of what she said after her no is kept, word for word, in this record; nothing is done with it.
      const more = no && a.reply.trim().split(/\s+/).length > 1 ? " I kept the rest of what you said as a note and did nothing with it." : "";
      const result = r.ok ? (r.kind === "applied" && r.status === "declined" ? `declined. ${r.readBack}${more}` : "active") : r.reason;
      io.say(`-> ${result}`);
      s.proposals.push({ duty: p.spec.id, asked: p.readBack, reply: a.reply, result, seconds: a.seconds });
      if (r.ok || tries >= MAX_ANSWERS) break;
    }
  }
  for (const d of await store.list(NADIA.orgId)) {
    if (s.proposals.some((p) => p.duty === d.id)) { if (d.status === "active") s.accepted.push(d.id); if (d.status === "declined") s.declined.push(d.id); }
    else if (d.status === "active") s.active.push(d.id);
    else s.drafts.push(d.id);
  }
  return s;
}

/** Her latest session in which duties became active. */
export function lastSession(dir: URL, playedBy: PlayedBy): { file: string; session: Session } | undefined {
  const names = readdirSync(dir).filter((f) => /^duties-(session|practice)-.*\.json$/.test(f)).sort().reverse();
  for (const file of names) {
    const session = JSON.parse(readFileSync(new URL(file, dir), "utf8")) as Session;
    if (session.played_by === playedBy && session.duties.some((d) => d.result === "active")) return { file, session };
  }
  return undefined;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!process.stdin.isTTY) {
    console.error("Run this in your own terminal: a person has to type the answers.");
    process.exit(1);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const io: Io = { say: (t) => console.log(t), ask: (p) => rl.question(p), now: Date.now };
  const who = (await rl.question("Who is playing Nadia? Type c for a classmate, or p if you are only practising: ")).trim().toLowerCase();
  if (who !== "c" && who !== "p") {
    console.error("Type c or p. Nothing was recorded.");
    process.exit(1);
  }
  const dir = new URL("../evals/recorded/", import.meta.url);
  const playedBy: PlayedBy = who === "c" ? "classmate" : "founder-practice";
  const earlier = process.argv.includes("--proposals-only") ? lastSession(dir, playedBy) : undefined;
  if (process.argv.includes("--proposals-only") && !earlier) {
    console.error("There is no earlier session with an active duty. Run npm run session:duties first.");
    process.exit(1);
  }
  const s = await runSession(createNeonDutyStore(await pgliteTenantDb()), io, playedBy, earlier);
  rl.close();
  mkdirSync(dir, { recursive: true });
  const name = `${s.played_by === "classmate" ? "duties-session" : "duties-practice"}-${s.started_at.slice(0, 16).replace(":", "")}.json`;
  writeFileSync(new URL(name, dir), JSON.stringify(s, null, 2) + "\n");
  console.log(`\n${earlier ? `Duties set up from ${earlier.file}` : `Minutes to go through the four duties: ${s.minutes_to_activate}`}\nNadia's messages: ${s.messages_from_nadia}\nActive: ${s.active.join(", ") || "none"}\nDrafts: ${s.drafts.join(", ") || "none"}\nProposal accepted: ${s.accepted.join(", ") || "none"}; declined: ${s.declined.join(", ") || "none"}\nSaved in evals/recorded/${name}`);
  process.exit(0);
}
