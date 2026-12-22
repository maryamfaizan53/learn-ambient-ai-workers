// Step 43: the founder reviews passed lessons, ADMIN_TOKEN only (off unless configured). Approving writes the lesson
// into that shop's memory; nothing reaches memory without this step. Each decision is audited in the shop's log.
//   POST /admin/lessons {"action":"list","companyId":"...","state":"passed"}
//   POST /admin/lessons {"action":"approve"|"reject","companyId":"...","id":"lesson-2026-12-21-1"}
//   POST /admin/lessons {"action":"run","companyId":"...","day":"2026-12-21"}   -> one learning run now
// Step 44, the shop's name-rules releases:
//   {"action":"releases","companyId":"..."}                 -> every release with its manifest and state
//   {"action":"canary","companyId":"...","version":2}       -> start the canary on about one assignment in ten
//   {"action":"check" | "promote","companyId":"..."}         -> compare canary with current; promote when ready
//   {"action":"rollback","companyId":"...","reason":"..."}  -> manual rollback in one command
//   {"action":"resume","companyId":"..."}                   -> learning again after the "three empty runs" stop
import { z } from "zod";
import { sameSecret } from "../deletion/forget-route.ts";
import type { LearningStore } from "./learning.ts";
import type { ReleaseStore } from "./release.ts";

const Body = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("list"), companyId: z.string().min(1).max(80), state: z.enum(["proposed", "passed", "failed", "needs_expert", "approved", "rejected"]).optional() }),
  z.strictObject({ action: z.enum(["approve", "reject"]), companyId: z.string().min(1).max(80), id: z.string().regex(/^lesson-\d{4}-\d{2}-\d{2}-\d+$/) }),
  z.strictObject({ action: z.literal("run"), companyId: z.string().min(1).max(80), day: z.iso.date() }),
  z.strictObject({ action: z.enum(["releases", "check", "promote", "resume"]), companyId: z.string().min(1).max(80) }),
  z.strictObject({ action: z.literal("canary"), companyId: z.string().min(1).max(80), version: z.number().int().positive() }),
  z.strictObject({ action: z.literal("rollback"), companyId: z.string().min(1).max(80), reason: z.string().min(3).max(200) }),
]);

export type LessonsDeps = {
  store: () => LearningStore;
  audit: (companyId: string, detail: Record<string, string>) => Promise<void>;
  runNow: (companyId: string, day: string) => Promise<unknown>;
  releases?: () => ReleaseStore;
  today?: () => string;
};

export async function lessonsRoute(adminToken: string | undefined, deps: LessonsDeps, req: Request): Promise<Response> {
  if (!adminToken || adminToken.length < 32) return new Response("not found", { status: 404 });
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (req.method !== "POST" || !(await sameSecret(given, adminToken))) return new Response("refused", { status: 401 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return new Response("bad input", { status: 400 });
  const ctx = { companyId: b.data.companyId, userId: "founder:admin" };
  switch (b.data.action) {
    case "list": return Response.json(await deps.store().candidates(ctx, b.data.state));
    case "run": return Response.json(await deps.runNow(b.data.companyId, b.data.day));
    case "releases": case "check": case "promote": case "resume": case "canary": case "rollback": {
      if (!deps.releases) return new Response("not configured", { status: 404 });
      const rs = deps.releases();
      const d = b.data;
      let out: unknown;
      if (d.action === "releases") out = await rs.list(ctx);
      else if (d.action === "check") out = await rs.checkCanary(ctx);
      else if (d.action === "promote") out = { status: await rs.promote(ctx) };
      else if (d.action === "canary") out = { status: await rs.startCanary(ctx, d.version) };
      else if (d.action === "rollback") out = await rs.rollback(ctx, d.reason);
      else { await rs.recordRun(ctx, { day: (deps.today ?? (() => new Date().toISOString().slice(0, 10)))(), proposed: 0, passed: 0, costUsd: 0, stopped: "resumed by the founder" }); out = { status: "resumed" }; }
      if (d.action !== "releases" && d.action !== "check") await deps.audit(d.companyId, { what: "name_release", decision: d.action });
      return Response.json(out);
    }
    default: {
      const r = await deps.store().decide(ctx, b.data.id, b.data.action, "founder:admin");
      if (r.status === "approved" || r.status === "rejected") await deps.audit(b.data.companyId, { what: "lesson", id: b.data.id, decision: r.status });
      return Response.json(r);
    }
  }
}
