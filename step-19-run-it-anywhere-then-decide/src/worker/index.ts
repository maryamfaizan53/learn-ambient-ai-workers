// Cloudflare Worker entry. One Durable Object per company member's conversation (step 18), Workflows for
// long work (step 19), and from step 20 the customer doors: Better Auth sign-in (/api/auth/*), the small
// API (/api/v1/*), the WhatsApp webhook (/webhook/whatsapp) and signed approval links (/approve).
// The company always comes from the verified session or the linked WhatsApp number, never from input.
// Deploying needs the founder's yes.
import { email as triggerEmail, queue as triggerQueue, tick as triggerTick } from "../triggers/worker-entry.ts";
import { DurableObject, WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers";
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { adapterConfigFromEnv, createNeonOutboundLog, meteredComplete, modelRef, workerModels } from "../models/index.ts";
import type { Wake } from "@earendil-works/pi-durable";
import { openDurableObjectSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/cloudflare";
import { neonTenantDb } from "../db/neon.ts";
import { createDoor } from "../dsor/door.ts";
import { createNeonDoorStore } from "../dsor/store-neon.ts";
import { createNativeNeonUdhaarPort } from "../dsor/native-neon.ts";
import type { TenantContext } from "../dsor/types.ts";
import { openUdhaarWorker } from "../pi/udhaar-worker.ts";
import { closeId, isLastDayInKarachi, karachiPeriod, runUdhaarClose, type CloseParams } from "../process/udhaar-close.ts";
import { karachiDay, reminderId, runMorningReminder } from "../process/morning-reminder.ts";
import { dailyListRoute, listDayFor, runDailyList } from "../process/daily-list.ts";
import { EXPORT_IDENTITY, exportRoute } from "../export/admin.ts";
import { statusPage } from "../ops/status.ts";
import { createNeonBilling } from "../billing/billing.ts";
import { paymentRoute } from "../billing/admin.ts";
import { createNeonOwnerMessages } from "../process/owner-messages.ts";
import { createNeonCaseFile } from "../ssor/case-file-neon.ts";
import { Coordinator as CoordinatorLogic, type Kv } from "../coordinator/coordinator.ts";
import { verifyWebhook } from "../webhook/verify.ts";
import { createNeonAcceptOnce } from "../events/accept-once-neon.ts";
import { createNeonAuthority } from "../tenant/authority-neon.ts";
import { createAuditLog } from "../audit/audit.ts";
import { runAccessReview } from "../audit/access-review.ts";
import { conversationExpired, conversationExpiresAt, runRetention } from "../retention/retention.ts";
import { betterAuthSessions, mcpResource, requestAuth } from "../auth/better-auth.ts";
import { requireMcpAuth } from "@better-auth/mcp";
import { createLearningStore, outcomeOf } from "../learning/learning.ts";
import type { ExperienceSink } from "../dsor/door.ts";
import { lessonsRoute } from "../learning/admin.ts";
import { createReleaseStore } from "../learning/release.ts";
import { learningRun, type MeteredComplete } from "../learning/run.ts";
import { createQuickBooksUdhaarPort } from "../dsor/quickbooks.ts";
import { createNeonEvents, createQboConnections, createRoutedUdhaarPort } from "../dsor/qbo-connections.ts";
import { intuitAuthorizeUrl, intuitExchange, intuitRefresh, qboFetchHttp } from "../dsor/qbo-http.ts";
import { qboConnectRoute } from "../dsor/qbo-connect-route.ts";
import { dailyCount, monthlyFinance, type Escalation } from "../ops/internal-workers.ts";
import { resetSandbox } from "../ops/sandbox.ts";
import { chooseShopPage, consentPage, signInPage } from "../auth/oauth-pages.ts";
import { discoveryPath } from "../auth/well-known.ts";
import { apiV1 } from "../api/v1.ts";
import { createNeonFeedbackStore } from "../feedback/feedback.ts";
import { poolTracker, whenBodyDone } from "../db/with-db.ts";
import { forgetConversations } from "../deletion/forget-route.ts";
import { limitBody } from "./body-limit.ts";
import { verifyMetaSignature } from "../channels/whatsapp/verify.ts";
import { parseInbound } from "../channels/whatsapp/parse.ts";
import { handleInbound } from "../channels/whatsapp/handler.ts";
import { createNeonLinkStore, createNeonRateLimit } from "../channels/whatsapp/links.ts";
import { DAILY_INVITES, DAILY_MESSAGES } from "../channels/whatsapp/handler.ts";
import { mintApprovalToken, useApprovalLink } from "../approvals/links.ts";
import { ENTRY_LINK_TTL_SECONDS, answerEntryLink, entryLinkPage, isEntryLink, showEntryLink, type EntryLinkDeps } from "../approvals/entry-link.ts";
import type { TenantDb } from "../db/types.ts";
import { createMcpHandler } from "agents/mcp/server";
import { buildMcpServer } from "../mcp/server.ts";
import { inboxFor, inboxRoleOf, webViewer, todayFor } from "../inbox/wire.ts";
import { handleSources } from "../stops/web.ts";
import { browserClient, type RunnerNamespace } from "../browser/client.ts";
import { handleTakeOver } from "../browser/takeover.ts";
export { BrowserRunner } from "../browser/runner.ts";
import type { ComputerNamespace } from "../computer/client.ts";
import { handleClose } from "../computer/review.ts";
import { computerStore } from "../computer/store.ts";
export { WorkerComputer } from "../computer/runner.ts";
import { handleAllowance } from "../allowance/web.ts";
import { handleLimits } from "../identity/limits.ts";
import { policyOf } from "../switch/policy.ts";
import { handleProviders } from "../switch/web.ts";
import { createNeonMeter } from "../identity/spending.ts";
import { tell as tellToday } from "../identity/today.ts";
import { createNeonRecords } from "../records/index.ts";
import { pastFrom } from "../memory/past.ts";
import { correctionsFor, endedFor } from "../memory/corrections.ts";
import { createNeonCorrectionStore } from "../memory/store.ts";
import { handleMemory } from "../memory/web.ts";
import { handleInbox } from "../inbox/web.ts";
import { createPrivacy, PrivacyUnavailable } from "../privacy/privacy.ts";
import { resolveTenant, tenantFromAccessToken, type Tenant } from "../tenant/tenant.ts";
import { createNeonConnectRules, mayConnect } from "../tenant/connect-rules.ts";
import { createNeonShopRulesStore } from "../skills/shop-rules.ts";
import { createOutreachStore } from "../outreach/outreach.ts";
import { outreachRoute } from "../outreach/admin.ts";
import { lastWeekStart, weeklyBrief } from "../ops/weekly-brief.ts";
import { sameSecret } from "../deletion/forget-route.ts";
import type { Door } from "../dsor/door.ts";
import { ownsJob, type Jobs, type JobStatus } from "../process/jobs.ts";
import { createNeonUsageLog, usageDelta } from "../usage/usage.ts";

/** Step 23: jobs backed by the step 19 Workflow; the instance id is the task handle. */
function workflowJobs(env: Env): Jobs {
  return {
    async startClose(ctx, period) {
      const jobId = closeId(ctx.companyId, period);
      await startOnce(env.UDHAAR_CLOSE, jobId, { companyId: ctx.companyId, period }); // company from the sign-in only
      return { jobId };
    },
    async status(ctx, jobId) {
      if (!ownsJob(ctx, jobId)) return null;
      try {
        const s = await (await env.UDHAAR_CLOSE.get(jobId)).status();
        const known: JobStatus[] = ["queued", "running", "waiting", "complete", "errored", "terminated"];
        return { jobId, status: (known.includes(s.status as JobStatus) ? s.status : "unknown") as JobStatus };
      } catch { return null; }
    },
    async ownerConfirmed(ctx, jobId) {
      if (!ownsJob(ctx, jobId)) throw new Error("not found");
      await (await env.UDHAAR_CLOSE.get(jobId)).sendEvent({ type: "owner-check", payload: { answer: "haan", userId: ctx.userId } });
    },
  };
}

// Step 21: one stateless MCP handler for the Worker, created once. Each request's verified tenant and door
// reach the factory through authInfo.extra, set below after the tenant module has resolved the caller.
const mcpHandler = createMcpHandler((c) => {
  const extra = (c.authInfo as { extra?: { tenant: Tenant; door: Door; longWork?: any; skills?: any; entryLink?: any; inbox?: any } } | undefined)?.extra;
  if (!extra) throw new Error("MCP request without a verified tenant");
  return buildMcpServer({ door: extra.door, tenant: extra.tenant, longWork: extra.longWork, skills: extra.skills, entryLink: extra.entryLink, inbox: extra.inbox, log: (e) => console.log(JSON.stringify({ at: "mcp", ...e })) });
}, { route: "/mcp" });

export interface Env {
  CONVERSATION: DurableObjectNamespace<Conversation>;
  BROWSER_RUNNER?: RunnerNamespace; // step 13: each company's browser
  COMPUTER?: ComputerNamespace; // step 14: each company's computer
  DATABASE_URL: string; // Neon dev branch, a secret (wrangler secret put), never in a file
  // Step 3: no provider key. Workers AI with a Cloudflare token; Groq through AI Gateway, which holds Groq's key.
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_WORKERS_AI_TOKEN?: string; // a secret
  CLOUDFLARE_GATEWAY_ID?: string;
  CLOUDFLARE_GATEWAY_TOKEN?: string; // a secret: the gateway's own token, not Groq's key
  MODEL_PROVIDER?: "workers-ai" | "groq-gateway"; // which adapter MODEL_ID is served by (default groq-gateway)
  DREAM?: Workflow<{ companyId: string; day: string }>; // step 43: weekly learning (optional until its binding is deployed)
  DREAM_MODEL_ID?: string;
  // Step 45: QuickBooks Online (all four set, or the adapter stays off and every shop uses native-neon)
  INTUIT_CLIENT_ID?: string;
  INTUIT_CLIENT_SECRET?: string;
  QBO_SEAL_KEY?: string;
  QBO_ENV?: "sandbox" | "production";
  JUDGE_MODEL_ID?: string;
  MODEL_ID: string; // e.g. openai/gpt-oss-120b
  UDHAAR_CLOSE: Workflow<CloseParams>;
  MORNING_REMINDER: Workflow<{ companyId: string; day: string }>;
  COORDINATOR: DurableObjectNamespace<WorkerCoordinator>;
  WALLET_WEBHOOK_SECRET: string; // a secret, never in a file
  // Step 8 (ambient): the inbox reads each company's own sources. Without them the inbox is not offered.
  SOURCES_URL?: string;
  // Founder, 13 Dec 2026: "mjhe free me karna hai sub". Tokens a day, kept under Groq's free-plan 200K tokens/day
  // for gpt-oss-120b (checked 13 Dec 2026 on console.groq.com/docs/rate-limits), so nothing is ever paid.
  DAILY_TOKEN_CAP: string;
  DAILY_TOKEN_CAP_PER_SHOP?: string; // D2 (step 28): one shop's share of the day; co-founder's default 36000 (180000 / 5 shops)
  // Step 20. All secrets (wrangler secret put), except the two URLs and the Graph version, which are vars.
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string; // this Worker's own URL
  APPROVAL_LINK_SECRET: string; // 32+ characters
  WHATSAPP_APP_SECRET: string; // Meta app secret: checks X-Hub-Signature-256
  WHATSAPP_VERIFY_TOKEN: string; // our own random string, typed into Meta's webhook settings
  WHATSAPP_TOKEN: string; // Cloud API access token
  WHATSAPP_PHONE_NUMBER_ID: string;
  WHATSAPP_GRAPH_VERSION: string; // e.g. the version shown in Meta's app dashboard; never guessed in code
  /** Step 41: name of the Meta-approved outreach template. Unset: no outreach is sent. */
  WHATSAPP_OUTREACH_TEMPLATE?: string;
  /** Step 42: the founder's own WhatsApp number for the weekly brief, a SECRET. Unset: the brief is only logged. */
  FOUNDER_WA_ID?: string;
  PARTNER_WA_ID?: string; // step 46: escalations for the founding partner; without it they go to the founder, marked so
  SANDBOX_COMPANY_ID?: string; // step 47: the made-up "sandbox-" shop prospects try; reset nightly
  SANDBOX_OWNER_ID?: string;
  USD_TO_PKR?: string; // step 46: the rate the founder sets for the monthly finance report
  SIGNUP_ALLOWLIST?: string; // step 24 F5: pilot owners' emails, comma-separated, a SECRET (never in the repo)
  MCP_SEAL_KEY: string;
  ADMIN_TOKEN?: string; // step 30: founder-only deletion of conversations; a secret, 32+ characters; unset = route off // step 23: seals confirmation state; 32+ characters, a secret
}

/** One coordinator per worker: the day's budget, a lock per company and period, and a stop switch. */
export class WorkerCoordinator extends DurableObject<Env> {
  #logic = new CoordinatorLogic(
    {
      get: <T>(k: string) => this.ctx.storage.get<T>(k),
      put: <T>(k: string, v: T) => this.ctx.storage.put(k, v),
      delete: async (k: string) => { await this.ctx.storage.delete(k); },
    } satisfies Kv,
    { dailyCap: Number(this.env.DAILY_TOKEN_CAP || "180000"), perCompanyCap: Number(this.env.DAILY_TOKEN_CAP_PER_SHOP || "36000") },
  );
  mayStart() { return this.#logic.mayStart(); }
  spend(day: string, amount: number) { return this.#logic.spend(day, amount); }
  allow(day: string, companyId: string) { return this.#logic.allow(day, companyId); }
  record(day: string, companyId: string, tokens: number) { return this.#logic.record(day, companyId, tokens); }
  lock(resource: string, holder: string) { return this.#logic.lock(resource, holder); }
  release(resource: string, holder: string) { return this.#logic.release(resource, holder); }
  stop(reason: string) { return this.#logic.stop(reason); }
  resume() { return this.#logic.resume(); }
}

const TEST_SHOP = "test-shop-1"; // made-up (npm run seed creates it, with its owner, in Better Auth's tables)
const WALLET_ACCOUNTS: Record<string, string> = { "test-wallet-1": TEST_SHOP }; // made-up; moves to Neon with real wallets
// Scheduled processes are roles set here in code, never from input. People's roles come from Better Auth's member table.
/** Step 37: the paid check for new work (founder: Rs 500 a month, 7 days' grace, then read-only). */
const paidGate = (db: TenantDb) => (ctx: TenantContext, today: string) => createNeonBilling(db).requirePaid(ctx, today);
// Code review, 17 Dec 2026: logs carry an error's name only; its message can quote a phone number or a database value.
const errName = (e: unknown) => (e instanceof Error ? e.name : "Error");
const authorityFor = (db: TenantDb) => createNeonAuthority(db, { "system:close": "system", "system:wallet": "system", "system:dailylist": "system", "system:access-review": "system", "system:export": "system" });

/** Every company that has signed up (Better Auth organizations). Read as the owner role: a list of ids only. */
async function allShops(env: Env): Promise<string[]> {
  const { Pool } = await import("@neondatabase/serverless");
  const pool = new Pool({ connectionString: env.DATABASE_URL });
  try { return (await pool.query(`SELECT id FROM organization ORDER BY id`)).rows.map((r: { id: string }) => r.id); }
  finally { await pool.end(); }
}

/** The owners of one company (for addressing an approval link). Read as the owner role: ids only. */
async function allOwners(env: Env, companyId: string): Promise<string[]> {
  const { Pool } = await import("@neondatabase/serverless");
  const pool = new Pool({ connectionString: env.DATABASE_URL });
  try { return (await pool.query(`SELECT "userId" FROM "member" WHERE "organizationId" = $1 AND role = 'owner'`, [companyId])).rows.map((r: { userId: string }) => r.userId); }
  finally { await pool.end(); }
}

async function sendWhatsApp(env: Env, to: string, text: string) {
  const r = await fetch(`https://graph.facebook.com/${env.WHATSAPP_GRAPH_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: text } }),
  });
  if (!r.ok) throw new Error(`whatsapp send failed: ${r.status}`); // the status only; never log the message text
}

/** Step 41: the founder's outreach tracker runs as the database owner (its tables have no company and no app-role access). */
async function withOwnerQuery<T>(env: Env, work: (q: (t: string, p?: unknown[]) => Promise<{ rows: any[] }>) => Promise<T>): Promise<T> {
  const { Pool } = await import("@neondatabase/serverless");
  const pool = new Pool({ connectionString: env.DATABASE_URL });
  try { return await work((t, p) => pool.query(t, p as any[])); } finally { await pool.end(); }
}

/** Step 41: outreach goes out only as a Meta-approved template (outside the 24-hour window free text is refused). */
async function sendOutreachTemplate(env: Env, to: string, template: string) {
  const r = await fetch(`https://graph.facebook.com/${env.WHATSAPP_GRAPH_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "template", template: { name: template, language: { code: "ur" } } }),
  });
  if (!r.ok) throw new Error(`whatsapp template send failed: ${r.status}`);
}

/** Step 45: the udhaar port for this request: native-neon, or per company QuickBooks once that shop switched it on. */
function qboConfigured(env: Env) {
  return !!(env.INTUIT_CLIENT_ID && env.INTUIT_CLIENT_SECRET && env.QBO_SEAL_KEY && env.QBO_SEAL_KEY.length >= 32);
}
function qboConnectionsFor(env: Env, db: ReturnType<typeof neonTenantDb>) {
  return createQboConnections(db, { sealKey: env.QBO_SEAL_KEY!, refresh: intuitRefresh(env.INTUIT_CLIENT_ID!, env.INTUIT_CLIENT_SECRET!) });
}
function udhaarPortFor(env: Env, db: ReturnType<typeof neonTenantDb>) {
  const native = createNativeNeonUdhaarPort(db);
  if (!qboConfigured(env)) return native;
  const connections = qboConnectionsFor(env, db);
  const quickbooks = createQuickBooksUdhaarPort({ connections: connections.source(), http: qboFetchHttp(env.QBO_ENV ?? "sandbox"), events: createNeonEvents(db, native) });
  return createRoutedUdhaarPort({ "native-neon": native, quickbooks }, (c) => connections.adapterOf(c));
}

/** Step 43: each answered proposal becomes one row of the company's experience (inside its own tenant transaction). */
function experienceSink(db: ReturnType<typeof neonTenantDb>): ExperienceSink {
  const store = createLearningStore(db);
  return async (ctx, e) => {
    const { outcome, correction } = outcomeOf(e.match, e.answer);
    await store.recordExperience(ctx, { id: e.id, kind: "udhaar_proposal", input: { name: e.name, kind: e.kind, amount: e.amount, match: e.match }, outcome, correction, release: e.release });
  };
}

/** Step 43: one metered model call, through the model port and AI Gateway, logged in Neon (step 3). */
function groqComplete(env: Env, db?: TenantDb, companyId = "system"): MeteredComplete {
  return meteredComplete(adapterConfigFromEnv(env as any), db ? createNeonOutboundLog(db) : undefined, { companyId, duty: "learning" }, db ? (c) => policyOf(db, c) : undefined);
}

/** Step 43: the models the weekly learning run uses. The proposer is the cheapest that passed the qualifying eval. */
export function learningModels(env: Pick<Env, "MODEL_ID"> & { DREAM_MODEL_ID?: string; JUDGE_MODEL_ID?: string }) {
  return { proposer: env.DREAM_MODEL_ID ?? "llama-3.1-8b-instant", worker: env.MODEL_ID, judge: env.JUDGE_MODEL_ID ?? "llama-3.3-70b-versatile" };
}

/** Step 42: the weekly brief's inputs, read as the database owner across shops (counts only leave this function). */
async function buildWeeklyBrief(env: Env, weekStart: string) {
  return withOwnerQuery(env, async (q) => {
    const since = new Date(Date.parse(`${weekStart}T00:00:00Z`) - 8 * 86400_000).toISOString();
    const rows = (await q(`SELECT company_id, kind, outcome, cost_usd, duration_ms, created_at FROM usage_events WHERE created_at >= $1`, [since])).rows
      .map((r: any) => ({ companyId: r.company_id, kind: r.kind, outcome: r.outcome, costUsd: Number(r.cost_usd), durationMs: r.duration_ms ?? undefined, createdAt: new Date(r.created_at).toISOString() }));
    const payments = (await q(`SELECT amount::text AS amount, paid_at FROM payments WHERE paid_at >= $1`, [since])).rows
      .map((r: any) => ({ amount: r.amount, paidAt: new Date(r.paid_at).toISOString() }));
    const funnel = await createOutreachStore(q).funnel().catch(() => ({}));
    return weeklyBrief({ weekStart, rows, payments, funnel });
  });
}

/** Step 46: the daily count's inputs, read as the database owner across shops (only counts leave this function). */
async function buildDailyCount(env: Env, day: string, now: Date) {
  return withOwnerQuery(env, async (q) => {
    const start = new Date(Date.parse(`${day}T04:00:00+05:00`)).toISOString(); // the business day starts at 4 AM Karachi
    const rows = (await q(`SELECT o.id AS company_id,
        count(p.*) FILTER (WHERE p.created_at >= $1)::int AS proposed,
        count(p.*) FILTER (WHERE p.created_at >= $1 AND p.state = 'posted')::int AS posted,
        count(p.*) FILTER (WHERE p.state = 'pending' AND p.created_at < $2)::int AS waiting,
        count(p.*) FILTER (WHERE p.state = 'unknown')::int AS unknown,
        max(p.created_at) AS last_at
      FROM organization o LEFT JOIN udhaar_proposals p ON p.company_id = o.id GROUP BY o.id`, [start, new Date(now.getTime() - 86400_000).toISOString()])).rows;
    return dailyCount(day, rows.map((r: any) => ({ companyId: r.company_id, proposed: r.proposed, posted: r.posted, waitingOver24h: r.waiting, unknown: r.unknown, lastEntryAt: r.last_at ? new Date(r.last_at).toISOString() : null })), now);
  });
}

/** Step 46: the monthly finance report's inputs for the month that just ended (counts and sums only). */
async function buildMonthlyFinance(env: Env, month: string) {
  return withOwnerQuery(env, async (q) => {
    const from = `${month}-01T00:00:00+05:00`;
    const rows = (await q(`SELECT o.id AS company_id,
        coalesce((SELECT sum(amount) FROM payments x WHERE x.company_id = o.id AND x.paid_at >= $1::timestamptz AND x.paid_at < ($1::timestamptz + interval '1 month')), 0)::text AS paid,
        coalesce((SELECT sum(cost_usd) FROM usage_events u WHERE u.company_id = o.id AND u.created_at >= $1::timestamptz AND u.created_at < ($1::timestamptz + interval '1 month')), 0)::float8 AS cost,
        (SELECT count(*) FROM usage_events u WHERE u.company_id = o.id AND u.kind = 'entry' AND u.created_at >= $1::timestamptz AND u.created_at < ($1::timestamptz + interval '1 month'))::int AS entries,
        (SELECT b.paid_until FROM billing_accounts b WHERE b.company_id = o.id) AS paid_until,
        EXISTS (SELECT 1 FROM payments x WHERE x.company_id = o.id) AS ever_paid
      FROM organization o`, [from])).rows;
    return monthlyFinance(month, rows.map((r: any) => ({ companyId: r.company_id, paid: Number(r.paid).toFixed(2), costUsd: Number(r.cost), entries: r.entries,
      plan: r.paid_until ? (r.ever_paid ? "paid" : "pilot") : "none" })), Number(env.USD_TO_PKR ?? "0"));
  });
}

/** Step 46: sends a report to the founder, and each escalation to the person its contract names (by role). */
async function deliverReport(env: Env, at: string, report: { text: string; escalations: Escalation[] }) {
  console.log(JSON.stringify({ at, escalations: report.escalations.length }));
  const send = (to: string | undefined, text: string) => (to ? sendWhatsApp(env, to, text).catch((e) => console.log(JSON.stringify({ at, sent: false, error: errName(e) }))) : undefined);
  await send(env.FOUNDER_WA_ID, report.text);
  const forPartner = report.escalations.filter((e) => e.to === "founding_partner");
  if (forPartner.length) {
    const text = `Ledger Desk: ${forPartner.map((e) => e.reason).join("; ")}`;
    if (env.PARTNER_WA_ID) await send(env.PARTNER_WA_ID, text);
    else await send(env.FOUNDER_WA_ID, `(for the founding partner, no number set) ${text}`);
  }
}

/** Month-end udhaar close (founder's choice 2-d). Started by the Cron below with a stable id. */
export class UdhaarClose extends WorkflowEntrypoint<Env, CloseParams> {
  async run(event: Readonly<WorkflowEvent<CloseParams>>, step: WorkflowStep) {
    const db = neonTenantDb(this.env.DATABASE_URL);
    const authority = authorityFor(db);
    const door = createDoor({ port: udhaarPortFor(this.env, db), store: createNeonDoorStore(db), authority });
    const env = this.env;
    // The owner confirms through a signed link (step 20). Minted once inside the step, so a replay reuses it.
    const approvalLink = async (companyId: string, instanceId: string) => {
      const owners = await allOwners(env, companyId);
      if (owners.length !== 1) return undefined; // no single owner: fall back to the chat question, never guess a person
      const t = await mintApprovalToken(env.APPROVAL_LINK_SECRET, { companyId, userId: owners[0], action: "approve_close", ref: instanceId }, 3 * 24 * 3600);
      return `${env.BETTER_AUTH_URL}/approve?t=${encodeURIComponent(t)}`;
    };
    try {
      return await runUdhaarClose(step as any, { door, authority, caseFile: createNeonCaseFile(db), notify: createNeonOwnerMessages(db).notify, approvalLink: env.APPROVAL_LINK_SECRET ? approvalLink : undefined, now: () => new Date() }, event.payload);
    } finally {
      await db.end(); // D1
    }
  }
}

/** Morning reminder (founder's choice 3-d). */
export class MorningReminder extends WorkflowEntrypoint<Env, { companyId: string; day: string }> {
  async run(event: Readonly<WorkflowEvent<{ companyId: string; day: string }>>, step: WorkflowStep) {
    const db = neonTenantDb(this.env.DATABASE_URL);
    try {
      return await runMorningReminder(step as any, { notify: createNeonOwnerMessages(db).notify }, event.payload);
    } finally {
      await db.end(); // D1
    }
  }
}

/**
 * Step 43: the weekly learning run for one company (Dream, then the gate). Candidate ids are dated and inserted with
 * ON CONFLICT DO NOTHING, so a retried step proposes nothing twice. It never writes memory: a person approves.
 */
export class Dream extends WorkflowEntrypoint<Env, { companyId: string; day: string }> {
  async run(event: Readonly<WorkflowEvent<{ companyId: string; day: string }>>, step: WorkflowStep) {
    return step.do("learn", { retries: { limit: 1, delay: "1 minute" }, timeout: "10 minutes" }, async () => {
      const db = neonTenantDb(this.env.DATABASE_URL);
      try {
        const ctx = { companyId: event.payload.companyId, userId: "system:dream" };
        return await learningRun(ctx, { learning: createLearningStore(db), releases: createReleaseStore(db), complete: groqComplete(this.env, db, ctx.companyId) }, learningModels(this.env as any), event.payload.day);
      } finally {
        await db.end(); // D1
      }
    });
  }
}

/** The end-of-day list: queued once per shop and day in owner_messages; read through the door as the system. */
async function dailyListFor(env: Env, companyId: string, day: string) {
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    return await runDailyList({ door: createDoor({ port: udhaarPortFor(env, db), store: createNeonDoorStore(db), authority: authorityFor(db) }), notify: createNeonOwnerMessages(db).notify }, { companyId, day });
  } finally {
    await db.end(); // D1
  }
}

/** The monthly access review for one company: members and roles, queued for its owner, and audited. */
async function accessReviewFor(env: Env, companyId: string, month: string) {
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    await runAccessReview({
      members: (c) => db.withTenant(c, async (q) =>
        (await q(`SELECT "userId" AS "userId", role FROM member WHERE "organizationId" = current_setting('app.company_id', true) ORDER BY role, "userId"`)).rows as { userId: string; role: string }[]),
      notify: createNeonOwnerMessages(db).notify,
      audit: createAuditLog(db, authorityFor(db)),
    }, { companyId, month });
  } finally {
    await db.end(); // D1
  }
}

/** Deletes one company's expired data (queued messages, audit rows, feedback) and records that it ran. */
async function retentionFor(env: Env, companyId: string, now: Date) {
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    await runRetention({ db, audit: createAuditLog(db, authorityFor(db)) }, { companyId, now });
  } finally {
    await db.end(); // D1
  }
}

/** Create a workflow instance with a stable id; a second start finds the first and does nothing. */
async function startOnce<P>(wf: Workflow<P>, id: string, params: P) {
  try {
    await wf.create({ id, params });
  } catch (e) {
    if (!/already exists|duplicate/i.test(String(e))) throw e;
  }
}

/**
 * One conversation per company member, named company:<companyId>:member:<userId>. The member is pinned
 * on the first message and stored; a later call for a different member or company is refused, so one
 * object can never serve two tenants.
 */
const YES_NO = /^(haan|han|ha|haa|ji|ji haan|yes|nahi|nai|na|no)[.!]?$/i;

export class Conversation extends DurableObject<Env> {
  #worker?: Awaited<ReturnType<typeof openUdhaarWorker>>;
  #ctx?: TenantContext;
  #db?: TenantDb & { end(): Promise<void> }; // its idle connections close after 30 s (the driver's default); forget() ends it
  #door?: Door;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    void ctx.blockConcurrencyWhile(async () => {
      const fallback = Date.now() + 60_000; // armed before anything can throw
      const current = await ctx.storage.getAlarm();
      if (current === null || current > fallback) await ctx.storage.setAlarm(fallback);
      const pinned = await ctx.storage.get<TenantContext>("tenant");
      if (pinned) await this.#open(pinned);
    });
  }

  async #open(tenant: TenantContext) {
    const db = neonTenantDb(this.env.DATABASE_URL);
    const models = workerModels({ config: adapterConfigFromEnv(this.env as any), log: createNeonOutboundLog(db), tag: { companyId: tenant.companyId, duty: "owner-messages" }, policy: (c) => policyOf(db, c) });
    const port = udhaarPortFor(this.env, db);
    const door = createDoor({ port, store: createNeonDoorStore(db), authority: authorityFor(db), paid: paidGate(db), experience: experienceSink(db), names: createReleaseStore(db) });
    this.#ctx = tenant;
    this.#worker = await openUdhaarWorker({
      storage: await openDurableObjectSqliteStorage(this.ctx.storage),
      models,
      model: modelRef(this.env.MODEL_ID, this.env.MODEL_PROVIDER),
      door,
      ctx: tenant,
      privacy: createPrivacy(() => port.listCustomers(tenant)), // step 31 (c): masked before the model
      onWake: (wake: Wake) => void this.#arm(wake).catch(() => this.ctx.abort("Alarm write failed")),
      onAnswered: async (entryMessageId, status) => {
        const outcome = status === "posted" ? "accepted" : status === "discarded" ? "discarded" : undefined;
        const jobId = await this.ctx.storage.get<string>(`entry-job:${entryMessageId}`); // the owner message that created it
        if (outcome && jobId) await createNeonUsageLog(db).setOutcome(tenant, jobId, outcome);
      },
    });
    this.#db = db;
    this.#door = door;
    await this.#arm(this.#worker.harness.wake());
    this.#worker.resume();
  }

  override async alarm(): Promise<void> {
    // Step 33 retention (the founder's 90 days): a conversation with no message for 90 days deletes itself.
    const pinned = await this.ctx.storage.get<TenantContext>("tenant");
    if (pinned && conversationExpired(await this.ctx.storage.get<number>("lastActive"), Date.now())) { await this.forget(pinned); return; }
    if (!this.#worker) { await this.#arm({ active: false } as Wake); return; }
    await this.#arm({ ...this.#worker.harness.wake(), active: true });
    this.#worker.resume();
  }

  async message(tenant: TenantContext, text: string, messageId: string, correlationId: string = crypto.randomUUID()): Promise<string> {
    if (!this.#ctx) {
      await this.ctx.storage.put("tenant", tenant);
      await this.#open(tenant);
    } else if (this.#ctx.companyId !== tenant.companyId || this.#ctx.userId !== tenant.userId) {
      throw new Error("this conversation belongs to another member");
    }
    const startedAt = Date.now();
    await this.ctx.storage.put("lastActive", startedAt);
    await this.#arm({ ...this.#worker!.harness.wake(), active: true });
    const totals = async () => {
      const m = Object.values((await this.#worker!.usage()).models ?? {})[0] as { input?: number; output?: number; cost?: { total?: number } } | undefined;
      return { input: m?.input ?? 0, output: m?.output ?? 0, cost: m?.cost?.total ?? 0 };
    };
    // D2 (step 28): ask the coordinator first, so one shop can't use up the day's free budget for every shop.
    // A plain haan or nahi still goes through: it answers a waiting entry, and the owner must always be able to.
    const day = new Date().toISOString().slice(0, 10);
    const coordinator = this.env.COORDINATOR.get(this.env.COORDINATOR.idFromName("udhaar-worker"));
    if (!YES_NO.test(text.trim())) {
      const gate = await coordinator.allow(day, tenant.companyId);
      if (!gate.ok) {
        console.log(JSON.stringify({ at: "budget", companyId: tenant.companyId, correlationId, reason: gate.reason }));
        return gate.reason === "stopped" ? "Ledger Desk abhi ruka hua hai. Thori der baad koshish karein." : "Aaj ki had poori ho gayi. Kal subah se phir likhein; aap ki entries mehfooz hain.";
      }
    }
    const before = await totals();
    const waitingBefore = new Set((await this.#door!.pending(tenant)).map((p) => p.proposalId));
    let reply: string;
    try { reply = await this.#worker!.handle(text, messageId); }
    catch (e) {
      // Step 31: fail closed. If names can't be masked, nothing goes to the model.
      if (e instanceof PrivacyUnavailable) {
        console.log(JSON.stringify({ at: "privacy", companyId: tenant.companyId, correlationId, outcome: "refused" }));
        return "Abhi thori der mein dobara likhein; aap ki entry mehfooz hai.";
      }
      throw e;
    }
    const created = (await this.#door!.pending(tenant)).filter((p) => !waitingBefore.has(p.proposalId));
    for (const p of created) await this.ctx.storage.put(`entry-job:${p.proposalId.slice(tenant.companyId.length + 1)}`, messageId);
    // Step 25: one usage row per job, with the correlation id the logs carry. Names and amounts never go in it.
    const d = usageDelta(before, await totals());
    await coordinator.record(day, tenant.companyId, d.tokensIn + d.tokensOut);
    const kind = created.length > 0 ? "entry" : d.tokensIn === 0 ? "answer" : "question";
    await createNeonUsageLog(this.#db!).record(tenant, { jobId: messageId, correlationId, kind, model: d.tokensIn ? this.env.MODEL_ID : null, ...d, durationMs: Date.now() - startedAt });
    console.log(JSON.stringify({ at: "job", companyId: tenant.companyId, correlationId, kind, ms: Date.now() - startedAt }));
    return reply;
  }

  /** Step 30: deletes this member's conversation (every message, the worker's state, the alarm). */
  async forget(tenant: TenantContext): Promise<"deleted" | "empty"> {
    const pinned = await this.ctx.storage.get<TenantContext>("tenant");
    if (!pinned) return "empty";
    if (pinned.companyId !== tenant.companyId || pinned.userId !== tenant.userId) throw new Error("this conversation belongs to another member");
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    await this.#db?.end().catch(() => {}); // code review, 17 Dec 2026: don't keep the pool of a forgotten conversation
    this.#worker = undefined; this.#ctx = undefined; this.#door = undefined; this.#db = undefined;
    return "deleted";
  }

  async #arm(wake: Wake): Promise<void> {
    const heartbeat = wake.active ? Date.now() + 60_000 : undefined;
    const lastActive = await this.ctx.storage.get<number>("lastActive");
    const expiry = lastActive === undefined ? undefined : conversationExpiresAt(lastActive); // step 33: 90 days idle
    const at = [heartbeat, wake.at, expiry].filter((x): x is number => x !== undefined).reduce<number | undefined>((m, x) => (m === undefined ? x : Math.min(m, x)), undefined);
    if (at === undefined) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(at);
  }
}

const page = (title: string, body: string, status = 200) =>
  new Response(`<!doctype html><meta name="viewport" content="width=device-width"><title>${title}</title><body style="font-family:system-ui;max-width:28rem;margin:2rem auto;padding:0 1rem">${body}</body>`, { status, headers: { "content-type": "text/html; charset=utf-8" } });
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function route(req: Request, env: Env, pools: ReturnType<typeof poolTracker>): Promise<Response> {
    const url = new URL(req.url);
    // A simulated wallet webhook: the signature is checked FIRST, then the event is accepted once and
    // recorded in the case file as observed (the wallet is the authority on its payments). It never posts
    // a repayment by itself: the owner still confirms.
    if (req.method === "POST" && url.pathname === "/webhook/wallet") {
      const body = await req.text();
      const v = await verifyWebhook(env.WALLET_WEBHOOK_SECRET, { timestamp: req.headers.get("x-timestamp"), signature: req.headers.get("x-signature") }, body);
      if (!v.ok) return new Response("refused", { status: 401 });
      const ev = JSON.parse(body) as { eventId: string; account: string; amount: string; currency: string };
      const companyId = WALLET_ACCOUNTS[ev.account]; // our own mapping of the sender's account, never the body's word
      if (!companyId) return new Response("unknown account", { status: 404 });
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const ctx = { companyId, userId: "system:wallet" };
      await createNeonAcceptOnce(db).handle(ctx, "wallet-webhook", ev.eventId, async () => {
        const cf = createNeonCaseFile(db);
        const matter = `udhaar-close:${karachiPeriod(new Date())}`;
        await cf.openMatter(ctx, matter, "udhaar-close");
        await cf.observed(ctx, matter, { what: `wallet payment received ${ev.amount} ${ev.currency}`, evidenceId: `wallet:${ev.eventId}` }, new Date().toISOString());
      });
      return new Response("ok");
    }
    // Step 20: sign-in (Better Auth), the small API, the WhatsApp door and signed approval links.
    if (url.pathname === "/admin/daily-list") {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const audit = createAuditLog(db, authorityFor(db));
      return dailyListRoute(env.ADMIN_TOKEN, async (shop, day) => {
        const r = await dailyListFor(env, shop, day);
        await audit.record({ companyId: shop, actor: "founder:admin" }, "admin_action", { route: "/admin/daily-list", day });
        return r;
      }, () => allShops(env), req);
    }
    if (url.pathname === "/status" && req.method === "GET") {
      return statusPage(async () => {
        const { Pool } = await import("@neondatabase/serverless");
        const pool = pools.track(new Pool({ connectionString: env.DATABASE_URL }));
        await pool.query("SELECT 1");
      }, (env as any).CF_VERSION_METADATA?.id ?? "unknown");
    }
    if (url.pathname === "/admin/payment") {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const audit = createAuditLog(db, authorityFor(db));
      return paymentRoute(env.ADMIN_TOKEN, async (p) => {
        const ctx = { companyId: p.companyId, userId: "founder:admin" };
        const r = await createNeonBilling(db).recordPayment(ctx, { ...p, today: new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10) });
        await audit.record({ companyId: p.companyId, actor: "founder:admin" }, "admin_action", { route: "/admin/payment", provider: p.provider, months: p.months, result: r.status });
        return r;
      }, req);
    }
    if (url.pathname === "/admin/export") {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const authority = authorityFor(db);
      const door = createDoor({ port: udhaarPortFor(env, db), store: createNeonDoorStore(db), authority });
      const audit = createAuditLog(db, authority);
      return exportRoute(env.ADMIN_TOKEN, (companyId) => door.exportBooks({ companyId, userId: EXPORT_IDENTITY }),
        (companyId, detail) => audit.record({ companyId, actor: "founder:admin" }, "export", detail), req);
    }
    if (url.pathname === "/admin/weekly-brief") {
      // Step 42: the same brief on demand, ADMIN_TOKEN only. Counts, no names.
      if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 32) return new Response("not found", { status: 404 });
      if (req.method !== "POST" || !(await sameSecret(req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "", env.ADMIN_TOKEN))) return new Response("refused", { status: 401 });
      return new Response((await buildWeeklyBrief(env, lastWeekStart(new Date()))).text, { headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    if (url.pathname === "/admin/lessons") {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const audit = createAuditLog(db, authorityFor(db));
      return lessonsRoute(env.ADMIN_TOKEN, {
        store: () => createLearningStore(db),
        audit: (companyId, detail) => audit.record({ companyId, actor: "founder:admin" }, "approval", detail),
        runNow: (companyId, day) => learningRun({ companyId, userId: "system:dream" }, { learning: createLearningStore(db), releases: createReleaseStore(db), complete: groqComplete(env, db, companyId) }, learningModels(env as any), day),
        releases: () => createReleaseStore(db),
      }, req);
    }
    if (url.pathname === "/admin/outreach") {
      return withOwnerQuery(env, (q) => outreachRoute(env.ADMIN_TOKEN, () => createOutreachStore(q), req));
    }
    if (url.pathname === "/admin/forget-conversations") {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const audit = createAuditLog(db, authorityFor(db));
      return forgetConversations(env.ADMIN_TOKEN, async (companyId, userId) => {
        const r = await env.CONVERSATION.get(env.CONVERSATION.idFromName(memberConversation({ companyId, userId }))).forget({ companyId, userId });
        await audit.record({ companyId, actor: "founder:admin" }, "admin_action", { route: "/admin/forget-conversations", member: userId, result: r });
        return r;
      }, req);
    }
    if (url.pathname.startsWith("/api/auth/")) return pools.track(requestAuth(env)).handler(req);
    if (url.pathname.startsWith("/api/v1/")) {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const authority = authorityFor(db);
      const door = createDoor({ port: udhaarPortFor(env, db), store: createNeonDoorStore(db), authority, paid: paidGate(db), experience: experienceSink(db), names: createReleaseStore(db) });
      return apiV1({ door, authority, sessions: betterAuthSessions(requestAuth(env, db.pool as any)), links: createNeonLinkStore(db), feedback: createNeonFeedbackStore(db), audit: createAuditLog(db, authority), connectRules: createNeonConnectRules(db) }, req);
    }
    // Step 40: OAuth discovery for AI apps (RFC 9728 protected-resource metadata, RFC 8414 server metadata) and the
    // three small pages of the connect flow. Better Auth's plugins answer the /.well-known paths themselves.
    const discovery = discoveryPath(url.pathname);
    if (discovery) {
      const target = new URL(url); target.pathname = discovery;
      return pools.track(requestAuth(env)).handler(new Request(target, req));
    }
    if (url.pathname.startsWith("/connect/quickbooks")) {
      if (!qboConfigured(env)) return new Response("not found", { status: 404 });
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const authority = authorityFor(db);
      const connections = qboConnectionsFor(env, db);
      const audit = createAuditLog(db, authority);
      const redirectUri = `${env.BETTER_AUTH_URL}/connect/quickbooks/callback`;
      return qboConnectRoute({
        tenant: (r) => resolveTenant(betterAuthSessions(pools.track(requestAuth(env))), authority, r),
        secret: env.APPROVAL_LINK_SECRET,
        clientId: env.INTUIT_CLIENT_ID!,
        redirectUri,
        authorizeUrl: (state) => intuitAuthorizeUrl(env.INTUIT_CLIENT_ID!, redirectUri, state),
        exchange: (code) => intuitExchange(env.INTUIT_CLIENT_ID!, env.INTUIT_CLIENT_SECRET!, code, redirectUri),
        save: (t, c) => connections.save(t.ctx, c),
        activate: (t, itemId) => connections.activate(t.ctx, itemId),
        audit: (t, detail) => audit.record({ companyId: t.ctx.companyId, actor: t.ctx.userId }, "approval", detail),
      }, req);
    }
    // Step 8 (ambient): the inbox as a web page, the link a WhatsApp alert carries. The person signs in themselves.
    if (url.pathname === "/inbox" || url.pathname.startsWith("/inbox/")) {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const sessions = betterAuthSessions(requestAuth(env, db.pool as any));
      const who = await webViewer(sessions, db, req);
      if (!who) return new Response("Sign in first.", { status: 401 });
      const inbox = await inboxFor(env, db, who.companyId);
      if (!inbox) return new Response("The inbox isn't connected for this company yet.", { status: 404 });
      try { return await handleInbox(req, inbox, async () => who); } finally { await inbox.close(); }
    }
    // Step 10 (ambient): "What did you do today?", from the activity records, for the owner and the accountant.
    if (url.pathname === "/activity" && req.method === "GET") {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const who = await webViewer(betterAuthSessions(requestAuth(env, db.pool as any)), db, req);
      if (!who) return new Response("Sign in first.", { status: 401 });
      if (who.role === "viewer") return new Response("Only the owner and the accountant can read this.", { status: 403 });
      const t = await todayFor(db, who.companyId);
      return new Response(t ? tellToday(t) : "The worker has no identity at this company yet.", { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
    }
    // Step 10 (ambient): the owner sees and sets what the worker may spend.
    if (url.pathname === "/limits" || url.pathname === "/limits/yes") {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const who = await webViewer(betterAuthSessions(requestAuth(env, db.pool as any)), db, req);
      if (!who) return new Response("Sign in first.", { status: 401 });
      return handleLimits(req, { db, meter: createNeonMeter(db), now: () => new Date().toISOString(), waiting: (o) => createNeonRecords(db).waiting(o) }, { orgId: who.companyId, userId: who.userId, role: who.role });
    }
    // Step 18 (ambient): the owner sees the month's checks, approves more, and adds monitoring to the plan.
    if (url.pathname === "/allowance") {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const who = await webViewer(betterAuthSessions(requestAuth(env, db.pool as any)), db, req);
      if (!who) return new Response("Sign in first.", { status: 401 });
      return handleAllowance(req, { db, now: () => new Date().toISOString(), waiting: (o) => createNeonRecords(db).waiting(o) }, { orgId: who.companyId, userId: who.userId, role: who.role });
    }
    // Step 15 (ambient): the owner sees and chooses which model providers her data may go to.
    if (url.pathname === "/providers" || url.pathname === "/providers/yes") {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const who = await webViewer(betterAuthSessions(requestAuth(env, db.pool as any)), db, req);
      if (!who) return new Response("Sign in first.", { status: 401 });
      return handleProviders(req, { db, now: () => new Date().toISOString() }, { orgId: who.companyId, userId: who.userId, role: who.role });
    }
    // Step 13 (ambient): a person does the one step a portal asks of a person, and hands the browser back.
    if (url.pathname.startsWith("/takeover/")) {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const who = await webViewer(betterAuthSessions(requestAuth(env, db.pool as any)), db, req);
      if (!who) return new Response("Sign in first.", { status: 401 });
      if (!env.BROWSER_RUNNER) return new Response("Not found", { status: 404 });
      return handleTakeOver(req, browserClient(env.BROWSER_RUNNER, who.companyId), { userId: who.userId, role: who.role });
    }
    // Step 14 (ambient): the accountant opens the month's workbook and says whether it is right.
    if (url.pathname.startsWith("/close/")) {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const who = await webViewer(betterAuthSessions(requestAuth(env, db.pool as any)), db, req);
      if (!who) return new Response("Sign in first.", { status: 401 });
      const now = () => new Date().toISOString();
      return handleClose(req, { store: computerStore(db, who.companyId, now), records: createNeonRecords(db), now }, { companyId: who.companyId, userId: who.userId, role: who.role });
    }
    // Step 12 (ambient): the owner disconnects a source, or connects it again.
    if (url.pathname === "/sources") {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const who = await webViewer(betterAuthSessions(requestAuth(env, db.pool as any)), db, req);
      if (!who) return new Response("Sign in first.", { status: 401 });
      return handleSources(req, { db, now: () => new Date().toISOString() }, { orgId: who.companyId, userId: who.userId, role: who.role });
    }
    // Step 9 (ambient): what the worker remembers, for the owner to read, add to and delete.
    if (url.pathname === "/memory" || url.pathname.startsWith("/memory/")) {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const who = await webViewer(betterAuthSessions(requestAuth(env, db.pool as any)), db, req);
      if (!who) return new Response("Sign in first.", { status: 401 });
      const inbox = await inboxFor(env, db, who.companyId);
      if (!inbox) return new Response("The inbox isn't connected for this company yet.", { status: 404 });
      const memory = { store: createNeonCorrectionStore(db), now: inbox.now, past: pastFrom(inbox.records, () => inbox.sources, inbox.now), duties: inbox.duties };
      try { return await handleMemory(req, memory, { orgId: who.companyId, userId: who.userId, role: who.role === "viewer" ? "staff" : who.role }); } finally { await inbox.close(); }
    }
    if (req.method === "GET" && url.pathname === "/sign-in") return signInPage();
    if (req.method === "GET" && url.pathname === "/consent") return consentPage();
    if (req.method === "GET" && url.pathname === "/choose-shop") return chooseShopPage();
    if (url.pathname === "/mcp") {
      // Diagnostics for AI-app connections: the JSON-RPC method and our HTTP status, never ids, tokens or content.
      const started = Date.now();
      const method = req.method === "POST" ? await req.clone().json().then((b: any) => (Array.isArray(b) ? b.map((x) => x?.method).join(",") : b?.method) ?? "?", () => "unparsed") : req.method;
      const res = await mcpRoute();
      console.log(JSON.stringify({ at: "mcp-http", method, status: res.status, bearer: (req.headers.get("authorization") ?? "").startsWith("Bearer "), ms: Date.now() - started, type: res.headers.get("content-type") }));
      return res;
    }
    async function mcpRoute(): Promise<Response> {
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const authority = authorityFor(db);
      const auth = requestAuth(env, db.pool as any); // the request's own pool, ended with db
      // An AI app's OAuth access token is a JWT (three dot-separated parts): skip the session lookup for it, one
      // round trip fewer. Anything else (a Better Auth session cookie or bearer) still goes through the session.
      const bearer = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1] ?? "";
      const isJwt = bearer.split(".").length === 3;
      const session = isJwt ? { ok: false as const, status: 401, reason: "token" } : await resolveTenant(betterAuthSessions(auth), authority, req);
      if (session.ok) return serveMcp(session.tenant, req, db);
      if (session.status === 403) return new Response(session.reason, { status: 403 });
      // No Better Auth session: an AI app's OAuth access token, verified against our own keys, issuer and audience.
      // Without one, the 401 names our protected-resource metadata so Claude or ChatGPT can start the sign-in.
      return auth.inScope(() => requireMcpAuth(auth, async (r, claims) => {
        const t = await tenantFromAccessToken(authority, claims as { sub?: unknown; company_id?: unknown });
        if (!t.ok) {
          console.log(JSON.stringify({ at: "mcp-auth", status: t.status, reason: t.reason })); // no ids, no token
          return new Response(t.reason, { status: t.status });
        }
        return serveMcp(t.tenant, r, db);
      }, { resource: mcpResource(env) })(req));
    }
    async function serveMcp(tenant: Tenant, req: Request, reuse?: ReturnType<typeof neonTenantDb>): Promise<Response> {
      // One pool per request: each new Neon connection costs several round trips.
      const db = reuse ?? pools.track(neonTenantDb(env.DATABASE_URL));
      const authority = authorityFor(db);
      const t = { tenant };
      // Step 39 (founder's "11.a"): the shop's owner decides who may connect; the default is the owner only.
      if (!mayConnect(await createNeonConnectRules(db).rolesFor(t.tenant.ctx.companyId), t.tenant.role))
        return new Response("Your shop's owner has not allowed your role to connect Ledger Desk to an AI app.", { status: 403 });
      const door = createDoor({ port: udhaarPortFor(env, db), store: createNeonDoorStore(db), authority, paid: paidGate(db), experience: experienceSink(db), names: createReleaseStore(db) });
      const audit = createAuditLog(db, authority);
      const skills = {
        store: createNeonShopRulesStore(db),
        audit: (companyId: string, actor: string, detail: Record<string, string | number>) => audit.record({ companyId, actor }, "approval", detail),
        currentRole: (companyId: string, userId: string) => authority.roleOf(companyId, userId),
      };
      const longWork = env.MCP_SEAL_KEY ? {
        jobs: workflowJobs(env),
        sealKey: env.MCP_SEAL_KEY,
        approvalLink: async (companyId: string, userId: string, jobId: string) =>
          `${env.BETTER_AUTH_URL}/approve?t=${encodeURIComponent(await mintApprovalToken(env.APPROVAL_LINK_SECRET, { companyId, userId, action: "approve_close", ref: jobId }, 24 * 3600))}`,
        currentRole: (companyId: string, userId: string) => authority.roleOf(companyId, userId),
      } : undefined;
      // Founder's "a" (16 Dec 2026): a signed link for one waiting entry, for the signed-in person only.
      const entryLink = async (c: { companyId: string; userId: string }, proposalId: string) =>
        `${env.BETTER_AUTH_URL}/approve?t=${encodeURIComponent(await mintApprovalToken(env.APPROVAL_LINK_SECRET, { companyId: c.companyId, userId: c.userId, action: "confirm_udhaar", ref: proposalId }, ENTRY_LINK_TTL_SECONDS))}`;
      // Step 8 (ambient): the person's inbox, when the company's sources are connected; its role is re-read per call.
      const inboxDeps = await inboxFor(env, db, t.tenant.ctx.companyId);
      const inbox = inboxDeps ? { deps: inboxDeps, roleOf: inboxRoleOf(db), today: (companyId: string) => todayFor(db, companyId) } : undefined;
      return mcpHandler.fetch(req, { authInfo: { token: "verified-by-tenant-module", clientId: "ledger-desk", scopes: [], extra: { tenant: t.tenant, door, longWork, skills, entryLink, inbox } } as any });
    }
    if (url.pathname === "/webhook/whatsapp" && req.method === "GET") {
      // Meta's one-time webhook check: echo the challenge only if the verify token matches ours.
      const ok = url.searchParams.get("hub.mode") === "subscribe" && !!env.WHATSAPP_VERIFY_TOKEN && url.searchParams.get("hub.verify_token") === env.WHATSAPP_VERIFY_TOKEN;
      return ok ? new Response(url.searchParams.get("hub.challenge") ?? "") : new Response("refused", { status: 403 });
    }
    if (url.pathname === "/webhook/whatsapp" && req.method === "POST") {
      const raw = await req.text();
      if (!(await verifyMetaSignature(env.WHATSAPP_APP_SECRET, req.headers.get("x-hub-signature-256"), raw))) return new Response("refused", { status: 401 });
      const db = pools.track(neonTenantDb(env.DATABASE_URL));
      const deps = {
        links: createNeonLinkStore(db),
        authority: authorityFor(db),
        acceptOnce: createNeonAcceptOnce(db),
        converse: (t: TenantContext, text: string, messageId: string) =>
          env.CONVERSATION.get(env.CONVERSATION.idFromName(memberConversation(t))).message(t, text, messageId),
        send: (to: string, text: string) => sendWhatsApp(env, to, text),
        allow: (waId: string, kind: "message" | "invite") => createNeonRateLimit(db, { message: DAILY_MESSAGES, invite: DAILY_INVITES })(waId, kind),
        balancesText: async (t: TenantContext) => {
          const port = udhaarPortFor(env, db);
    const door = createDoor({ port, store: createNeonDoorStore(db), authority: authorityFor(db), paid: paidGate(db), experience: experienceSink(db), names: createReleaseStore(db) });
          const b = await door.balances(t); // the door re-checks the role
          return b.balances.map((x) => `${x.name}: Rs ${x.balance}`).join("\n") || "Koi udhaar baaki nahi.";
        },
      };
      const inbound = parseInbound(JSON.parse(raw));
      // Step 41: a reply from an outreach contact stops its follow-ups ("stop" ends them for good). No-op for others.
      if (inbound.some((m) => m.kind === "text")) await withOwnerQuery(env, async (q) => {
        const o = createOutreachStore(q);
        for (const m of inbound) if (m.kind === "text") await o.markReply(m.from, m.text ?? "");
      }).catch(() => {}); // never block the shop's own message on the tracker
      for (const m of inbound) await handleInbound(deps, m);
      return new Response("ok"); // 200 quickly, or Meta redelivers; duplicates are handled once anyway
    }
    if (url.pathname === "/approve") {
      const t = url.searchParams.get("t") ?? "";
      if (await isEntryLink(env.APPROVAL_LINK_SECRET, t)) {
        // One waiting entry, answered by the owner in a browser (founder's "a", 16 Dec 2026).
        const db = pools.track(neonTenantDb(env.DATABASE_URL));
        const authority = authorityFor(db);
        const door = createDoor({ port: udhaarPortFor(env, db), store: createNeonDoorStore(db), authority, paid: paidGate(db), experience: experienceSink(db), names: createReleaseStore(db) });
        const deps: EntryLinkDeps = {
          secret: env.APPROVAL_LINK_SECRET,
          sessions: betterAuthSessions(pools.track(requestAuth(env))),
          authority,
          pending: (c) => door.pending(c),
          confirm: (c, proposalId, answer) => door.confirmUdhaar(c, { proposalId, answer }),
          useOnce: async (companyId, nonce) => (await createNeonAcceptOnce(db).handle({ companyId, userId: "system:approval" }, "entry-link", nonce, async () => {})) === "handled",
          audit: (c, detail) => createAuditLog(db, authority).record({ companyId: c.companyId, actor: c.userId }, "approval", detail),
        };
        if (req.method === "GET") return entryLinkPage(await showEntryLink(deps, req, t), t);
        if (req.method === "POST") {
          const answer = String((await req.formData().catch(() => new FormData())).get("answer") ?? "");
          return entryLinkPage(await answerEntryLink(deps, req, t, answer), t);
        }
        return new Response("method not allowed", { status: 405 });
      }
      if (req.method === "GET") {
        // Opening the link does nothing by itself (link previewers open links too): the owner must press the button.
        return page("Ledger Desk", `<h1>Mahine ka udhaar hisaab</h1><p>Agar WhatsApp par bheja hisaab sahi hai to neeche dabayein. Pehle sign in hona zaroori hai.</p><form method="post" action="/approve?t=${encodeURIComponent(t)}"><button style="font-size:1.2rem;padding:.6rem 1.2rem">Theek hai</button></form>`);
      }
      if (req.method === "POST") {
        const db = pools.track(neonTenantDb(env.DATABASE_URL));
        const r = await useApprovalLink({
          secret: env.APPROVAL_LINK_SECRET,
          sessions: betterAuthSessions(pools.track(requestAuth(env))),
          authority: authorityFor(db),
          useOnce: async (companyId, nonce) => (await createNeonAcceptOnce(db).handle({ companyId, userId: "system:approval" }, "approval-link", nonce, async () => {})) === "handled",
          approve: async (c) => {
            await (await env.UDHAAR_CLOSE.get(c.ref)).sendEvent({ type: "owner-check", payload: { answer: "haan", userId: c.userId } });
            await createAuditLog(db, authorityFor(db)).record({ companyId: c.companyId, actor: c.userId }, "approval", { action: "approve_close", ref: c.ref });
          },
        }, req, t);
        return page("Ledger Desk", r.status === 200 ? "<h1>Shukriya</h1><p>Hisaab band ho raha hai.</p>" : `<h1>Nahi ho saka</h1><p>${escapeHtml(r.reason)}</p>`, r.status);
      }
    }
    return new Response("not found", { status: 404 });
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // D1 (step 28): every pool this request opens is ended after the response, even when a route throws.
    const limited = await limitBody(req); // D10: never read a body past 256 KB
    if (limited instanceof Response) return limited;
    const pools = poolTracker();
    let res: Response;
    try {
      res = await route(limited, env, pools);
    } catch (e) {
      ctx.waitUntil(pools.endAll());
      throw e;
    }
    // A streamed body (an MCP answer) may still be querying Neon: end the pools only once it has been sent.
    const { response, finished } = whenBodyDone(res);
    ctx.waitUntil(finished.then(() => pools.endAll()));
    return response;
  },
  // Two Cron Triggers (wrangler.jsonc; the Free plan allows 5 per account, so one expression fires twice):
  // "0,30 18,19 * * *": 18:00 UTC = 11 PM Karachi (month-end close, only on the last day) and 19:30 UTC =
  // 12:30 AM Karachi (the end-of-day list, founder's "12.30 ka time sahi hai"; the shops close at 12); the other
  // two firings do nothing. "0 3 * * *": 8 AM Karachi (morning reminder).
  // Step 6: the events consumer, the worker's only entry for source events (src/triggers/).
  async queue(batch: MessageBatch<unknown>, env: Env): Promise<void> {
    await triggerQueue(batch as never, env as never, (db, duties, tenant, duty) => correctionsFor(createNeonCorrectionStore(db), duties, tenant, duty));
  },
  // Step 10: mail to the worker's own address (Email Routing) becomes an event on the same queue.
  async email(message: ForwardableEmailMessage, env: Env): Promise<void> {
    await triggerEmail(message, env as never);
  },
  async scheduled(controller: ScheduledController, env: Env): Promise<void> {
    const at = new Date(controller.scheduledTime);
    // Step 6: every 15 minutes, the duties' schedules in each tenant's time zone.
    if (controller.cron === "*/15 * * * *") {
      await triggerTick(controller.scheduledTime, env as never, (db, duties, tenant, duty) => correctionsFor(createNeonCorrectionStore(db), duties, tenant, duty), (db, duties, tenant, duty) => endedFor(createNeonCorrectionStore(db), duties, tenant, duty));
      return;
    }
    const coordinator = env.COORDINATOR.get(env.COORDINATOR.idFromName("udhaar-worker"));
    if (!(await coordinator.mayStart()).ok) return; // the stop switch halts new work
    // Step 42: every Monday at 8 AM Karachi, the weekly brief goes to the founder's WhatsApp (FOUNDER_WA_ID, a
    // secret). Free text works only inside WhatsApp's 24-hour window, so a failure is logged, never retried here.
    if (controller.cron === "0 3 * * *" && at.getUTCDay() === 1) {
      const brief = await buildWeeklyBrief(env, lastWeekStart(at));
      console.log(JSON.stringify({ at: "weekly-brief", activeShops: brief.thisWeek.activeShops, entries: brief.thisWeek.entries }));
      if (env.FOUNDER_WA_ID) await sendWhatsApp(env, env.FOUNDER_WA_ID, brief.text).catch((e) => console.log(JSON.stringify({ at: "weekly-brief", sent: false, error: errName(e) })));
    }
    // Step 46: the company's own workers. Daily count at 00:30 Karachi (for the day that ended), monthly finance
    // on the 1st at 8 AM Karachi (for the month that ended). Both only read counts and message people.
    if (controller.cron === "0,30 18,19 * * *" && at.getUTCHours() === 19 && at.getUTCMinutes() === 30) {
      await deliverReport(env, "daily-count", await buildDailyCount(env, listDayFor(at), at)).catch((e) => console.log(JSON.stringify({ at: "daily-count", error: errName(e) })));
    }
    if (controller.cron === "0,30 18,19 * * *" && at.getUTCHours() === 19 && at.getUTCMinutes() === 30 && env.SANDBOX_COMPANY_ID && env.SANDBOX_OWNER_ID) {
      // Step 47: the sandbox shop goes back to the same made-up books every night (refused unless its slug is "sandbox-").
      const db = neonTenantDb(env.DATABASE_URL);
      try {
        const owner = { companyId: env.SANDBOX_COMPANY_ID, userId: env.SANDBOX_OWNER_ID };
        const door = createDoor({ port: createNativeNeonUdhaarPort(db), store: createNeonDoorStore(db), authority: authorityFor(db) });
        const r = await withOwnerQuery(env, (q) => resetSandbox(q, door, owner, karachiDay(at)));
        console.log(JSON.stringify({ at: "sandbox-reset", ...r }));
      } catch (e) { console.log(JSON.stringify({ at: "sandbox-reset", error: errName(e) })); } finally { await db.end(); }
    }
    if (controller.cron === "0 3 * * *" && karachiDay(at).endsWith("-01")) {
      const d = new Date(Date.parse(`${karachiDay(at)}T00:00:00Z`) - 86400_000).toISOString().slice(0, 7);
      await deliverReport(env, "monthly-finance", await buildMonthlyFinance(env, d)).catch((e) => console.log(JSON.stringify({ at: "monthly-finance", error: errName(e) })));
    }
    // Step 41: at 8 AM Karachi, send what the founder approved, as approved templates. Without the template's
    // name configured, nothing is sent (and staging has no Cron at all).
    if (controller.cron === "0 3 * * *" && env.WHATSAPP_OUTREACH_TEMPLATE) {
      const template = env.WHATSAPP_OUTREACH_TEMPLATE;
      const r = await withOwnerQuery(env, (q) => createOutreachStore(q).sendApproved((to) => sendOutreachTemplate(env, to, template)));
      console.log(JSON.stringify({ at: "outreach", ...r }));
    }
    for (const shop of await allShops(env)) {
      const evening = controller.cron === "0,30 18,19 * * *";
      if (evening && at.getUTCHours() === 19 && at.getUTCMinutes() === 30) await dailyListFor(env, shop, listDayFor(at));
      if (evening && at.getUTCHours() === 18 && at.getUTCMinutes() === 0 && isLastDayInKarachi(at)) {
        const period = karachiPeriod(at);
        await startOnce(env.UDHAAR_CLOSE, closeId(shop, period), { companyId: shop, period });
      }
      if (controller.cron === "0 3 * * *") await startOnce(env.MORNING_REMINDER, reminderId(shop, at), { companyId: shop, day: karachiDay(at) });
      // Step 43: weekly learning on Mondays, one run per shop and week (the id makes a second start a no-op).
      if (controller.cron === "0 3 * * *" && at.getUTCDay() === 1 && env.DREAM) await startOnce(env.DREAM, `dream-${shop}-${karachiDay(at)}`, { companyId: shop, day: karachiDay(at) });
      // Step 33: the monthly access review, on the 1st at 8 AM Karachi, for the month that is starting.
      if (controller.cron === "0 3 * * *" && karachiDay(at).endsWith("-01")) await accessReviewFor(env, shop, karachiDay(at).slice(0, 7));
      // Step 33: retention, every day at 8 AM Karachi (the founder's periods, fixed in migrations/015).
      if (controller.cron === "0 3 * * *") await retentionFor(env, shop, at);
    }
  },
} satisfies ExportedHandler<Env>;

export const memberConversation = (ctx: TenantContext) => `company:${ctx.companyId}:member:${ctx.userId}`;
