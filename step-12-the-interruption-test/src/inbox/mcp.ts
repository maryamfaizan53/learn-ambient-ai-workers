// Step 8: the inbox in Claude and ChatGPT, as an MCP App. The person, company and role come from the verified sign-in
// (the tenant module made `tenant`) and the role is re-read from the database on every call; no tool takes a company,
// a user or a role as input. The screen's clicks call inbox_act, an app-only tool checked exactly like any other call.
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { INBOX_HTML } from "../screens/inbox.generated.ts";
import type { TenantContext } from "../dsor/types.ts";
import { itemText, itemView, lastBrief, workList, type InboxDeps, type Viewer } from "./inbox.ts";
import { approveItem, confirmChange, decide, disconnectSource, editDraft, narrowDuty, pauseDuty, type ActionResult } from "./actions.ts";
import { SOURCES } from "../duties/schema.ts";
import type { InboxRole } from "./views.ts";
import { tell, type Today } from "../identity/today.ts";

export const INBOX_URI = "ui://ledger-desk/inbox.html";
/** Where a tool result carries the approval hashes: for the screen, never in the text or structured content a model reads. */
export const APPROVE_META = "ledger-desk/approve";
export type InboxMcp = { deps: InboxDeps; roleOf(companyId: string, userId: string): Promise<InboxRole | undefined>; /** Step 10 */ today?(companyId: string): Promise<Today | undefined> };

const text = (t: string) => ({ type: "text" as const, text: t });
const id = z.string().min(1).max(200);
export const InboxAct = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("open"), taskId: id }),
  z.strictObject({ action: z.literal("decide"), taskId: id, revision: z.number().int().min(1), choice: id }),
  z.strictObject({ action: z.literal("approve"), taskId: id, revision: z.number().int().min(1), choice: id, hashes: z.array(z.string().regex(/^[0-9a-f]{64}$/)).min(1).max(5) }),
  z.strictObject({ action: z.literal("edit-draft"), taskId: id, draftId: id, body: z.string().min(1).max(2000) }),
  z.strictObject({ action: z.literal("pause"), taskId: id, dutyId: id }),
  z.strictObject({ action: z.literal("narrow"), taskId: id, dutyId: id, minAmountPkr: z.number().int().min(0) }),
  z.strictObject({ action: z.literal("disconnect"), taskId: id, dutyId: id, source: z.enum(SOURCES) }),
  z.strictObject({ action: z.literal("confirm"), taskId: id, dutyId: id, version: z.number().int().min(1) }),
]);

export function registerInbox(server: McpServer, ctx: TenantContext, inbox: InboxMcp) {
  const viewer = async (): Promise<Viewer | undefined> => {
    const role = await inbox.roleOf(ctx.companyId, ctx.userId); // fresh from the database, every call
    return role ? { companyId: ctx.companyId, userId: ctx.userId, role } : undefined;
  };
  const notMember = { isError: true, content: [text("Not allowed: you are not a member of this company.")] };
  const screen = async (who: Viewer, taskId?: string) => {
    const list = await workList(inbox.deps, who);
    const v = taskId ? await itemView(inbox.deps, who, taskId) : undefined;
    const last = await lastBrief(inbox.deps, who), brief = last ? { brief: last } : {};
    if (!v) return { data: { list, item: null, ...brief }, meta: {} };
    // The hashes an approval needs go in _meta, which the host gives to the screen and not to the model.
    const { approve, ...item } = v;
    return { data: { list, item, ...brief }, meta: approve ? { _meta: { [APPROVE_META]: approve } } : {} };
  };
  const listText = (l: Awaited<ReturnType<typeof workList>>) => l.map((x) => `- [${x.state}] ${x.headline}${x.kind === "task" ? ` (open with inbox_item, id ${x.id})` : ""}`).join("\n") || "Nothing is running or waiting.";

  registerAppResource(server, "Ledger Desk inbox", INBOX_URI, { description: "What the worker is doing for you: running, waiting, done or blocked; each item with its sources, draft, decision and history." }, async () => ({
    contents: [{ uri: INBOX_URI, mimeType: RESOURCE_MIME_TYPE, text: INBOX_HTML }],
  }));
  registerAppTool(server, "inbox", {
    title: "What needs me",
    description: "Show the signed-in person their work list: what the worker is running, what waits for their decision, what is blocked and what is done. Also returns the same as text.",
    inputSchema: z.strictObject({}),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    _meta: { ui: { resourceUri: INBOX_URI } },
  }, async () => {
    const who = await viewer();
    if (!who) return notMember;
    const s = await screen(who);
    return { content: [text(listText(s.data.list) + (s.data.brief ? `\n\nThe last brief:\n${s.data.brief.text}` : ""))], structuredContent: s.data };
  });
  registerAppTool(server, "inbox_item", {
    title: "Open an inbox item",
    description: "Open one item of the person's inbox: the whole calculation, its sources and the reason, then the drafted reply, the decision it needs and the history. Shows only what the person's role may see.",
    inputSchema: z.strictObject({ taskId: id }),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    _meta: { ui: { resourceUri: INBOX_URI } },
  }, async ({ taskId }) => {
    const who = await viewer();
    if (!who) return notMember;
    const s = await screen(who, taskId);
    if (!s.data.item) return { isError: true, content: [text("No such item in your inbox.")] };
    return { content: [text(itemText(s.data.item))], structuredContent: s.data, ...s.meta };
  });
  // Step 10: "What did you do today?" The answer is written by code from the activity records, never from memory.
  if (inbox.today) {
    const read = inbox.today;
    server.registerTool("worker_activity", {
      title: "What did you do today?",
      description: "What the company's bookkeeping worker did today, with each action's duty, task and cost, read from its activity records. For the owner and the accountant.",
      inputSchema: z.strictObject({}),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    }, async () => {
      const who = await viewer();
      if (!who) return notMember;
      if (who.role === "viewer") return { isError: true, content: [text("Only the owner and the accountant can read this.")] };
      const t = await read(who.companyId);
      return { content: [text(t ? tell(t) : "The worker has no identity at this company yet.")] };
    });
  }
  registerAppTool(server, "inbox_act", {
    title: "Act from the inbox screen",
    description: "Called only by the inbox screen when the person clicks. Approves exactly what the screen showed (only the screen has what an approval needs), records a choice, saves an edited draft, or pauses, narrows or disconnects a source from a duty (the last two apply only after their yes), as the person who clicked.",
    inputSchema: InboxAct,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    _meta: { ui: { resourceUri: INBOX_URI, visibility: ["app"] } },
  }, async (a) => {
    const who = await viewer();
    if (!who) return notMember;
    const r: ActionResult =
      a.action === "open" ? { ok: true as const, say: "" } :
      a.action === "decide" ? await decide(inbox.deps, who, a.taskId, a.revision, a.choice) :
      a.action === "approve" ? await approveItem(inbox.deps, who, a.taskId, a.revision, a.choice, a.hashes) :
      a.action === "edit-draft" ? await editDraft(inbox.deps, who, a.taskId, a.draftId, a.body) :
      a.action === "narrow" ? await narrowDuty(inbox.deps, who, a.dutyId, { min_amount_pkr: a.minAmountPkr }) :
      a.action === "disconnect" ? await disconnectSource(inbox.deps, who, a.dutyId, a.source) :
      a.action === "confirm" ? await confirmChange(inbox.deps, who, a.dutyId, a.version) :
      await pauseDuty(inbox.deps, who, a.dutyId);
    const now = await screen(who, a.taskId);
    const s = { ...now.data, ...(r.ok && r.pending ? { pending: r.pending } : {}) };
    return { ...(r.ok ? {} : { isError: true }), content: [text(r.say || (s.item ? itemText(s.item) : listText(s.list)))], structuredContent: s, ...now.meta };
  });
}
