// Step 14: the only file that starts a computer (scripts/check-architecture.sh). One machine per company, held by that
// company's own Durable Object. It starts for a run and stops after it, or after fifteen idle minutes; what it cost is
// reported however it ended. It gives no shell: the commands below are all there are, and a file name is an argument,
// never part of a command.
import type { Meter } from "../identity/spending.ts";
import { SpendingStop } from "../identity/spending.ts";
import type { CompanyComputer } from "./company-file.ts";
import { pathOf } from "./folder.ts";
import { CannotStart, IDLE_MS, JobFailed, machineCost, MachineLost, OverLimit, startOptions, type Box, type Machine } from "./machine-options.ts";

type Open = { runId: string; spend: string; from: number; used: number };
export type MachineStorage = { get<T>(k: string): Promise<T | undefined>; put<T>(k: string, v: T): Promise<void>; delete(k: string): Promise<unknown> };
const KEY = "computer";

export function computerMachine(d: { box: Box; storage: MachineStorage; file: CompanyComputer; meter?: Meter; now(): number; readyMs?: number }): Machine {
  const run = async (cmd: string[], o: { user?: string; stdin?: Uint8Array; seconds: number }) => {
    const signal = AbortSignal.timeout(o.seconds * 1000);
    const late = new Promise<never>((_, no) => signal.addEventListener("abort", () => no(new OverLimit(`a job ran past its limit of ${o.seconds} seconds`)), { once: true }));
    late.catch(() => {});
    try {
      const p = await Promise.race([d.box.exec(cmd, { cwd: "/", env: {}, user: o.user ?? "node", stdout: "pipe", stderr: "pipe", signal, ...(o.stdin ? { stdin: new Blob([o.stdin as Uint8Array<ArrayBuffer>]).stream() as unknown as ReadableStream } : {}) }), late]);
      return await Promise.race([p.output(), late]);
    } catch (e) {
      if (e instanceof OverLimit) throw e;
      throw new MachineLost("the computer stopped answering");
    }
  };
  const text = (b: ArrayBuffer) => new TextDecoder().decode(b.slice(0, 20_000)).trim();
  /** Every use: is it still there, and within its time? */
  async function touch(): Promise<Open> {
    const o = await d.storage.get<Open>(KEY);
    if (!o || !d.box.running) throw new MachineLost("the computer isn't running");
    if (d.now() - o.from > d.file.limits.run_minutes * 60_000) { await m.stop("limit"); throw new OverLimit(`the computer ran past its limit of ${d.file.limits.run_minutes} minutes`); }
    await d.storage.put(KEY, { ...o, used: d.now() });
    return o;
  }
  const m: Machine = {
    async open({ runId, duty, spendKey }) {
      const old = await d.storage.get<Open>(KEY);
      if (old && d.box.running && old.runId === runId && d.now() - old.from < d.file.limits.run_minutes * 60_000) { await touch(); return { fresh: false }; }
      // Another run's machine is never reused: its files aren't this run's. Nor is an old one, left when a worker died.
      const left = old || d.box.running ? await m.stop("lost") : undefined;
      const spend = `computer:${runId}:${crypto.randomUUID()}`;
      // The most it can cost is one run and one idle wait. No room for that, no machine.
      if (d.meter) {
        const room = await d.meter.reserve({ id: spend, companyId: d.file.orgId, duty, spendKey, kind: "service", service: "sandbox", maxUsd: machineCost(d.file.limits.run_minutes * 60_000 + IDLE_MS) });
        if (!room.ok) throw new SpendingStop(room.stop);
      }
      await d.storage.put(KEY, { runId, spend, from: d.now(), used: d.now() } satisfies Open);
      try {
        d.box.start(startOptions(d.file, d.box.images));
        await d.box.setInactivityTimeout(IDLE_MS);
        const r = await run(["true"], { seconds: (d.readyMs ?? 60_000) / 1000 });
        if (r.exitCode !== 0) throw new Error("not ready");
      } catch {
        await m.stop("lost");
        throw new CannotStart("the computer didn't start");
      }
      return { fresh: true, ...(left ? { left } : {}) };
    },
    async put(month, name, bytes) {
      await touch();
      const path = pathOf(month, name);
      const r = await run(["sh", "-c", 'mkdir -p "$1/in" "$1/out" && cat > "$2"', "sh", `/work/${month}`, path], { stdin: bytes, seconds: 30 });
      if (r.exitCode !== 0) throw new MachineLost(`I couldn't write ${name}`);
    },
    async get(month, name) {
      await touch();
      const max = d.file.limits.output_bytes;
      const r = await run(["head", "-c", String(max + 1), pathOf(month, name)], { seconds: 30 });
      if (r.exitCode !== 0) throw new JobFailed(`there is no file ${name}`);
      if (r.stdout.byteLength > max) throw new OverLimit(`${name} is larger than ${max} bytes`);
      return new Uint8Array(r.stdout);
    },
    async run(month, job) {
      await touch();
      const from = d.now();
      let r;
      try {
        r = await run(["node", `/opt/jobs/${job}.ts`, `/work/${month}`], { seconds: d.file.limits.job_seconds });
      } catch (e) {
        if (e instanceof OverLimit) await m.stop("limit");
        throw e;
      }
      if (!d.box.running) throw new MachineLost("the computer stopped during the job");
      if (r.exitCode !== 0) throw new JobFailed(/Error: ([^\n]+)/.exec(text(r.stderr))?.[1].slice(0, 300) ?? "the script ended with an error");
      return { ms: d.now() - from, said: text(r.stdout).slice(0, 400) };
    },
    async stop() {
      const o = await d.storage.get<Open>(KEY);
      if (d.box.running) await d.box.destroy().catch(() => {});
      if (!o) return undefined;
      // A machine whose worker died was stopped by its own idle limit, so it never cost more than that.
      const ms = Math.min(d.now(), o.used + IDLE_MS) - o.from;
      await d.meter?.settle(d.file.orgId, o.spend, machineCost(ms));
      await d.storage.delete(KEY);
      return { ms, usd: machineCost(ms) };
    },
    async stopIfIdle() {
      const at = await m.idleAt();
      return at !== undefined && at <= d.now() ? m.stop("idle") : undefined;
    },
    async idleAt() {
      const o = await d.storage.get<Open>(KEY);
      return o && o.used + IDLE_MS;
    },
  };
  return m;
}
