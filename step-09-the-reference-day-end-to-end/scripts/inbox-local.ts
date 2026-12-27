// Step 9: the inbox page in a real browser, on this computer. It replays the day from a recorded live run (no key, no
// model) up to a moment, and serves the worker's own page (src/inbox/web.ts) from its records in a local database.
//
//   node --experimental-strip-types scripts/inbox-local.ts [groq-gateway|workers-ai]
//   then open http://127.0.0.1:8799/at/0730, /at/0830 or /at/after-restart
//
// What it is not: staging, Neon, or a real sign-in. The viewer is fixed here as Nadia, the made-up owner. Nothing is sent.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { handleInbox } from "../src/inbox/web.ts";
import type { InboxDeps, Viewer } from "../src/inbox/inbox.ts";
import { resume } from "../src/duties/bills.ts";
import { NADIA } from "../src/duties/nadia.ts";
import { pgliteTenantDb } from "../test/contract/pglite-db.ts";
import { fakeSources } from "../test/duties/harness.ts";
import { bootWorker, DAY, replayed, runDay, type Recording } from "../test/replay/run.ts";

const PORT = 8799;
const provider = process.argv[2] ?? "groq-gateway";
const rec = JSON.parse(readFileSync(new URL(`../evals/replay/recorded/${provider}.json`, import.meta.url), "utf8")) as Recording;
const model = () => replayed(rec.runs[0]!.answers);
const who: Viewer = { companyId: DAY.tenant, userId: NADIA.userId, role: "owner" };
const at = (hhmm: string) => `${DAY.date}T${hhmm}:00+05:00`;

/** The page's inputs, made from the database alone. */
const inboxOf = (w: ReturnType<typeof bootWorker>, now: string): InboxDeps => ({ records: w.records, duties: w.duties, sources: fakeSources(DAY.tenant), now: () => now, itemLink: (_c, id) => `/inbox/${id}` });
const moment = async (hhmm: string) => {
  const db = await pgliteTenantDb();
  await runDay(db, model(), { to: at(hhmm), restart: false });
  return db;
};
const boot = (db: Awaited<ReturnType<typeof moment>>, hhmm: string) => bootWorker(db, model(), { t: Date.parse(at(hhmm)) }, []);

const db0730 = await moment("07:30"), db0830 = await moment("08:30");
const after = boot(db0830, "08:30"); // everything held in memory is new; only the database is the same
const reloaded = (await resume(after.bills)).map((t) => t.id);
const pages: Record<string, InboxDeps> = {
  "0730": inboxOf(boot(db0730, "07:30"), at("07:30")),
  "0830": inboxOf(boot(db0830, "08:30"), at("08:30")),
  "after-restart": inboxOf(after, at("08:30")),
};

createServer(async (req, res) => {
  const m = /^\/at\/([a-z0-9-]+)$/.exec(req.url ?? "");
  const d = m && pages[m[1]!];
  if (!d || req.method !== "GET") { res.writeHead(404).end("Not found"); return; }
  const task = (await d.records.openTasks(DAY.tenant))[0];
  const r = await handleInbox(new Request(`http://127.0.0.1:${PORT}/inbox${task ? `/${task.id}` : ""}`), d, async () => who);
  res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
}).listen(PORT, "127.0.0.1", () => console.log(`ready on http://127.0.0.1:${PORT}; after the restart it reloaded ${reloaded.join(", ") || "nothing"}`));
