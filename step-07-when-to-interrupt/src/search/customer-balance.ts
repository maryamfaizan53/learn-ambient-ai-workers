// Step 32, the founder's rule for amounts (15 Dec 2026): a money question gets only a sure answer,
// computed from the books, or a plain "not recorded". Never a nearest guess.
import type { Door } from "../dsor/door.ts";
import type { TenantContext } from "../dsor/types.ts";
import { rupees } from "../money.ts";

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export async function customerBalance(door: Door, ctx: TenantContext, name: string) {
  const b = await door.balances(ctx);
  const found = b.balances.find((x) => norm(x.name) === norm(name));
  if (!found) return { kind: "not_recorded" as const, text: `Kitaab mein "${name}" ka naam darj nahi hai.`, asOf: b.asOf };
  return { kind: "sure" as const, text: `${found.name}: ${rupees(found.balance)} baaki (${found.entries} entries), ${b.asOf} tak.`, balance: found.balance, asOf: b.asOf };
}
