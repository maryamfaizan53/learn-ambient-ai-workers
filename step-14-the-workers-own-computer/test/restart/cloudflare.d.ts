// The two runtime modules the restart test uses, typed here so these files check beside the Node tests.
declare module "cloudflare:workers" {
  export class DurableObject<E = unknown> {
    constructor(ctx: unknown, env: E);
    protected ctx: unknown;
    protected env: E;
  }
}
declare module "cloudflare:test" {
  export const env: unknown;
  /** Stops every Durable Object; stored data stays, memory and running requests are gone. */
  export function abortAllDurableObjects(): Promise<void>;
}
