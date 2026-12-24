// Deleting members' conversations (step 30). Each member's conversation is a Durable Object that only the
// Worker can reach, so the deletion script calls this founder-only route after the database deletion.
// It needs ADMIN_TOKEN (a secret, 32+ characters), compared in constant time. Without it the route is off.
import { z } from "zod";

const Body = z.strictObject({ companyId: z.string().regex(/^[A-Za-z0-9_-]{3,80}$/), userIds: z.array(z.string().min(1).max(80)).min(1).max(200) });
export type Forgetter = (companyId: string, userId: string) => Promise<"deleted" | "empty">;

export async function sameSecret(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

export async function forgetConversations(adminToken: string | undefined, forget: Forgetter, req: Request): Promise<Response> {
  if (!adminToken || adminToken.length < 32) return new Response("not found", { status: 404 }); // off unless configured
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (req.method !== "POST" || !(await sameSecret(given, adminToken))) return new Response("refused", { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("bad input", { status: 400 });
  const results: Record<string, string> = {};
  for (const u of parsed.data.userIds) results[u] = await forget(parsed.data.companyId, u);
  return new Response(JSON.stringify({ companyId: parsed.data.companyId, results }), { headers: { "content-type": "application/json" } });
}
