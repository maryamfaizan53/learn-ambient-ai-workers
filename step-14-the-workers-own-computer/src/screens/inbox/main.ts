// Step 8: the inbox screen inside the host's sandboxed frame (Claude, ChatGPT or another MCP Apps host). Standard MCP
// Apps API only. Every click is a call to our own server, which decides as the signed-in person, in their company.
import { App, applyDocumentTheme, applyHostStyleVariables } from "@modelcontextprotocol/ext-apps";
import { renderInbox, type Act, type InboxScreen } from "./view.ts";

const app = new App({ name: "Ledger Desk inbox", version: "0.1.0" });
const root = document.getElementById("app")!;
const status = document.getElementById("status")!;

/** The screen's data, with the approval hashes the host passed beside it. */
const screenOf = (r: any): InboxScreen => ({ ...r.structuredContent, approve: r._meta?.["ledger-desk/approve"] });

function show(data: InboxScreen) {
  renderInbox(document, root, data, async (a: Act) => {
    status.textContent = "...";
    const r: any = await app.callServerTool({ name: "inbox_act", arguments: a });
    status.textContent = a.action === "open" ? "" : r?.content?.[0]?.text ?? "";
    if (r?.structuredContent?.list) show(screenOf(r));
  });
}

app.ontoolresult = (p: any) => { if (p?.structuredContent?.list) show(screenOf(p)); };
app.onhostcontextchanged = (ctx: any) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};
await app.connect();
const ctx: any = app.getHostContext();
if (ctx?.theme) applyDocumentTheme(ctx.theme);
if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
