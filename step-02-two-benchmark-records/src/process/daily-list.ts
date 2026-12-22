// The end-of-day list (founder, 15 Dec 2026: "list 12 bje jay", then "12.30 ka time sahi hai", because the
// shops close at 12). At 12:30 AM Karachi the Cron builds each
// shop's list for the day that just ended and queues it in owner_messages, once per shop and day (the key).
// Nothing is sent from here: until the Meta app exists (debt D4) the founder sends queued messages by hand
// (`npm run summaries`), to the owner and staff she chooses. Running it twice queues one message.
import type { Door } from "../dsor/door.ts";
import type { TenantContext } from "../dsor/types.ts";
import { formatDailyList } from "../udhaar/daily-list.ts";
import { z } from "zod";
import { sameSecret } from "../deletion/forget-route.ts";

export type DailyListDeps = { door: Door; notify(ctx: TenantContext, key: string, text: string): Promise<void> };

export const dailyListKey = (companyId: string, day: string) => `company-${companyId}-dailylist-${day}`;

/** The day a 12:30 AM run lists: the Karachi date one hour before it fired (the day that just ended, midnight to midnight). */
export const listDayFor = (firedAt: Date) => new Date(firedAt.getTime() + 5 * 3600 * 1000 - 3600 * 1000).toISOString().slice(0, 10);

export async function runDailyList(deps: DailyListDeps, p: { companyId: string; day: string }) {
  const system: TenantContext = { companyId: p.companyId, userId: "system:dailylist" };
  const list = await deps.door.dailyList(system, { day: p.day });
  await deps.notify(system, dailyListKey(p.companyId, p.day), formatDailyList(list));
  return { status: "queued" as const, entries: list.entries.length };
}

/**
 * Founder-only route to run the list now (to test on staging, or if a night's run was missed):
 * POST /admin/daily-list with ADMIN_TOKEN and {"day": "YYYY-MM-DD", "companyId"?: "..."}. Without companyId it
 * runs for every shop. Queues only (one message per shop and day); returns how many entries each list holds.
 */

const Body = z.strictObject({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), companyId: z.string().regex(/^[A-Za-z0-9_-]{3,80}$/).optional() });

export async function dailyListRoute(
  adminToken: string | undefined,
  run: (companyId: string, day: string) => Promise<{ entries: number }>,
  shops: () => Promise<string[]>,
  req: Request,
): Promise<Response> {
  if (!adminToken || adminToken.length < 32) return new Response("not found", { status: 404 }); // off unless configured
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (req.method !== "POST" || !(await sameSecret(given, adminToken))) return new Response("refused", { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("bad input", { status: 400 });
  const ids = parsed.data.companyId ? [parsed.data.companyId] : await shops();
  const results: Record<string, number> = {};
  for (const id of ids) results[id] = (await run(id, parsed.data.day)).entries;
  return new Response(JSON.stringify({ day: parsed.data.day, queued: results }), { headers: { "content-type": "application/json" } });
}
