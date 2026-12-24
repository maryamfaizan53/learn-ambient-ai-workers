// Step 14: what the rest of the code may ask of a company's computer, and what every one of them starts with. It starts nothing.
import type { CompanyComputer, Job } from "./company-file.ts";
import { COMPUTER_RULES } from "./rules.ts";

/** The part of Cloudflare's container that this worker uses (`ctx.container` of a Durable Object). */
export interface Box {
  readonly running: boolean;
  /** The images this Worker was deployed with, by name (wrangler.jsonc). */
  readonly images: Record<string, string>;
  start(o: { image: string; enableInternet: boolean; env: Record<string, string>; entrypoint: string[]; instance?: string }): void;
  exec(cmd: string[], o: { cwd?: string; env: Record<string, string>; user: string; stdin?: ReadableStream; stdout: "pipe"; stderr: "pipe"; signal?: AbortSignal }): Promise<{ output(): Promise<{ stdout: ArrayBuffer; stderr: ArrayBuffer; exitCode: number }> }>;
  setInactivityTimeout(ms: number): Promise<void>;
  destroy(): Promise<void>;
}

/** Cloudflare's smallest machine: 1/16 of a processor, 256 MiB of memory, 2 GB of disk. */
export const INSTANCE = "lite";
/** List prices past the included amounts (24 Dec 2026), for the machine's whole size, busy or idle: never too low. */
export const PER_SECOND_USD = 0.25 * 0.0000025 + 2 * 0.00000007 + (1 / 16) * 0.00002;
export const machineCost = (ms: number) => (Math.max(0, ms) / 1000) * PER_SECOND_USD;
export const IDLE_MS = COMPUTER_RULES.idle_minutes * 60_000;

/** No internet and no variable of ours: a key can't be read from a place it was never put. */
export const startOptions = (_file: CompanyComputer, images: Record<string, string>) => ({ image: images.workspace, enableInternet: false, env: {}, entrypoint: ["sleep", "infinity"], instance: INSTANCE });

/** The machine didn't come up. */
export class CannotStart extends Error {}
/** It was there and is gone, with its disk. The saved folder isn't. */
export class MachineLost extends Error {}
/** A limit of the company's file was reached, and the machine was stopped. */
export class OverLimit extends Error {}
/** The script itself said no: a file it can't read, a column it doesn't know. */
export class JobFailed extends Error {}

export type Machine = {
  /** Starts it if it isn't running. `fresh` means an empty disk; `left` is what an old one, stopped first, had cost. */
  open(o: { runId: string; duty: string; spendKey: string }): Promise<{ fresh: boolean; left?: { ms: number; usd: number } }>;
  put(month: string, name: string, bytes: Uint8Array): Promise<void>;
  get(month: string, name: string): Promise<Uint8Array>;
  run(month: string, job: Job): Promise<{ ms: number; said: string }>;
  /** Stops it and reports what it cost. */
  stop(why: "done" | "idle" | "limit" | "lost"): Promise<{ ms: number; usd: number } | undefined>;
  /** Stops a machine nobody has used for the idle limit. Undefined when there is none. */
  stopIfIdle(): Promise<{ ms: number; usd: number } | undefined>;
  /** When it would count as idle, for the alarm. */
  idleAt(): Promise<number | undefined>;
};
