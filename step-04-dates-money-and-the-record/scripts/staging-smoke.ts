// Staging check (step 26), with a MADE-UP shop and made-up customer only. Never point it at production.
// Needs in .env (local, never committed): STAGING_URL, STAGING_EMAIL (on SIGNUP_ALLOWLIST), STAGING_PASSWORD (12+ chars).
// It prints statuses and outcomes only: never the token, the password or the email.
const URL_ = process.env.STAGING_URL, EMAIL = process.env.STAGING_EMAIL, PASSWORD = process.env.STAGING_PASSWORD;
if (!URL_ || !EMAIL || !PASSWORD) { console.log("Add STAGING_URL, STAGING_EMAIL and STAGING_PASSWORD to .env first."); process.exit(1); }
if (/prod/i.test(URL_)) { console.log("This looks like production. Refusing."); process.exit(1); }

// Better Auth refuses a request with no Origin (its CSRF check), so every call sends the staging URL as Origin.
let token = "";
async function call(path: string, body?: unknown, method = body === undefined ? "GET" : "POST") {
  const r = await fetch(`${URL_}${path}`, { method, headers: { "content-type": "application/json", origin: URL_!, ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = r.headers.get("set-auth-token");
  if (t) token = t;
  let json: any = null;
  try { json = await r.json(); } catch { /* not json */ }
  return { status: r.status, json };
}
const step = (name: string, ok: boolean, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`); if (!ok) process.exitCode = 1; return ok; };

// No process.exit() after a fetch: on Windows it can crash Node while connections close. Return instead.
async function main() {
  // 1. Sign in, or sign up the first time (the allowlist decides).
  let r = await call("/api/auth/sign-in/email", { email: EMAIL, password: PASSWORD });
  if (r.status !== 200) {
    r = await call("/api/auth/sign-up/email", { email: EMAIL, password: PASSWORD, name: "Staging Owner" });
    step("sign up (first time)", r.status === 200, `HTTP ${r.status}${r.json?.message ? ": " + r.json.message : ""}`);
  } else step("sign in", true);
  if (!token && r.json?.token) token = r.json.token;
  if (!step("got a session", !!token)) return;

  // 2. The made-up shop: create it once, then make it the active company.
  const orgs = await call("/api/auth/organization/list");
  let org = (orgs.json ?? []).find((o: any) => o.slug === "staging-test-shop");
  if (!org) {
    const c = await call("/api/auth/organization/create", { name: "Staging Test Shop", slug: "staging-test-shop" });
    step("create the made-up shop", c.status === 200, `HTTP ${c.status}${c.json?.message ? ": " + c.json.message : ""}`);
    org = c.json;
  }
  if (!org?.id) return;
  const a = await call("/api/auth/organization/set-active", { organizationId: org.id });
  step("make it the active shop", a.status === 200, `HTTP ${a.status}`);

  // 3. One made-up entry through the door: propose, see it waiting, confirm, see the balance.
  const messageId = `smoke-${Date.now()}`;
  const p = await call("/api/v1/udhaar/propose", { messageId, customerName: "Test Customer", kind: "udhaar", amount: "100" });
  step("propose a made-up entry", p.status === 200 && !!p.json?.proposalId, `HTTP ${p.status}: ${p.json?.question ?? p.json?.error ?? ""}`);
  const w = await call("/api/v1/pending");
  step("it waits for the owner", w.status === 200 && (w.json?.pending ?? []).some((x: any) => x.proposalId === p.json?.proposalId), `HTTP ${w.status}`);
  const c = await call("/api/v1/udhaar/confirm", { proposalId: p.json?.proposalId, answer: "yes" });
  step("the owner confirms", c.status === 200 && c.json?.status === "posted", `HTTP ${c.status}: ${c.json?.status ?? c.json?.error ?? ""}`);
  const again = await call("/api/v1/udhaar/confirm", { proposalId: p.json?.proposalId, answer: "yes" });
  step("a second confirm posts nothing", again.json?.status === "already_posted", again.json?.status ?? `HTTP ${again.status}`);
  const b = await call("/api/v1/balances");
  const mine = (b.json?.balances ?? []).find((x: any) => x.name === "Test Customer");
  step("the balance shows it", b.status === 200 && !!mine, mine ? `Test Customer: Rs ${mine.balance}` : `HTTP ${b.status}`);

  // 4. Walls: a company id in the body is refused; no session is refused.
  const smuggle = await call("/api/v1/udhaar/propose", { messageId: `${messageId}-x`, customerName: "X", kind: "udhaar", amount: "1", companyId: "someone-else" });
  step("a company id in the body is refused", smuggle.status === 400, `HTTP ${smuggle.status}`);
  token = "";
  const anon = await call("/api/v1/balances");
  step("without a session: refused", anon.status === 401, `HTTP ${anon.status}`);
}
await main();

export {};
