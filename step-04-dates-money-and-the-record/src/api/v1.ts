// A small API for the slice (step 20), under /api/v1. Every route: tenant module first (person, company
// and role from the verified session, re-checked in the database), then the shared tool, which calls the
// door, which checks the role contract again. No route takes a company id: one in the URL, a header or
// the body is ignored, and an unknown field in the body is refused by the tool's strict schema.
import { Refused, type Door } from "../dsor/door.ts";
import { udhaarTools } from "../tools/udhaar.ts";
import { resolveTenant, type SessionSource } from "../tenant/tenant.ts";
import type { Authority } from "../dsor/authority.ts";
import type { LinkStore } from "../channels/whatsapp/links.ts";
import { PersonalDetails, type FeedbackStore } from "../feedback/feedback.ts";
import { may } from "../auth/roles.ts";
import { z } from "zod";
import { AuditRefused, type AuditLog } from "../audit/audit.ts";
import { exportFileName, toCsv } from "../export/csv.ts";

const ImportBody = z.strictObject({ csv: z.string().max(100_000), confirmBatch: z.string().regex(/^[0-9a-f]{16}$/).optional() });

import { ConnectRoles, type ConnectRules } from "../tenant/connect-rules.ts";

export type ApiDeps = { door: Door; sessions: SessionSource; authority: Authority; links?: LinkStore; feedback?: FeedbackStore; audit?: AuditLog; connectRules?: ConnectRules };

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export async function apiV1(deps: ApiDeps, req: Request): Promise<Response> {
  const url = new URL(req.url);
  const t = await resolveTenant(deps.sessions, deps.authority, req);
  if (!t.ok) return json(t.status, { error: t.reason });
  const { ctx, role } = t.tenant;
  const tools = udhaarTools(deps.door);
  try {
    if (req.method === "GET" && url.pathname === "/api/v1/balances") return json(200, await tools.udhaar_balances.run(ctx, {}));
    if (req.method === "GET" && url.pathname === "/api/v1/pending") {
      if (!may(role, "udhaar_pending")) return json(403, { error: "not allowed" });
      return json(200, { pending: await deps.door.pending(ctx) });
    }
    if (req.method === "POST" && url.pathname === "/api/v1/udhaar/propose") return json(200, await tools.propose_udhaar.run(ctx, await req.json()));
    if (req.method === "POST" && url.pathname === "/api/v1/udhaar/confirm") return json(200, await tools.confirm_udhaar.run(ctx, await req.json()));
    if (req.method === "POST" && url.pathname === "/api/v1/feedback" && deps.feedback) {
      if (!may(role, "send_feedback")) return json(403, { error: "not allowed" });
      await deps.feedback.add(ctx, await req.json(), role === "staff" ? "staff" : "owner");
      return json(200, { recorded: true });
    }
    if (req.method === "POST" && url.pathname === "/api/v1/import/opening-balances") return json(200, await deps.door.importOpeningBalances(ctx, ImportBody.parse(await req.json())));
    if (req.method === "POST" && url.pathname === "/api/v1/whatsapp/link-code" && deps.links) {
      if (!may(role, "link_whatsapp")) return json(403, { error: "not allowed" });
      return json(200, { code: await deps.links.issueCode(ctx), expiresInMinutes: 10, howTo: "Send 'link <code>' from your WhatsApp" });
    }
    // Step 33: the company's audit log, for its owner only (the log re-checks the role).
    if (req.method === "GET" && url.pathname === "/api/v1/audit" && deps.audit) return json(200, { entries: await deps.audit.list(ctx) });
    // Step 33: the shop's books as a CSV, for its owner (the door re-checks the role). Never without an audit entry.
    // Step 39 (founder's "11.a"): who may connect the AI-app connector. The owner reads and changes it; audited.
    if (url.pathname === "/api/v1/connect-rules" && deps.connectRules) {
      if (!may(role, "set_connect_rules")) return json(403, { error: "not allowed" });
      if (req.method === "GET") return json(200, { roles: await deps.connectRules.rolesFor(ctx.companyId) });
      if (req.method === "PUT") {
        if (!deps.audit) return json(503, { error: "unavailable" });
        const roles = z.strictObject({ roles: ConnectRoles }).parse(await req.json()).roles;
        await deps.connectRules.set(ctx.companyId, ctx.userId, roles);
        await deps.audit.record({ companyId: ctx.companyId, actor: ctx.userId }, "approval", { what: "connect_rules", roles: roles.join(",") });
        return json(200, { roles });
      }
    }
    if (req.method === "GET" && url.pathname === "/api/v1/export.csv") {
      if (!deps.audit) return json(503, { error: "export unavailable" });
      const { asOf, rows } = await deps.door.exportBooks(ctx);
      await deps.audit.record({ companyId: ctx.companyId, actor: ctx.userId }, "export", { via: "api", rows: rows.length });
      return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${exportFileName(asOf.slice(0, 10))}"`, "cache-control": "no-store" } });
    }
    return json(404, { error: "not found" });
  } catch (e) {
    if (e instanceof AuditRefused) return json(403, { error: "not allowed" });
    if (e instanceof Refused) return json(403, { error: e.message });
    if (e instanceof PersonalDetails) return json(400, { error: e.message });
    if (e instanceof SyntaxError || (e as { name?: string })?.name === "ZodError") return json(400, { error: "bad input" });
    throw e;
  }
}
