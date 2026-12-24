// Step 13: where a person steps in. On the worker's own domain, after their own sign-in, for the owner and the accountant:
// they open the live tab, do the one step the portal asks of a person, and press Hand back. The live link is a key to an
// open session: it is made on their click, shown on this one page, and written nowhere.
import { esc } from "../inbox/web.ts";
import type { BrowserRun } from "./store.ts";

export type TakeOver = { run(id: string): Promise<BrowserRun | undefined>; takeOver(id: string, person: string): Promise<string | undefined>; handBack(id: string, person: string): Promise<BrowserRun | undefined> };
const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-content-type-options": "nosniff" };

export async function handleTakeOver(req: Request, d: TakeOver, who: { userId: string; role: string }): Promise<Response> {
  const url = new URL(req.url);
  const id = /^\/takeover\/(br-[0-9a-f]{24})$/.exec(url.pathname)?.[1];
  if (!id) return new Response("Not found", { status: 404 });
  if (who.role !== "owner" && who.role !== "accountant") return new Response("Only the owner or the accountant steps in.", { status: 403 });
  const page = (body: string, status = 200) =>
    new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>One step for you</title><h1>One step for you</h1>${body}</html>`, { status, headers: HEADERS });
  let r = await d.run(id);
  if (!r) return new Response("Not found", { status: 404 }); // another company's run isn't there either
  const button = (to: string, text: string) => `<form method="post" action="/takeover/${id}"><input type="hidden" name="do" value="${to}"><button>${text}</button></form>`;
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    const what = String((await req.formData()).get("do"));
    if (what === "take") {
      const live = await d.takeOver(id, who.userId);
      if (live && /^https:\/\//.test(live)) return page(`<p>The portal says: ${esc(r.reason ?? "a person is needed")}.</p><p><a href="${esc(live)}" target="_blank" rel="noopener noreferrer">Open the portal's page</a></p><p>Do only that step. Never type your password for me anywhere else. Don't share this link: it opens the page you see.</p>${button("back", "Hand back")}`);
    } else if (what === "back") r = (await d.handBack(id, who.userId)) ?? (await d.run(id))!;
    else return new Response("Not found", { status: 404 });
    r = (await d.run(id))!;
  } else if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  if (r.status === "waiting") return page(`<p>${esc(r.reason ?? "")}</p><p>I wait until ${esc(r.waitUntil!)}, then stop.</p>${button("take", "Take over")}`);
  return page(`<p role="status">${r.status === "done" ? "Done. Thank you; nothing more is needed." : r.status === "running" ? "I have the browser back and am finishing. Your inbox will say how it ended." : `This is closed: ${esc(r.reason ?? "it stopped")}.`}</p>`);
}
