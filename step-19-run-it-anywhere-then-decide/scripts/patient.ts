// A live recording on a free plan: wait out a per-minute limit, and stop cleanly at a daily one, so the same command goes
// on tomorrow. A limit, a wrong token or a missing model says nothing about the model, so it is never kept as its answer.
import { limitOf, setupProblem } from "../src/models/qualify.ts";

export type Refusal = { kind: string; detail: string };
/** The recording can't go on now. What was answered so far is kept by the caller. */
export class Stopped extends Error {}

/** `restMs`: how long a minute's limit needs to be empty again. A call of several requests in a row (`whole`) starts after it. */
export function patient(o: { pauseMs: number; restMs?: number; sleep?: (ms: number) => Promise<void> }) {
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((d) => setTimeout(d, ms)));
  let first = true;
  return async <T>(call: () => Promise<T>, refusalOf: (r: T) => Refusal | undefined, whole = false): Promise<T> => {
    for (let waits = 0; ; waits++) {
      if (!first) await sleep(whole && !waits ? Math.max(o.pauseMs, o.restMs ?? 0) : o.pauseMs);
      first = false;
      const r = await call();
      const refusal = refusalOf(r);
      if (!refusal) return r;
      if (setupProblem(refusal)) throw new Stopped(`the account, token or model ID is not accepted: ${refusal.detail.slice(0, 200)}`);
      const limit = limitOf(refusal);
      if (!limit) return r;
      if (limit.daily) throw new Stopped(`the provider's daily limit: ${refusal.detail.slice(0, 200)}`);
      if (waits === 5) throw new Stopped(`still rate limited after ${waits} waits: ${refusal.detail.slice(0, 200)}`);
      await sleep(Math.max(limit.waitMs, o.restMs ?? 0));
    }
  };
}

/** Groq's free plan allows 10 requests a minute (console.groq.com/docs/rate-limits, 23 Dec 2026). */
export const pauseFor = (provider: string) => Number(process.env.PAUSE_MS ?? (provider === "groq-gateway" ? 6500 : 500));
/** A brief is up to 8 requests in a few seconds, close to all of that minute's 10 requests and 8,000 tokens. */
export const restFor = (provider: string) => (process.env.PAUSE_MS === undefined && provider === "groq-gateway" ? 61_000 : 0);
