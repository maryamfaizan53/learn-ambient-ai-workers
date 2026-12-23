// Step 45: the real QuickBooks Online calls (sandbox first) and the owner's "connect QuickBooks" flow.
// Endpoints written from Intuit's developer docs as the co-founder knows them; `npm run qbo-sandbox` is the check,
// and the founder re-reads Intuit's current docs before the first run (they change).
import type { QboHttp } from "./quickbooks.ts";
import type { Refresh } from "./qbo-connections.ts";

export const INTUIT = {
  authorize: "https://appcenter.intuit.com/connect/oauth2",
  token: "https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer",
  scope: "com.intuit.quickbooks.accounting",
  api: { sandbox: "https://sandbox-quickbooks.api.intuit.com", production: "https://quickbooks.api.intuit.com" },
  minorVersion: "75",
} as const;

export function qboFetchHttp(env: "sandbox" | "production", timeoutMs = 15_000): QboHttp {
  return async ({ method, realmId, path, query, token, body }) => {
    const url = new URL(`${INTUIT.api[env]}/v3/company/${encodeURIComponent(realmId)}${path}`);
    for (const [k, v] of Object.entries({ ...query, minorversion: INTUIT.minorVersion })) url.searchParams.set(k, v);
    const r = await fetch(url, {
      method,
      headers: { authorization: `Bearer ${token}`, accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs), // a timeout throws: the adapter turns it into OUTCOME_UNKNOWN for writes
    });
    return { status: r.status, json: await r.json().catch(() => ({})) };
  };
}

async function tokenCall(clientId: string, clientSecret: string, form: Record<string, string>) {
  const r = await fetch(INTUIT.token, {
    method: "POST",
    headers: { authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`, "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams(form),
  });
  if (!r.ok) throw new Error(`Intuit token call failed: ${r.status}`);
  const j = (await r.json()) as { access_token: string; refresh_token: string; expires_in: number };
  return { access: j.access_token, refresh: j.refresh_token, expiresInSeconds: j.expires_in };
}

export function intuitRefresh(clientId: string, clientSecret: string): Refresh {
  return (refreshToken) => tokenCall(clientId, clientSecret, { grant_type: "refresh_token", refresh_token: refreshToken });
}
export function intuitExchange(clientId: string, clientSecret: string, code: string, redirectUri: string) {
  return tokenCall(clientId, clientSecret, { grant_type: "authorization_code", code, redirect_uri: redirectUri });
}

/** The URL that sends the owner to Intuit to connect their QuickBooks company. `state` is signed by the caller. */
export function intuitAuthorizeUrl(clientId: string, redirectUri: string, state: string): string {
  const u = new URL(INTUIT.authorize);
  for (const [k, v] of Object.entries({ client_id: clientId, response_type: "code", scope: INTUIT.scope, redirect_uri: redirectUri, state })) u.searchParams.set(k, v);
  return u.toString();
}
