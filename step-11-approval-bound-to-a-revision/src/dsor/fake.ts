// In-memory adapter for tests. Same contract as native-neon (test/contract/).
import { fromPaisa, toPaisa } from "../money.ts";
import { randomUUID } from "node:crypto";
import type { Customer, Movement, OutboxEvent, TenantContext, UdhaarPort } from "./types.ts";
import { inRange } from "./types.ts";

export function createFakeUdhaarPort(): UdhaarPort {
  const customers = new Map<string, Customer[]>();
  const movements = new Map<string, Movement[]>();
  const outbox = new Map<string, (OutboxEvent & { sent: boolean })[]>();
  let next = 1;
  const of = <T>(m: Map<string, T[]>, c: string) => m.get(c) ?? (m.set(c, []), m.get(c)!);

  return {
    async listCustomers(ctx: TenantContext) {
      return of(customers, ctx.companyId).map((c) => ({ ...c }));
    },
    async addCustomer(ctx, name) {
      const c = { id: `cust-${next++}`, name };
      of(customers, ctx.companyId).push(c);
      return { ...c };
    },
    async postMovement(ctx, m) {
      if (!of(customers, ctx.companyId).some((c) => c.id === m.customerId)) throw new Error("customer not found in this company");
      const list = of(movements, ctx.companyId);
      if (list.some((x) => x.key === m.key)) return { status: "duplicate" };
      const stored = { ...m, amount: fromPaisa(toPaisa(m.amount)) };
      list.push(stored);
      of(outbox, ctx.companyId).push({ eventId: randomUUID(), type: "udhaar.movement_posted", payload: { ...stored }, sent: false }); // same step as the change
      return { status: "posted" };
    },
    async listMovements(ctx, range) {
      return of(movements, ctx.companyId).filter((m) => inRange(m.at, range)).map((m) => ({ ...m }));
    },
    async unsentEvents(ctx) {
      return of(outbox, ctx.companyId).filter((e) => !e.sent).map(({ sent: _s, ...e }) => structuredClone(e));
    },
    async markSent(ctx, ids) {
      for (const e of of(outbox, ctx.companyId)) if (ids.includes(e.eventId)) e.sent = true;
    },
  };
}
