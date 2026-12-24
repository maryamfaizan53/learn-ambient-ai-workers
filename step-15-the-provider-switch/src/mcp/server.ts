// The Claude/ChatGPT face (step 21): an MCP server built per request for one verified member.
// - Tools are the SAME definitions the WhatsApp worker uses (src/tools/udhaar.ts); nothing new lives here
//   except how a person confirms: confirm_udhaar takes no answer from the model. The answer comes from
//   the person through an MCP elicitation ("sahi hai?"), so a model can never confirm an entry by itself.
// - The tenant (person, company, role) was resolved by the tenant module before this server exists, and
//   every tool still checks the role contract here and again in the door.
// - Each call is logged with company, tool and correlation id; never with record contents.
import { z } from "zod";
import { McpServer, acceptedContent, inputRequired } from "@modelcontextprotocol/server";
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { REVIEW_HTML } from "../screens/review.generated.ts";
import { DASHBOARD_HTML } from "../screens/dashboard.generated.ts";
import { Layout, buildDashboard, dashboardText } from "../dashboard/parts.ts";
import { attachSkills, createLedgerSkillSource, SHOP_RULES_URI } from "../skills/source.ts";
import { checkRules, NotPersonal, renderShopRules, ShopRulesInput, type ShopRulesStore } from "../skills/shop-rules.ts";
import { ownsJob, type Jobs } from "../process/jobs.ts";
import { seal, unseal } from "./seal.ts";
import { may, type Action } from "../auth/roles.ts";
import { Refused, type Door } from "../dsor/door.ts";
import type { Tenant } from "../tenant/tenant.ts";
import { udhaarTools } from "../tools/udhaar.ts";
import { registerInbox, type InboxMcp } from "../inbox/mcp.ts";

export type CallLog = (e: { companyId: string; tool: string; correlationId: string; outcome: "ok" | "refused" | "error" }) => void;
export type McpDeps = {
  door: Door; tenant: Tenant; log?: CallLog; correlationId?: () => string;
  /** Step 39: skills over MCP and the shop's own rules. Without it, no skills are offered. */
  skills?: {
    store: ShopRulesStore;
    /** Writes the approval to the company's audit log. */
    audit(companyId: string, actor: string, detail: Record<string, string | number>): Promise<void>;
    /** Re-reads the person's role now (database), before an approval. */
    currentRole(companyId: string, userId: string): Promise<string | undefined>;
  };
  /** Step 8 (ambient): the person's inbox. Without it, the inbox tools are not offered. */
  inbox?: InboxMcp;
  /** The clock for read-only views (step 38's dashboard); tests pin it. */
  now?: () => Date;
  /** Founder's "a" (16 Dec 2026): where the AI app shows no yes/no form, a signed link for this one entry, for the
   *  signed-in person only. Opening it needs their own sign-in in a browser; the model can't press it. */
  entryLink?: (ctx: { companyId: string; userId: string }, proposalId: string) => Promise<string>;
  /** Step 23 (long work). Without these, the long-work tools are not offered. */
  longWork?: {
    jobs: Jobs;
    sealKey: string; // 32+ characters, a secret
    /** The signed approval link (step 20), used when the app can't show a confirmation form. */
    approvalLink(companyId: string, userId: string, jobId: string): Promise<string>;
    /** Re-reads the person's role now (database), before anything consequential. */
    currentRole(companyId: string, userId: string): Promise<string | undefined>;
    now?: () => number;
  };
};

const text = (t: string) => ({ type: "text" as const, text: t });
const confirmAnswer = z.object({ answer: z.enum(["yes", "no", "new_customer"]).describe("haan = yes, nahi = no, new_customer = yeh koi aur shakhs hai") });

/**
 * Whether this request's client can show the owner a form (MCP elicitation). In the 2026-07-28 protocol each
 * request carries its own client capabilities; older clients declared them once at initialize. Claude.ai (Dec
 * 2026) declares none, so a confirmation there must not be asked as a form, and the model must never answer it.
 */
function canElicit(server: McpServer, ctx: unknown): boolean {
  const envelope = (ctx as { mcpReq?: { envelope?: Record<string, any>; _meta?: Record<string, any> } })?.mcpReq;
  const caps = envelope?.envelope?.["io.modelcontextprotocol/clientCapabilities"] ?? envelope?._meta?.["io.modelcontextprotocol/clientCapabilities"];
  if (caps) return !!caps.elicitation;
  return !!(server as any).getClientCapabilities?.()?.elicitation || !!(server as any).server?.getClientCapabilities?.()?.elicitation;
}
const NO_FORM = "This AI app can't show the owner a yes/no form, so nothing was posted and the entry is still waiting. " +
  "Only the owner can confirm it: not you. Tell the owner it is waiting; they can confirm it in Ledger Desk's WhatsApp chat or in an AI app that shows forms.";

export function buildMcpServer(deps: McpDeps) {
  const { door, tenant } = deps;
  const tools = udhaarTools(door);
  // No form in this AI app: post nothing, and give the owner a link of their own where one can be made.
  const noForm = async (proposalId: string) => {
    let link: string | undefined;
    if (deps.entryLink && may(tenant.role, "confirm_udhaar")) link = await deps.entryLink(tenant.ctx, proposalId);
    const say = link ? `${NO_FORM} The owner can also open this link, sign in and press Haan or Nahi (it works once, for 24 hours, only for them): ${link}` : NO_FORM;
    return { content: [text(say)], structuredContent: { status: "waiting", proposalId, reason: "no_form_in_this_app", ...(link ? { link } : {}) } };
  };
  const server = new McpServer({ name: "ledger-desk", version: "0.1.0" }, { instructions: "Ledger Desk keeps a small shop's udhaar (credit) book. Every entry is prepared first and posted only after the owner says it is right." });
  const cid = deps.correlationId ?? (() => crypto.randomUUID());

  async function guarded<T>(tool: string, action: Action, work: () => Promise<T>) {
    const correlationId = cid();
    if (!may(tenant.role, action)) {
      deps.log?.({ companyId: tenant.ctx.companyId, tool, correlationId, outcome: "refused" });
      return { isError: true, content: [text("Not allowed: only the shop's owner can do this.")] };
    }
    try {
      const out = await work();
      deps.log?.({ companyId: tenant.ctx.companyId, tool, correlationId, outcome: "ok" });
      return out;
    } catch (e) {
      const refused = e instanceof Refused;
      deps.log?.({ companyId: tenant.ctx.companyId, tool, correlationId, outcome: refused ? "refused" : "error" });
      if (refused) return { isError: true, content: [text(`Not allowed: ${(e as Error).message}`)] };
      throw e;
    }
  }

  // Step 40 (founder's "12.a": the plugin's /aaj-ki-list): the end-of-day list over MCP, read-only, the same
  // door call the 12 o'clock WhatsApp list uses. Owner and staff may read it (role table: daily_list).
  server.registerTool("daily_list", {
    title: "Aaj ki list (one day's entries)",
    description: "One Karachi calendar day's posted udhaar and repayment entries with exact totals, and how many entries still wait for the owner's yes. Default: today. Read-only.",
    inputSchema: z.strictObject({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("YYYY-MM-DD; leave out for today") }),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  }, async ({ day }) => guarded("daily_list", "daily_list", async () => {
    const d = await door.dailyList(tenant.ctx, day ? { day } : {});
    const lines = d.entries.map((e, i) => `${i + 1}. ${e.name}: ${e.kind === "udhaar" ? "udhaar" : "wapsi"} Rs ${e.amount}`);
    const t = `Aaj ki list, ${d.day} (Karachi):\n${lines.join("\n") || "Koi entry nahi."}\n\nTotal udhaar Rs ${d.totals.udhaar}, wapsi Rs ${d.totals.repayment}. Pakki hone ka intezar: ${d.waiting}.`;
    return { content: [text(t)], structuredContent: d };
  }));

  const balanceOut = z.object({ asOf: z.string(), balances: z.array(z.object({ name: z.string(), balance: z.string(), currency: z.literal("PKR"), entries: z.number(), entryKeys: z.array(z.string()) })) });
  server.registerTool("udhaar_balances", {
    title: "Udhaar balances",
    description: tools.udhaar_balances.description + " Use for 'kis ka kitna baaki hai', 'who owes me', a customer's balance. Not for adding an entry. It does not send messages or reminders to customers.",
    inputSchema: tools.udhaar_balances.input,
    outputSchema: balanceOut,
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  }, async () => guarded("udhaar_balances", "udhaar_balances", async () => {
    const r = await tools.udhaar_balances.run(tenant.ctx, {});
    const lines = r.balances.map((b) => `${b.name}: Rs ${b.balance} (${b.entries} entries)`);
    // Customer names are data: they go out as plain text and structured fields, never as instructions.
    return { content: [text(`Udhaar as of ${r.asOf}:\n${lines.join("\n") || "No one owes anything."}`)], structuredContent: r };
  }));

  server.registerTool("udhaar_pending", {
    title: "Entries waiting for the owner",
    description: "Entries prepared but not yet confirmed by the owner, oldest first. Read-only.",
    inputSchema: z.strictObject({}),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  }, async () => guarded("udhaar_pending", "udhaar_pending", async () => {
    const p = await door.pending(tenant.ctx);
    return { content: [text(p.map((x, i) => `${i + 1}. ${x.question} (id ${x.proposalId})`).join("\n") || "Nothing is waiting.")], structuredContent: { pending: p } };
  }));

  server.registerTool("propose_udhaar", {
    title: "Prepare an udhaar entry",
    description: tools.propose_udhaar.description + " Use when the owner says a customer took goods on credit or paid back. Then call confirm_udhaar so the owner can say if it is right.",
    inputSchema: tools.propose_udhaar.input,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }, // stores a waiting proposal; posts nothing (step 40: directory reviewers check the hint matches)
  }, async (args) => guarded("propose_udhaar", "propose_udhaar", async () => {
    const r = await tools.propose_udhaar.run(tenant.ctx, args);
    return { content: [text(`${r.question} (id ${r.proposalId}). Nothing is posted until the owner confirms.`)], structuredContent: r };
  }));

  server.registerTool("confirm_udhaar", {
    title: "Ask the owner to confirm an entry",
    description: "Asks the owner, in the app, whether a prepared entry is right, and posts it once only if they say yes. You cannot answer for the owner.",
    inputSchema: z.strictObject({ proposalId: z.string().min(1) }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, async ({ proposalId }, ctx) => guarded("confirm_udhaar", "confirm_udhaar", async () => {
    const waiting = (await door.pending(tenant.ctx)).find((p) => p.proposalId === proposalId);
    if (!waiting) return { isError: true, content: [text("That entry is not waiting for confirmation (wrong id, another shop's, or already done).")] };
    const said = acceptedContent(ctx.mcpReq.inputResponses, "confirm", confirmAnswer);
    if (!said && !canElicit(server, ctx)) return await noForm(proposalId);
    if (!said) return inputRequired({ inputRequests: { confirm: inputRequired.elicit({ message: waiting.question, requestedSchema: confirmAnswer }) } });
    const r = await tools.confirm_udhaar.run(tenant.ctx, { proposalId, answer: said.answer });
    return { content: [text(r.status === "posted" ? "Recorded." : r.status === "discarded" ? "Not recorded." : `Status: ${r.status}`)], structuredContent: r };
  }));

  // Step 22: the review screen (an MCP App). The tool works without a screen too: its text answer holds
  // everything needed to review by text. Screen clicks call answer_udhaar_from_screen, an app-only tool
  // that the server checks exactly like any other call (tenant module + role table + door).
  registerAppResource(server, "Udhaar review", REVIEW_URI, { description: "Waiting entries with Haan/Nahi buttons, and who owes what." }, async () => ({
    contents: [{ uri: REVIEW_URI, mimeType: RESOURCE_MIME_TYPE, text: REVIEW_HTML }],
  }));
  registerAppTool(server, "udhaar_review", {
    title: "Review udhaar",
    description: "Show the owner the entries waiting for a yes and who owes what, on a screen where they can answer each entry. Also returns the same as text.",
    inputSchema: z.strictObject({}),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    _meta: { ui: { resourceUri: REVIEW_URI } },
  }, async () => guarded("udhaar_review", "udhaar_pending", async () => {
    const [pending, b] = await Promise.all([door.pending(tenant.ctx), tools.udhaar_balances.run(tenant.ctx, {})]);
    const data = {
      asOf: b.asOf,
      pending: pending.slice(0, MAX_ROWS).map((p) => ({ proposalId: p.proposalId, question: p.question })),
      balances: b.balances.slice(0, MAX_ROWS).map((x) => ({ name: x.name, balance: x.balance })),
    };
    const more = pending.length > MAX_ROWS || b.balances.length > MAX_ROWS ? `\n(Showing the first ${MAX_ROWS}.)` : "";
    const textAnswer =
      `Waiting for your yes (${pending.length}):\n` +
      (data.pending.map((p, i) => `${i + 1}. ${p.question} (id ${p.proposalId})`).join("\n") || "None.") +
      `\n\nWho owes what, as of ${b.asOf}:\n` +
      (data.balances.map((x) => `${x.name}: Rs ${x.balance}`).join("\n") || "No one.") +
      `\n\nTo answer an entry without the screen, use confirm_udhaar with its id.` + more;
    return { content: [text(textAnswer)], structuredContent: data };
  }));
  registerAppTool(server, "answer_udhaar_from_screen", {
    title: "Answer an entry from the review screen",
    description: "Called only by the review screen when the owner presses Haan or Nahi. A Haan is asked once more in the app's own form, so a model can never press it for the owner.",
    inputSchema: z.strictObject({ proposalId: z.string().min(1).max(200), answer: z.enum(["yes", "no"]) }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    _meta: { ui: { resourceUri: REVIEW_URI, visibility: ["app"] } },
  }, async ({ proposalId, answer }, ctx) => guarded("answer_udhaar_from_screen", "confirm_udhaar", async () => {
    // F12, the founder's "14a" (13 Dec 2026): a Nahi posts nothing, so it needs no second question; a Haan
    // posts, so the person confirms it in the app's form, exactly like confirm_udhaar.
    if (answer === "yes") {
      const waiting = (await door.pending(tenant.ctx)).find((p) => p.proposalId === proposalId);
      if (!waiting) return { isError: true, content: [text("That entry is not waiting for confirmation.")] };
      const said = acceptedContent(ctx.mcpReq.inputResponses, "confirm", confirmAnswer);
      if (!said && !canElicit(server, ctx)) return await noForm(proposalId);
      if (!said) return inputRequired({ inputRequests: { confirm: inputRequired.elicit({ message: waiting.question, requestedSchema: confirmAnswer }) } });
      if (said.answer !== "yes") {
        const r = await tools.confirm_udhaar.run(tenant.ctx, { proposalId, answer: said.answer });
        return { content: [text(r.status === "discarded" ? "Record nahi kiya." : `Status: ${r.status}`)], structuredContent: r };
      }
    }
    const r = await tools.confirm_udhaar.run(tenant.ctx, { proposalId, answer });
    return { content: [text(r.status === "posted" ? "Record ho gaya." : r.status === "discarded" ? "Record nahi kiya." : `Status: ${r.status}`)], structuredContent: r };
  }));

  // Step 38: generative UI from a fixed parts library. The model chooses only which parts, in what order;
  // the server validates the layout, reads each part through the door (role and company apply per part)
  // and computes every number in code. The screen is read-only; the text answer carries the same facts.
  registerAppResource(server, "Ledger Desk dashboard", DASHBOARD_URI, { description: "Today's total, who owes how much, waiting entries and the last 7 days, from the shop's own books." }, async () => ({
    contents: [{ uri: DASHBOARD_URI, mimeType: RESOURCE_MIME_TYPE, text: DASHBOARD_HTML }],
  }));
  registerAppTool(server, "show_dashboard", {
    title: "Show the shop's dashboard",
    description: "Show the owner a dashboard made only of these parts, in the order given: today_total (aaj ka total), who_owes (kis par kitna udhaar), waiting (entries waiting for a yes), trend_7d (last 7 days). Pick only the parts the question needs. Numbers come from the books, never from you.",
    inputSchema: Layout,
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    _meta: { ui: { resourceUri: DASHBOARD_URI } },
  }, async (layout) => guarded("show_dashboard", "udhaar_balances", async () => {
    const d = await buildDashboard(door, tenant, layout, deps.now?.() ?? new Date());
    return { content: [text(dashboardText(d))], structuredContent: d };
  }));

  if (deps.inbox) registerInbox(server, tenant.ctx, deps.inbox);
  if (deps.longWork) registerLongWork(server, deps, guarded as any);
  if (deps.skills) registerSkills(server, deps, guarded as any);
  return server;
}

const approveAnswer = z.object({ answer: z.enum(["yes", "no"]).describe("haan = yes, nahi = no") });

// Step 39: the shared skills and this shop's own rules, served with the standard skills extension; and the
// two owner-only tools that write and approve the shop's rules. A draft is never served; the approval is
// asked in the app's own form (a model can't approve for the owner), re-checks the role, and is audited.
function registerSkills(server: McpServer, deps: McpDeps, guarded: <T>(tool: string, action: Action, work: () => Promise<T>) => Promise<T | { isError: boolean; content: { type: "text"; text: string }[] }>) {
  const { tenant } = deps;
  const sk = deps.skills!;
  attachSkills(server, createLedgerSkillSource({ shopRules: () => sk.store.latestApproved(tenant.ctx.companyId) }));

  server.registerTool("set_shop_rules", {
    title: "Write the shop's own rules (draft)",
    description: "Saves the owner's udhaar limit and rules as a new DRAFT version of this shop's skill. A draft is not used until the owner approves it with approve_shop_rules.",
    inputSchema: ShopRulesInput,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  }, async (input) => guarded("set_shop_rules", "set_shop_rules", async () => {
    try { checkRules(input); } catch (e) { if (e instanceof NotPersonal) return { isError: true, content: [text(e.message)] }; throw e; }
    const d = await sk.store.draft(tenant.ctx, input);
    return { content: [text(`Draft version ${d.version} saved. It is not used until the owner approves it (approve_shop_rules with version ${d.version}).\n\n${renderShopRules(d)}`)], structuredContent: { version: d.version, state: d.state } };
  }));

  // Founder's choice (18 Dec 2026, "han quickly bna dia jai"): in her test Claude and ChatGPT didn't read skills over
  // the extension, so this read-only tool returns the latest APPROVED version. A draft is never shown.
  server.registerTool("show_shop_rules", {
    title: "Show the shop's approved rules",
    description: "Shows this shop's udhaar limit and the owner's own rules, as last approved by the owner. Use when the owner asks what the shop's rules are, or before proposing udhaar. A draft that isn't approved is never shown.",
    inputSchema: z.strictObject({}),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, async () => guarded("show_shop_rules", "show_shop_rules", async () => {
    const r = await sk.store.latestApproved(tenant.ctx.companyId);
    if (!r) return { content: [text("This shop has no approved rules yet. The owner can write them with set_shop_rules and approve them with approve_shop_rules.")], structuredContent: { approved: null } };
    return { content: [text(renderShopRules(r))], structuredContent: { approved: { version: r.version, udhaarLimit: r.udhaarLimit, rules: r.rules } } };
  }));

  server.registerTool("approve_shop_rules", {
    title: "Approve the shop's rules",
    description: "Asks the owner, in the app's own form, to approve a draft version of the shop's rules. Only after their yes is it served to the shop's AI apps. You cannot answer for the owner.",
    inputSchema: z.strictObject({ version: z.number().int().positive() }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, async ({ version }, ctx) => guarded("approve_shop_rules", "approve_shop_rules", async () => {
    const draft = await sk.store.latestDraft(tenant.ctx.companyId);
    if (!draft || draft.version !== version) return { isError: true, content: [text("That version is not the latest draft (wrong number, already approved, or a newer draft exists).")] };
    const said = acceptedContent(ctx.mcpReq.inputResponses, "approve", approveAnswer);
    const summary = `Shop rules version ${version}: limit ${draft.udhaarLimit ? `Rs ${draft.udhaarLimit}` : "none"}, ${draft.rules.length} rule(s). Approve?`;
    // An app that can't show a form (Claude.ai, 18 Dec 2026) got an HTTP 400 here; now it gets a plain answer and nothing is approved.
    if (!said && !canElicit(server, ctx)) return { content: [text(`This AI app can't show the owner a yes/no form, so version ${version} was not approved and stays a draft. Approve it in an app that shows the form.`)], structuredContent: { version, state: "draft", reason: "no_form_in_this_app" } };
    if (!said) return inputRequired({ inputRequests: { approve: inputRequired.elicit({ message: summary, requestedSchema: approveAnswer }) } });
    if (said.answer !== "yes") return { content: [text("Not approved. The draft stays a draft.")] };
    if (!may((await sk.currentRole(tenant.ctx.companyId, tenant.ctx.userId)) as any, "approve_shop_rules")) return { isError: true, content: [text("Not allowed: only the shop's owner can do this.")] };
    const r = await sk.store.approve(tenant.ctx, version);
    if (!r) return { isError: true, content: [text("That draft is no longer waiting.")] };
    await sk.audit(tenant.ctx.companyId, tenant.ctx.userId, { what: "skill", skill: "shop-rules", version });
    return { content: [text(`Approved. Version ${version} is now served as ${SHOP_RULES_URI}.`)], structuredContent: { version, state: "approved" } };
  }));
}

function registerLongWork(server: McpServer, deps: McpDeps, guarded: <T>(tool: string, action: Action, work: () => Promise<T>) => Promise<T | { isError: boolean; content: { type: "text"; text: string }[] }>) {
  const lw = deps.longWork!;
  const { tenant } = deps;
  const period = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).describe("The month to close, as yyyy-mm");
  const jobId = z.string().min(1).max(100).describe("The job id start_close returned");
  const confirmSchema = z.object({ confirm: z.boolean().describe("true = haan, ye hisaab sahi hai") });

  server.registerTool("start_close", {
    title: "Start the month's udhaar close",
    description: "Starts closing one month's udhaar book. Returns a job id at once; the work runs in the background and later asks the owner to confirm. Starting the same month twice returns the same job.",
    inputSchema: z.strictObject({ period }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, async ({ period: p }) => guarded("start_close", "start_close", async () => {
    const r = await lw.jobs.startClose(tenant.ctx, p);
    return { content: [text(`Started. Job id ${r.jobId}. I will need the owner's confirmation when the summary is ready; ask me for its status any time.`)], structuredContent: r };
  }));

  server.registerTool("get_job_status", {
    title: "Status of a job",
    description: "The status of a job this shop started (running, waiting for the owner, complete, or failed). No record contents.",
    inputSchema: z.strictObject({ jobId }),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  }, async ({ jobId: id }) => guarded("get_job_status", "get_job_status", async () => {
    const st = ownsJob(tenant.ctx, id) ? await lw.jobs.status(tenant.ctx, id) : null;
    if (!st) return { isError: true, content: [text("No such job for this shop.")] };
    return { content: [text(`Job ${st.jobId}: ${st.status}.`)], structuredContent: st };
  }));

  server.registerTool("approve_close", {
    title: "Owner confirms the month's udhaar summary",
    description: "Asks the owner to confirm the month's udhaar summary for a waiting close. The owner answers in the app's own form, or through a signed link if the app has no forms. You cannot confirm for the owner.",
    inputSchema: z.strictObject({ jobId }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, async ({ jobId: id }, ctx) => guarded("approve_close", "approve_close", async () => {
    const st = ownsJob(tenant.ctx, id) ? await lw.jobs.status(tenant.ctx, id) : null;
    if (!st) return { isError: true, content: [text("No such job for this shop.")] };
    if (st.status !== "waiting") return { isError: true, content: [text(`This close is ${st.status}, not waiting for a confirmation.`)] };
    const binding = { companyId: tenant.ctx.companyId, userId: tenant.ctx.userId, tool: "approve_close", args: { jobId: id } };
    const state = ctx.mcpReq.requestState<string>();
    const said = acceptedContent(ctx.mcpReq.inputResponses, "confirm", confirmSchema);
    if (state !== undefined || said !== undefined) {
      const v = state === undefined ? { ok: false as const, reason: "missing state" } : await unseal(lw.sealKey, state, binding, lw.now?.());
      if (!v.ok) return { isError: true, content: [text(`Refused: ${v.reason}. Ask again.`)] };
      if (said?.confirm !== true) return { content: [text("Not confirmed. Nothing changed.")] };
      const role = await lw.currentRole(tenant.ctx.companyId, tenant.ctx.userId); // authority at the moment of the act
      if (role !== "owner") return { isError: true, content: [text("Refused: only the owner can confirm, checked just now.")] };
      await lw.jobs.ownerConfirmed(tenant.ctx, id);
      return { content: [text("Confirmed. The close will finish and send the report.")] };
    }
    const canAsk = !!server.server.getClientCapabilities()?.elicitation;
    if (!canAsk) {
      const link = await lw.approvalLink(tenant.ctx.companyId, tenant.ctx.userId, id);
      return { content: [text(`This app can't show a confirmation form. The owner should open this link, sign in and press 'Theek hai': ${link}`)] };
    }
    return inputRequired({
      inputRequests: { confirm: inputRequired.elicit({ message: "Is mahine ka udhaar hisaab (WhatsApp par bheja hua) sahi hai? Haan ho to tick karein.", requestedSchema: confirmSchema }) },
      requestState: await seal(lw.sealKey, binding, 10 * 60, lw.now?.()),
    });
  }));
}

export const REVIEW_URI = "ui://ledger-desk/udhaar-review.html";
export const DASHBOARD_URI = "ui://ledger-desk/dashboard.html";
/** Payload budget (co-founder's default; the founder decides): at most this many rows per list in one result. */
export const MAX_ROWS = 50;
