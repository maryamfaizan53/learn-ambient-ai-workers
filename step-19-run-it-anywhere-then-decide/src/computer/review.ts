// Step 14: where the accountant opens the workbook and says whether it is right. After their own sign-in, on the worker's
// own domain. Their answer is a record: it posts nothing and closes no books.
import { esc } from "../inbox/web.ts";
import type { Records } from "../records/index.ts";
import { DUTY, monthName, taskOf } from "./engine.ts";
import type { ComputerStore } from "./store.ts";

export type ReviewDeps = { store: Pick<ComputerStore, "document" | "get">; records: Pick<Records, "task" | "openReview" | "decideReview" | "closeTask" | "addInboxEntry">; now(): string };
const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-content-type-options": "nosniff" };

export async function handleClose(req: Request, d: ReviewDeps, who: { companyId: string; userId: string; role: string }): Promise<Response> {
  const url = new URL(req.url);
  const m = /^\/close\/(close-[0-9a-f]{12}-[0-9a-f]{12})(\/file)?$/.exec(url.pathname);
  if (!m) return new Response("Not found", { status: 404 });
  if (who.role !== "owner" && who.role !== "accountant") return new Response("Only the owner and the accountant can open this.", { status: 403 });
  const doc = await d.store.document(m[1]);
  const run = doc && (await d.store.get(doc.runId));
  if (!doc || !run) return new Response("Not found", { status: 404 }); // another company's workbook isn't there either
  const task = await d.records.task(who.companyId, taskOf(run.month));
  if (!task) return new Response("Not found", { status: 404 });
  if (m[2]) {
    if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
    return new Response(doc.bytes as Uint8Array<ArrayBuffer>, { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="${doc.name}"`, "cache-control": "no-store", "x-content-type-options": "nosniff" } });
  }
  const page = (body: string, status = 200) => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Close workbook</title><h1>${esc(monthName(run.month))}: the close workbook</h1>${body}</html>`, { status, headers: HEADERS });
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    if (who.role !== "accountant") return new Response("Only the accountant reviews the close.", { status: 403 });
    const said = String((await req.formData()).get("do"));
    if (said !== "right" && said !== "wrong") return new Response("Not found", { status: 404 });
    if (task.status !== "open") return page(`<p role="status">This was already reviewed.</p>`);
    await d.records.decideReview(who.companyId, who.userId, task.id, task.currentRevision, said, d.now());
    if (said === "right") await d.records.closeTask(who.companyId, task.id);
    else await d.records.addInboxEntry(who.companyId, { actionKey: `${run.key}:reviewer-says-wrong`, taskId: task.id, revision: task.currentRevision, kind: "follow-up", text: `Your accountant looked at the workbook for ${monthName(run.month)} and says something in it is wrong. I changed nothing. The books stay open until they are happy with it.`, deliverAt: d.now() }, { duty: DUTY, spendKey: task.id });
    return page(`<p role="status">${said === "right" ? "Thank you. It is recorded as right. I posted nothing: closing the books is yours." : "Thank you. It is recorded, and the owner is told that something is wrong."}</p>`);
  }
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  if (who.role === "accountant") await d.records.openReview(who.companyId, who.userId, task.id, task.currentRevision, d.now());
  const button = (v: string, t: string) => `<form method="post"><button name="do" value="${v}">${t}</button></form>`;
  return page(`${task.latest.reason.split("\n").map((l) => `<p>${esc(l)}</p>`).join("")}<p><a href="/close/${doc.id}/file">Download the workbook</a></p>${who.role === "accountant" && task.status === "open" ? button("right", "This is right") + button("wrong", "Something is wrong") : ""}`);
}
