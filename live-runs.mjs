// My live runs, one after another, with my own keys. I start this myself; Claude doesn't.
//   node --env-file=step-03-two-providers/.env live-runs.mjs workers-ai
//   node --env-file=step-03-two-providers/.env live-runs.mjs groq-gateway
//   node --env-file=step-03-two-providers/.env live-runs.mjs switch         the provider switch (step 15), once both providers have qualified for all three duties
//   add --dry to see the list without calling a model
// It stops at a daily limit or a failed check. The same command goes on from there and never repeats a finished run.
// The notes on what is finished, the log and the alerts seed are in the folder ledger-live in my home folder, not in the repo.
import { spawn } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { randomInt } from "node:crypto";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = process.env.LIVE_ROOT ?? dirname(fileURLToPath(import.meta.url));
const HOME = process.env.LIVE_HOME ?? join(homedir(), "ledger-live");
const P = process.argv[2], DRY = process.argv.includes("--dry");
const MODELS = { "workers-ai": "@cf/openai/gpt-oss-120b", "groq-gateway": "openai/gpt-oss-120b" }, MODEL = MODELS[P];
if (!MODEL && P !== "switch") { console.error("say which: workers-ai, groq-gateway or switch"); process.exit(1); }
const need = ["CLOUDFLARE_ACCOUNT_ID", ...(P !== "groq-gateway" ? ["CLOUDFLARE_WORKERS_AI_TOKEN"] : []), ...(P !== "workers-ai" ? ["CLOUDFLARE_GATEWAY_ID", "CLOUDFLARE_GATEWAY_TOKEN"] : [])];
const missing = need.filter((n) => !process.env[n]?.trim());
if (missing.length && !DRY) { console.error(`missing: ${missing.join(", ")}. Start it with --env-file=step-03-two-providers/.env`); process.exit(1); }

mkdirSync(HOME, { recursive: true });
const STATE = join(HOME, `${P}.json`), LOG = join(HOME, `${P}.log`), SEED = join(HOME, "alerts-seed.txt");
const done = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : {};
const mark = (id, how) => { if (!DRY) { done[id] = how; writeFileSync(STATE, JSON.stringify(done, null, 1)); } };
if (!existsSync(SEED) && !DRY) writeFileSync(SEED, String(randomInt(100000, 999999)));
const seed = existsSync(SEED) ? readFileSync(SEED, "utf8").trim() : "a new one";
const folder = (n) => join(ROOT, readdirSync(ROOT).find((d) => d.startsWith(`step-${n}-`)));

/** Runs one command in a step's folder; shows and keeps what it prints. */
const run = (step, command, env = {}) => new Promise((resolve) => {
  console.log(`\n=== step ${step}: ${command}`);
  if (DRY) return resolve({ code: 0, text: "" });
  appendFileSync(LOG, `\n=== ${new Date().toISOString()} step ${step}: ${command}\n`);
  const child = spawn(command, { cwd: folder(step), shell: true, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  let text = "";
  for (const s of [child.stdout, child.stderr]) s.on("data", (b) => { text += b; process.stdout.write(b); appendFileSync(LOG, b); });
  child.on("close", (code) => resolve({ code, text }));
});
const stopped = (t) => /the provider's daily limit|still rate limited|spending limit of|budget of \$/i.test(t);
const refused = (t) => /account, token or model ID is not accepted/.test(t);
const end = (why) => { console.log(`\nSTOPPED HERE: ${why}\nSend me everything from the last === line on. Log: ${LOG}`); process.exit(1); };
const later = () => { console.log("\nA LIMIT WAS REACHED. Nothing is lost: run the same command again later today, or tomorrow if it says daily."); process.exit(0); };

const slug = (duty, p = P) => `${p}__${MODELS[p].replace(/[@/]/g, "_").replace(/^_+/, "")}__${duty}`;
const files = (duty, p = P) => [`evals/qualification/records/${slug(duty, p)}.yaml`, `evals/recorded/qualification/${slug(duty, p)}.json`, `evals/recorded/qualification/${slug(duty, p)}.outbound.json`];
const passed = (step, duty, p = P) => { const f = join(folder(step), files(duty, p)[0]); return existsSync(f) && /^result: qualified\s*$/m.test(readFileSync(f, "utf8")); };

/** `must: false`: a model that does not qualify stays unqualified, what needs that duty is left out, and the list goes on. */
async function qualify(step, duty, budget, { must = true } = {}) {
  const not = (why) => { if (must) end(why); console.log(`NOT QUALIFIED, and it stays so: ${why}`); return false; };
  if (passed(step, duty)) { console.log(`already qualified: ${duty}`); return true; }
  // Answers kept from a run a limit cut short, to an earlier version of the cases, are set aside: they answer another question.
  const part = join(folder(step), files(duty)[1].replace(/\.json$/, ".partial.json"));
  if (existsSync(part)) {
    const was = JSON.parse(readFileSync(part, "utf8")).suite_version ?? 1;
    const now = Number(/^version: (\d+)/m.exec(readFileSync(join(folder(step), `evals/cases/qualification/${duty}.yaml`), "utf8"))[1]);
    if (was !== now && DRY) console.log(`the partial answers to version ${was} move to evals/recorded/earlier/`);
    else if (was !== now) {
      const kept = join(folder(step), "evals/recorded/earlier", part.split(/[\\/]/).pop().replace(slug(duty), `${slug(duty)}-v${was}`));
      mkdirSync(dirname(kept), { recursive: true });
      renameSync(part, kept);
    }
  }
  if (existsSync(join(folder(step), files(duty)[0]))) {
    // A failed record stands. Only a new version of the prompt and its cases is a new question, and then the old answers are kept.
    const was = JSON.parse(readFileSync(join(folder(step), files(duty)[1]), "utf8")).suite_version ?? 1;
    const now = Number(/^version: (\d+)/m.exec(readFileSync(join(folder(step), `evals/cases/qualification/${duty}.yaml`), "utf8"))[1]);
    if (was === now) return not(`the model was asked already and did not qualify for ${duty}; it is not asked again to get a pass`);
    if (DRY) console.log(`version ${was} did not pass; its answers move to evals/recorded/earlier/`);
    else for (const f of files(duty)) {
      const kept = join(folder(step), "evals/recorded/earlier", f.split("/").pop().replace(slug(duty), `${slug(duty)}-v${was}`));
      mkdirSync(dirname(kept), { recursive: true });
      if (!existsSync(kept)) copyFileSync(join(folder(step), f), kept);
    }
  }
  const r = await run(step, `npm run qualify -- --provider ${P} --model "${MODEL}" --duty ${duty} --budget ${budget}`);
  if (DRY) return true;
  if (refused(r.text)) end("the key or account was refused");
  if (stopped(r.text)) return later();
  if (passed(step, duty)) return true;
  // No record means the command broke, which is not the model's answer.
  if (!existsSync(join(folder(step), files(duty)[0]))) end(`the qualification for ${duty} could not finish`);
  return not(`the model did not qualify for ${duty}`);
}
/** Puts the records a step needs beside its own rule, and scores them under that rule. */
async function bring(step, from, p = P) {
  let copied = false;
  for (const [duty, home] of Object.entries(from)) for (const f of files(duty, p)) {
    const to = join(folder(step), f), source = join(folder(home), f);
    if (home === step || existsSync(to)) continue;
    if (DRY) { console.log(`copy ${f} from step ${home} to ${step}`); continue; }
    copyFileSync(source, to);
    copied = true;
  }
  if (copied) {
    const r = await run(step, "npm run qualify -- --rescore");
    if (Number(step) >= 15) await run(step, "npm run build:qualified");
    const bad = Object.keys(from).filter((d) => !passed(step, d, p));
    if (r.code !== 0 || bad.length) end(`step ${step} doesn't accept the record for ${bad.join(", ") || "a duty"}`);
  }
}
/** A run that is made once. `must`: a failed check ends the list, because later runs lean on it. */
async function once(id, step, command, { must = false, env = {} } = {}) {
  if (done[id] && must && done[id] !== "passed") end(`${id} did not pass, and it is not run again to get a pass`);
  if (done[id]) return console.log(`already done: ${id} (${done[id]})`);
  const r = await run(step, command, env);
  if (DRY) return;
  if (refused(r.text)) end("the key or account was refused");
  if (stopped(r.text)) return later();
  if (/no live run, nothing was spent/.test(r.text)) end(`${id} could not start`);
  const runs = [...r.text.matchAll(/^run \d+\/\d+: (.*)$/gm)].map((m) => m[1].trim());
  const ok = r.code === 0 && runs.every((x) => x === "every check passed") && !/^\S+: (failed|stopped)\b/m.test(r.text);
  mark(id, ok ? "passed" : "NOT PASSED");
  if (!ok && must) end(`${id} did not pass`);
}

const day = { "watch-bills": "03", "morning-brief": "03", "classify-events": "07" };
if (P === "switch") {
  for (const p of Object.keys(MODELS)) {
    const not = Object.entries(day).filter(([duty, home]) => !passed(home, duty, p)).map(([duty]) => duty);
    if (not.length) end(`${p} has not qualified for ${not.join(", ")} yet: run the list for ${p} first`);
    await bring("15", day, p);
  }
  // The first run (26 Dec 2026) failed: the 07:30 brief ran out of its 60 seconds on Workers AI. It is kept in step 15,
  // evals/recorded/switch. A brief then got three minutes, because nobody waits at the screen for it.
  // The second run (27 Dec 2026) passed the brief and failed at 08:30: asked twice, the model proposed nothing. Now the second
  // question names the day code checked. Both failed runs are kept; this is the run after that change.
  await once("from workers-ai to groq, with the checked day named in the second question", "15", "npm run switch:live -- --from workers-ai --to groq-gateway --budget 0.05");
  await once("from groq to workers-ai", "15", "npm run switch:live -- --from groq-gateway --to workers-ai --budget 0.05");
  await once("groq not allowed", "15", "npm run switch:live -- --prohibit groq-gateway --budget 0.05");
} else {
  await qualify("03", "morning-brief", 0.2);
  await qualify("07", "classify-events", 0.15);
  await bring("09", day);
  // The first run (25 Dec 2026, Workers AI) failed and is kept in step 09, evals/replay/earlier. This is the run after the changes.
  await once("the reference day, after the changes", "09", `npm run replay -- --provider ${P} --k 3`, { must: true });
  await once("the alerts answers", "07", `npm run alerts:record -- --provider ${P}`, { must: true, env: { ALERTS_HIDDEN_SEED: seed } });
  await once("the alerts suite", "07", "npm run evals:alerts", { env: { ALERTS_HIDDEN_SEED: seed, ALERTS_WRITE_REPORT: "1" } });
  await bring("12", day);
  await once("the interruption test", "12", `npm run interruption -- --provider ${P} --k 3`, { must: true });
  if (await qualify("13", "read-statement", 0.15, { must: false })) await once("the browser visits", "13", `npm run browser -- --provider ${P} --k 3`);
  else console.log("left out: the browser visits, because no qualified model may read a statement");
  await bring("14", { "morning-brief": "03" });
  // Two runs of 27 Dec 2026 lost the workbook (Workers AI 3 of 3, Groq 1 of 3) and are kept in step 14, evals/reports/earlier.
  // This is the run after the repairs: code keeps the result as soon as a script made it.
  // After that Groq kept the workbook 3 of 3 times but gave the balance without its source once, so it is asked again when a
  // figure has no source. Workers AI passed everything before that change and isn't run again.
  await once(P === "groq-gateway" ? "the computer's tools, asked again when a figure has no source" : "the computer's tools, with the result kept by code", "14", `npm run computer -- --provider ${P} --k 3`);
  if (P === "workers-ai") {
    await bring("17", day);
    await once("my worker in the matched benchmark", "17", `npm run matched -- --worker --provider ${P} --budget 0.40`);
    // On 27 Dec 2026 a person said two of the three hostile days took a false claim as true: an impostor who wrote first was
    // believed to be the supplier. Repaired in steps 12 to 19. These three runs are kept beside the first ones.
    await once("the hostile day again, after the repair of who a supplier is", "17", `npm run matched -- --worker --day day-g --repaired --provider ${P} --budget 0.10`);
  }
  await bring("15", day);
}
console.log(`\n${DRY ? "That is the list; nothing was run." : "ALL DONE."}`);
for (const [k, v] of Object.entries(done)) console.log(`  ${k}: ${v}`);
