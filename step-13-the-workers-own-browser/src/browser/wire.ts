// Step 13: the browser's engine with its real connections, for one company. The portal's sign-in comes out of the vault
// here, at the moment it is typed, and goes nowhere else.
import { z } from "zod";
import type { TenantDb } from "../db/types.ts";
import { createNeonDutyStore } from "../duties/store.ts";
import { NoKey, vault, type Service } from "../identity/keys.ts";
import { principalOf } from "../identity/principals.ts";
import { createNeonMeter } from "../identity/spending.ts";
import { inboxRoleOf } from "../inbox/wire.ts";
import { createNeonOutboundLog } from "../models/outbound-log.ts";
import { createPort } from "../models/port.ts";
import { booksFrom, type SourceRow } from "../money/ledger.ts";
import { stillApproved } from "../policy/carry-on.ts";
import { companyOf, guardSources, knownFrom, revokedFor } from "../quarantine/guard.ts";
import { createNeonRecords } from "../records/index.ts";
import { connectSources, type SourcesClient } from "../sources/client.ts";
import { browserFileOf } from "./company-file.ts";
import { browserEngine, DUTY, type BrowserEngine } from "./engine.ts";
import { portReader } from "./reader.ts";
import type { Sessions } from "./session-options.ts";

export type BrowserEnv = { SOURCES_URL?: string; BETTER_AUTH_URL?: string; CLOUDFLARE_ACCOUNT_ID?: string; CLOUDFLARE_GATEWAY_ID?: string; [k: string]: unknown };
const SignIn = z.strictObject({ user: z.string().min(1), password: z.string().min(1) });

/** The company's books and what it knows of its suppliers, through the same guard as every other duty. */
export async function companyView(sources: SourcesClient, company: ReturnType<typeof companyOf>, now: string) {
  const [bank, docs, mail] = await Promise.all((["bank_transactions", "documents_read", "mail_search"] as const).map((t) => sources.call(t, { as_of: now })));
  return { books: booksFrom([...bank, ...docs] as SourceRow[], now), known: knownFrom(company, docs, mail, now).known };
}

export async function engineFor(env: BrowserEnv, db: TenantDb, orgId: string, sessions: Sessions): Promise<{ engine: BrowserEngine; close(): Promise<void> }> {
  const p = await principalOf(db, orgId);
  if (!p) throw new Error("no worker principal at this company");
  const keys = vault(env);
  const optional = (s: Service) => { try { return keys.key(p, s); } catch (e) { if (e instanceof NoKey) return undefined; throw e; } };
  const meter = createNeonMeter(db);
  const now = () => new Date().toISOString();
  // As everywhere until step 3's rule has a qualified route: no route, so the reading is refused and the visit says so.
  const port = createPort({ config: (t) => (t === orgId ? { accountId: env.CLOUDFLARE_ACCOUNT_ID, gatewayId: env.CLOUDFLARE_GATEWAY_ID, workersAiToken: optional("workers-ai"), gatewayToken: optional("ai-gateway") } : {}), log: createNeonOutboundLog(db), meter, routes: {}, isQualified: () => false });
  let open: Promise<SourcesClient> | undefined;
  const engine = browserEngine({
    orgId, db, sessions, meter, now,
    file: browserFileOf(orgId),
    records: createNeonRecords(db),
    duties: createNeonDutyStore(db),
    signIn: (portal) => SignIn.parse(JSON.parse(keys.key(p, portal.signIn).reveal())),
    read: portReader(port, orgId, DUTY),
    async company() {
      if (!env.SOURCES_URL) throw new Error("no sources for this company");
      open ??= connectSources({ url: env.SOURCES_URL, token: keys.key(p, "sources") });
      return companyView(guardSources(await open, companyOf(p), revokedFor(db, orgId, DUTY, now)), companyOf(p), now());
    },
    stillApproved: (key) => stillApproved(db, orgId, key, now(), inboxRoleOf(db)),
    link: (id) => `${env.BETTER_AUTH_URL ?? ""}/takeover/${id}`,
  });
  return { engine, close: async () => { await open?.then((c) => c.close()).catch(() => {}); } };
}

/** An email that says a statement is ready starts one visit a day per portal, whatever else it says. Nothing in it is used. */
export function statementPosted(orgId: string, item: { from?: string; summary: string }): string[] {
  const domain = item.from?.split("@")[1]?.toLowerCase().replace(/>.*$/, "").trim();
  if (!domain || !/\bstatement\b/i.test(item.summary)) return [];
  return browserFileOf(orgId).portals.filter((p) => p.reads.includes("statement") && p.mailDomain === domain).map((p) => p.id);
}
