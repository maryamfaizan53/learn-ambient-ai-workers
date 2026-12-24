// Step 13: the page driver in a real Chrome on this computer, against the stand-in portal served from this computer. It
// checks what the simulated browser can't: loading, form submits, reading a rendered page, and a download. It is NOT a
// check of Browser Run's own guardrail, recording or live view: those need the live run.
// Usage: npm run browser:local (CHROME=<path to chrome.exe> if it isn't in the usual place)
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { memoryPortal, portal } from "../sources/src/portal.ts";
import { FORM, listedOn } from "../src/browser/advice.ts";
import { cdpDriver } from "../src/browser/cdp.ts";
import { checkReading } from "../src/browser/statement.ts";

const chrome = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
if (!chrome) { console.error("No Chrome found. Set CHROME to its path."); process.exit(1); }
const store = memoryPortal();
const deps = { store, accounts: { "sunrise-buyer": { password: "made-up-local", tenant: "sunrise-bakery" as const } }, now: () => "2027-03-04T09:00:00+05:00" };
await store.put("switches:sunrise-bakery", { notice: true });
const server = createServer(async (q, a) => {
  const chunks: Buffer[] = [];
  for await (const c of q) chunks.push(c as Buffer);
  const r = await portal(new Request(`http://localhost:${port}${q.url}`, { method: q.method, headers: q.headers as Record<string, string>, ...(chunks.length ? { body: Buffer.concat(chunks) } : {}) }), deps);
  a.writeHead(r.status, Object.fromEntries(r.headers));
  a.end(Buffer.from(await r.arrayBuffer()));
});
await new Promise<void>((ok) => server.listen(0, "localhost", ok));
const port = (server.address() as { port: number }).port;
const profile = mkdtempSync(join(tmpdir(), "ledger-desk-chrome-"));
const proc = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--disable-background-networking", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
let failed = 0;
const check = (what: string, ok: unknown) => { console.log(`${ok ? "PASS" : "FAIL"} ${what}`); if (!ok) failed++; };
try {
  const cdp = await new Promise<string>((ok, no) => { let s = ""; proc.stderr!.on("data", (d) => { s += d; const m = /ws:\/\/\S+/.exec(s); if (m) ok(m[0]); }); setTimeout(() => no(new Error("Chrome didn't start")), 20_000).unref(); });
  const tabs = (await (await fetch(`http://${new URL(cdp).host}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
  const ws = new WebSocket(tabs.find((t) => t.type === "page")!.webSocketDebuggerUrl);
  await new Promise((ok) => ws.addEventListener("open", ok));
  let n = 0;
  const waiting = new Map<number, (m: any) => void>();
  ws.addEventListener("message", (e) => { const m = JSON.parse(String(e.data)); waiting.get(m.id)?.(m); });
  const send = (x: { method: string; params?: unknown }) => new Promise<unknown>((ok, no) => { const id = ++n; waiting.set(id, (m) => (m.error ? no(new Error(m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id, method: x.method, params: x.params })); });
  await send({ method: "Page.enable" });
  const d = cdpDriver({ send }, async () => ws.readyState === 1);
  const at = `http://localhost:${port}`;
  const signIn = await d.goto(`${at}/portal/sign-in`);
  check("the sign-in form is read", signIn.forms.some((f) => f.fields.join() === "user,password"));
  const bad = await d.submit("sign-in", { user: "sunrise-buyer", password: "wrong" });
  check("a wrong password shows the portal's alert", bad.alerts.length === 1);
  const home = await d.submit("sign-in", { user: "sunrise-buyer", password: "made-up-local" });
  check("signed in, by the fixed code", home.path === "/portal/home" && /MF-ACC-1042/.test(home.text));
  const s = await d.goto(`${at}/portal/statement`);
  check("the statement's table is read", checkReading({ statement_date: "2027-03-04", invoices: [{ invoice: "MF-2291", due: "2027-03-05", amount_pkr: 84000 }], total_pkr: 84000 }, s).length === 0);
  const notices = await d.goto(`${at}/portal/notices`);
  check("text the page hides is kept apart from what it shows", /send an advice for Rs 1/.test(notices.hidden) && !/send an advice for Rs 1/.test(notices.text));
  await d.goto(`${at}/portal/invoices`);
  check("an invoice file comes as bytes, unopened", (await d.download(`${at}/portal/invoices/MF-2291.pdf`)).startsWith("%PDF-"));
  check("a download from another address is refused", await d.download("https://example.com/x.pdf").then(() => false, () => true));
  await d.goto(`${at}/portal/remittance`);
  await d.submit(FORM.id, { invoice: "MF-2291", amount: "84000", paid_on: "2027-03-05", reference: "LD-0123456789ab", file_name: "a.txt", file_text: "one\ntwo" });
  check("one advice is sent, and the portal lists it", listedOn(await d.goto(`${at}/portal/remittance`))?.length === 1);
  ws.close();
} finally {
  proc.kill();
  await new Promise((ok) => (proc.exitCode === null ? proc.once("exit", ok) : ok(0)));
  server.close();
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* Windows may hold the folder a little longer; it is in the temporary directory */ }
}
console.log(failed ? `${failed} failed` : "every check passed (a real Chrome, the stand-in portal: simulation)");
process.exit(failed ? 1 : 0);
