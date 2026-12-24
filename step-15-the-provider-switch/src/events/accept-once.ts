// A consumer that accepts each event once, however often the queue delivers it.
// The handler runs, and the event is marked done only when the handler succeeds; a failure is redelivered.
import type { TenantContext } from "../dsor/types.ts";

export interface AcceptOnce {
  handle(ctx: TenantContext, consumer: string, eventId: string, handler: () => Promise<void>): Promise<"handled" | "already_done">;
}

export function createMemoryAcceptOnce(): AcceptOnce {
  const done = new Set<string>();
  return {
    async handle(ctx, consumer, eventId, handler) {
      const k = `${ctx.companyId}|${consumer}|${eventId}`;
      if (done.has(k)) return "already_done";
      await handler();
      done.add(k);
      return "handled";
    },
  };
}
