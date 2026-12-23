export {};
// Step 35 load test: ten times pilot volume on STAGING, with the made-up "Staging Test Shop" only.
// Pilot volume: 5 shops x about 3 entries a day = 15; ten times = 150 entries, sent in one burst (worst case:
// every shop at closing time), 5 at a time. Each entry is proposed and confirmed through the API (no model
// call, so no Groq tokens), then the balance is read. Prints timings and failures, never the token or email.
// Usage: npm run load-test -- [entries=150] [concurrency=5]   (needs STAGING_URL, STAGING_EMAIL, STAGING_PASSWORD)
const URL_ = process.env.STAGING_URL, EMAIL = process.env.STAGING_EMAIL, PASSWORD = process.env.STAGING_PASSWORD;
const N = Number(process.argv[2] ?? 150), C = Number(process.argv[3] ?? 5);
if (!URL_ || !EMAIL || !PASSWORD) { console.log("Add STAGING_URL, STAGING_EMAIL and STAGING_PASSWORD to .env first (as for staging-smoke)."); process.exit(1); }
if (/prod/i.test(URL_)) { console.log("This looks like production. Refusing."); process.exit(1); }

let token = "";
async function call(path: string, body?: unknown): Promise<{ status: number; json: any }> {
  try { return await callOnce(path, body); } catch (e) { return { status: 0, json: { error: (e as Error).name === "TimeoutError" ? "timeout 30s" : "network" } }; }
}
async function callOnce(path: string, body?: unknown) {
  const r = await fetch(`${URL_}${path}`, { signal: AbortSignal.timeout(30_000), method: body === undefined ? "GET" : "POST", headers: { "content-type": "application/json", origin: URL_!, ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = r.headers.get("set-auth-token"); if (t) token = t;
  let json: any = null; try { json = await r.json(); } catch { /* not json */ }
  return { status: r.status, json };
}
const pct = (xs: number[], p: number) => xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor((p / 100) * xs.length))] : 0;

// Setup calls only (sign-in, finding the shop) try again on 503: on the Free plan a Worker that passes its CPU
// limit answers 503, and sign-in's password check is the heaviest call. The measured entries never retry.
async function setup(path: string, body?: unknown) {
  let r = await call(path, body);
  for (let i = 0; i < 3 && r.status === 503; i++) { await new Promise((ok) => setTimeout(ok, 3000)); r = await call(path, body); }
  return r;
}

async function main() {
  const s = await setup("/api/auth/sign-in/email", { email: EMAIL, password: PASSWORD });
  if (!token && s.json?.token) token = s.json.token;
  if (!token) { console.log(`Sign-in failed (HTTP ${s.status}). Run npm run staging-smoke once first.`); return; }
  const orgs = await setup("/api/auth/organization/list");
  if (orgs.status !== 200) { console.log(`Could not list the shops (HTTP ${orgs.status}). Wait a minute and run it again.`); return; }
  const org = (Array.isArray(orgs.json) ? orgs.json : []).find((o: any) => o.slug === "staging-test-shop");
  if (!org) { console.log("No made-up shop yet: run npm run staging-smoke once first."); return; }
  await setup("/api/auth/organization/set-active", { organizationId: org.id });

  const run = `load-${Date.now()}`;
  const times: number[] = []; const errors: Record<string, number> = {};
  let next = 0;
  const started = Date.now();
  async function worker() {
    while (next < N) {
      const i = next++;
      const t0 = Date.now();
      const p = await call("/api/v1/udhaar/propose", { messageId: `${run}-${i}`, customerName: `Load Customer ${i % 20}`, kind: i % 3 ? "udhaar" : "repayment", amount: "10" });
      const c = p.json?.proposalId ? await call("/api/v1/udhaar/confirm", { proposalId: p.json.proposalId, answer: "yes" }) : p;
      const ok = c.status === 200 && c.json?.status === "posted";
      const done = times.length + Object.values(errors).reduce((a, b) => a + b, 0) + 1;
      if (done % 10 === 0) console.log(`  ... ${done}/${N} done (${((Date.now() - started) / 1000).toFixed(0)} s)`);
      if (ok) times.push(Date.now() - t0); else errors[`HTTP ${c.status} ${c.json?.status ?? c.json?.error ?? ""}`.trim()] = (errors[`HTTP ${c.status} ${c.json?.status ?? c.json?.error ?? ""}`.trim()] ?? 0) + 1;
    }
  }
  await Promise.all(Array.from({ length: C }, worker));
  const secs = (Date.now() - started) / 1000;
  const b = await call("/api/v1/balances");
  console.log(`Run ${run}: ${times.length}/${N} entries posted in ${secs.toFixed(1)} s (${(times.length / secs).toFixed(1)} a second), ${C} at a time`);
  console.log(`Propose + confirm: p50 ${pct(times, 50)} ms, p95 ${pct(times, 95)} ms, max ${Math.max(0, ...times)} ms`);
  console.log(`Failures: ${Object.keys(errors).length ? JSON.stringify(errors) : "none"}`);
  console.log(`Balances read after: HTTP ${b.status}, ${(b.json?.balances ?? []).length} customers`);
}
console.log(`Load test: ${N} entries, ${C} at a time, on ${new URL(URL_).host}. Progress every 10 entries; this can take several minutes.`);
await main().catch((e) => console.log(`Stopped: ${(e as Error).message}`));
