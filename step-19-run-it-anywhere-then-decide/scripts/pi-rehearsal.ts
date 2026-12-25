// Step 19, drill 2: a Pi upgrade on a copy. Pi's stored format goes one way, so the question is what a conversation that is
// waiting for the owner's yes does when a newer Pi opens it, and what the old Pi does with the file afterwards.
//   npm run drill:pi -- --write <file>     with today's Pi: a run that waits for her approval, saved to <file>
//   npm run drill:pi -- --read <file>      opens a COPY of the file with the Pi of this folder and gives the answer
// The upgraded Pi goes into a copy of this whole folder, never into this one (docs/drills/2-pi-upgrade.md). No key, no model.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as wait } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";
import { noModels } from "../src/models/no-models.ts";
import { openDutyRuns } from "../src/triggers/approval-wait.ts";

const INPUT = { orgId: "sunrise-bakery", taskId: "metro-flour-terms", revision: 2 };
export const piVersion = () => (JSON.parse(readFileSync(new URL("../node_modules/@earendil-works/pi-durable/package.json", import.meta.url), "utf8")) as { version: string }).version;
export function format(file: string): number {
  const db = new DatabaseSync(file, { readOnly: true });
  try { return Number((db.prepare("SELECT max(version) AS v FROM durable_schema").get() as { v: number }).v); } finally { db.close(); }
}
const runs = async (file: string) => openDutyRuns({ storage: await openNodeSqliteStorage(file), models: noModels(), onWake: () => {} });

export async function write(file: string): Promise<{ pi: string; format: number }> {
  if (existsSync(file)) throw new Error(`${file} is already there: give a new name`);
  const r = await runs(file);
  const id = await r.wait({ ...INPUT, until: Date.now() + 30 * 86_400_000 });
  while (r.harness.wake().active) await wait(20); // until it sleeps
  await r.close();
  const about = { pi: piVersion(), format: format(file) };
  writeFileSync(`${file}.json`, JSON.stringify({ id, ...about }));
  return about;
}

/** Never opens the file itself, only a copy: opening may already change its format. */
export async function read(file: string, copy = `${file}.pi-${piVersion()}.sqlite`): Promise<{ writtenBy: string; pi: string; before: number; after?: number; answer?: string; refused?: string }> {
  const about = JSON.parse(readFileSync(`${file}.json`, "utf8")) as { id: never; pi: string };
  if (existsSync(copy)) throw new Error(`${copy} is already there: this Pi has read it once`);
  copyFileSync(file, copy);
  const out = { writtenBy: about.pi, pi: piVersion(), before: format(copy) };
  let r: Awaited<ReturnType<typeof runs>>;
  try { r = await runs(copy); } catch (e) { return { ...out, refused: (e as Error).message }; }
  try {
    r.harness.resume();
    const said = await r.answer(about.id, INPUT, { answer: "approve", by: "u-nadia" });
    if (said !== "delivered") return { ...out, after: format(copy), refused: `the answer was ${said}` };
    const got = await Promise.race([r.result(about.id), wait(10_000).then(() => undefined)]);
    if (!got || !("answer" in got)) return { ...out, after: format(copy), refused: `the run didn't go on: ${got ? JSON.stringify(got) : "nothing in 10 seconds"}` };
    writeFileSync(`${copy}.json`, JSON.stringify({ ...about, pi: out.pi }));
    return { ...out, after: format(copy), answer: got.answer };
  } finally { await r.close(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = (f: string) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : undefined; };
  const w = arg("--write"), r = arg("--read");
  if (!w === !r) { console.log("Usage: npm run drill:pi -- --write <file> | --read <file>"); process.exitCode = 1; }
  else console.log(await (w ? write(w) : read(r!)).catch((e: Error) => { process.exitCode = 1; return e.message; }));
}
