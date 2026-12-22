// Step 45: run the SAME port contract against Intuit's QuickBooks sandbox, by hand (needs the network and counts
// against Intuit's rate limits, so never on every push). Made-up sandbox company only.
// .env (never committed): QBO_SANDBOX_REALM, QBO_SANDBOX_TOKEN (a sandbox access token from Intuit's OAuth playground),
// QBO_SANDBOX_ITEM (an item id in that sandbox company).  Run: npm run qbo-sandbox (checks the .env shape first, then one read)
import { createQuickBooksUdhaarPort, createMemoryEvents, docNumberFor } from "../src/dsor/quickbooks.ts";
import { INTUIT, qboFetchHttp } from "../src/dsor/qbo-http.ts";
import { checkQboEnv } from "./qbo-env-check.ts";

const realm = process.env.QBO_SANDBOX_REALM, token = process.env.QBO_SANDBOX_TOKEN, item = process.env.QBO_SANDBOX_ITEM;
if (!realm || !token || !item) { console.error("Set QBO_SANDBOX_REALM, QBO_SANDBOX_TOKEN and QBO_SANDBOX_ITEM in .env"); process.exit(1); }
const shape = checkQboEnv(process.env);
for (const l of shape.lines) console.log(l);
if (!shape.ok) { console.error("Fix .env first (the token itself is never printed)."); process.exit(1); }

// One read-only call first, so a refusal shows Intuit's own reason and trace id (never the token).
const probe = await fetch(`${INTUIT.api.sandbox}/v3/company/${encodeURIComponent(realm)}/companyinfo/${encodeURIComponent(realm)}?minorversion=${INTUIT.minorVersion}`,
  { headers: { authorization: `Bearer ${token}`, accept: "application/json" } });
console.log(`probe companyinfo: HTTP ${probe.status}, intuit_tid ${probe.headers.get("intuit_tid") ?? "-"}`);
if (probe.status !== 200) {
  const why = probe.headers.get("www-authenticate");
  if (why) console.log(`Intuit says: ${why}`);
  console.error(probe.status === 401
    ? "401: the token is expired, from Production keys instead of Development, or for another company than this Realm ID. Get a new one in the OAuth Playground with the sandbox company selected."
    : probe.status === 403 ? "403: the app or token lacks the accounting scope for this company." : "QuickBooks refused the read; see the status above.");
  process.exit(1);
}

const ctx = { companyId: "sandbox-made-up-shop", userId: "founder" };
const port = createQuickBooksUdhaarPort({ connections: { forCompany: async () => ({ realmId: realm, accessToken: token, itemId: item }) }, http: qboFetchHttp("sandbox"), events: createMemoryEvents() });
const run = `${Date.now()}`;
const check = (name: string, ok: boolean) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}`); if (!ok) process.exitCode = 1; };

const c = await port.addCustomer(ctx, `LD sandbox customer ${run}`);
check("adds a customer and lists it", (await port.listCustomers(ctx)).some((x) => x.id === c.id));
const m = { key: `sandbox-${run}`, customerId: c.id, kind: "udhaar" as const, amount: "500.10", currency: "PKR" as const, at: new Date().toISOString() };
check("posts an udhaar once", (await port.postMovement(ctx, m)).status === "posted");
check("the same key again is a duplicate (re-read before writing)", (await port.postMovement(ctx, m)).status === "duplicate");
check("reconcile finds it by its document number " + docNumberFor(ctx.companyId, m.key), (await port.reconcile(ctx, m.key, "udhaar")) === "posted");
const back = (await port.listMovements(ctx)).find((x) => x.key === m.key);
check("reads it back with the exact amount 500.10", back?.amount === "500.10");
const r = { ...m, key: `sandbox-pay-${run}`, kind: "repayment" as const, amount: "200.00" };
check("posts a repayment once", (await port.postMovement(ctx, r)).status === "posted");
check("reconcile finds the repayment (is PaymentRefNum queryable?)", (await port.reconcile(ctx, r.key, "repayment")) === "posted");
console.log("Copy these lines with the date into venture/docs/integration-audit.md (sandbox run).");
