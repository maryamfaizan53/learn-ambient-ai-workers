// Step 37: a payment the founder received by hand (a JazzCash or Easypaisa transfer, until the processor's
// checkout and webhook exist). POST /admin/payment with ADMIN_TOKEN and { companyId, provider, providerRef,
// amountPkr, months }. Once per provider reference; audited as "admin_action".
import { z } from "zod";
import { sameSecret } from "../deletion/forget-route.ts";
import { looksPersonal } from "../feedback/feedback.ts";

const Body = z.strictObject({
  companyId: z.string().regex(/^[A-Za-z0-9_-]{3,80}$/),
  provider: z.enum(["jazzcash", "easypaisa", "manual"]),
  providerRef: z.string().regex(/^[A-Za-z0-9_-]{3,40}$/), // the transaction id, never a phone number
  amountPkr: z.string().regex(/^\d+(\.\d{2})?$/),
  months: z.number().int().min(1).max(12),
});
export type PaymentInput = z.infer<typeof Body>;

export async function paymentRoute(adminToken: string | undefined, record: (p: PaymentInput) => Promise<unknown>, req: Request): Promise<Response> {
  if (!adminToken || adminToken.length < 32) return new Response("not found", { status: 404 });
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (req.method !== "POST" || !(await sameSecret(given, adminToken))) return new Response("refused", { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("bad input", { status: 400 });
  if (looksPersonal(parsed.data.providerRef)) return new Response("bad input: providerRef looks like a phone number", { status: 400 });
  try { return new Response(JSON.stringify(await record(parsed.data)), { headers: { "content-type": "application/json" } }); }
  catch (e) { return new Response(`refused: ${(e as Error).message}`, { status: 400 }); }
}
