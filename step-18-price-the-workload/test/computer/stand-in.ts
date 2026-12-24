// Step 14's stand-in computer. There is no container in a test, so this runs the same commands on a temporary folder: the
// real scripts in computer/jobs/, with a cleared environment, in a Node that may read and write that folder alone. Its
// network is cut by no-network.mjs. What it can't show is Cloudflare's own isolation: scripts/computer-live.ts is for that.
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Bucket } from "../../src/computer/folder.ts";
import type { Box } from "../../src/computer/machine-options.ts";

const JOBS = fileURLToPath(new URL("../../computer/jobs/", import.meta.url));
const NO_NETWORK = new URL("./no-network.mjs", import.meta.url).href;

/** One company's machine. Its disk is new at every start and gone at every stop. */
export function standInBox(clock: { t: number }) {
  let disk: string | undefined;
  const starts: Parameters<Box["start"]>[0][] = [];
  const commands: { cmd: string[]; env: Record<string, string>; user: string }[] = [];
  const idle: number[] = [];
  /** What goes wrong: `refuse` = it doesn't come up; `dieAt` = it dies at that many commands from now; `jobs` = other scripts. */
  const fault: { refuse?: boolean; dieAt?: number; hang?: boolean; jobs?: Record<string, string> } = {};
  /** How long each job takes on the simulated clock. */
  const took = { ms: 20_000 };
  const gone = () => { if (disk) rmSync(disk, { recursive: true, force: true }); disk = undefined; };
  const local = (p: string) => (p.startsWith("/work") ? join(disk!, "work", p.slice(5)) : p.startsWith("/opt/jobs") ? join(disk!, "jobs", p.slice(9)) : p);
  const out = (stdout: Uint8Array | string, exitCode = 0, stderr = "") => {
    const b = (x: Uint8Array | string) => { const u = typeof x === "string" ? new TextEncoder().encode(x) : new Uint8Array(x); return u.buffer as ArrayBuffer; };
    return { output: async () => ({ stdout: b(stdout), stderr: b(stderr), exitCode }) };
  };
  const box: Box = {
    get running() { return !!disk; },
    images: { workspace: "stand-in" },
    start(o) {
      starts.push(o);
      if (fault.refuse) return;
      gone();
      disk = realpathSync(mkdtempSync(join(tmpdir(), "worker-computer-")));
      mkdirSync(join(disk, "work"));
      cpSync(JOBS, join(disk, "jobs"), { recursive: true });
      writeFileSync(join(disk, "jobs", "package.json"), '{"type":"module"}');
      for (const [name, text] of Object.entries(fault.jobs ?? {})) writeFileSync(join(disk, "jobs", name), text);
    },
    async setInactivityTimeout(ms) { idle.push(ms); },
    async destroy() { gone(); },
    async exec(cmd, o) {
      if (!disk) throw new Error("not running");
      commands.push({ cmd, env: o.env, user: o.user });
      if (fault.dieAt !== undefined && fault.dieAt-- === 0) { fault.dieAt = undefined; gone(); throw new Error("the container exited"); }
      if (cmd[0] === "true") return out("");
      if (cmd[0] === "sh") {
        const [, , , , dir, path] = cmd;
        for (const x of ["in", "out"]) mkdirSync(join(local(dir), x), { recursive: true });
        writeFileSync(local(path), new Uint8Array(await new Response(o.stdin as never).arrayBuffer()));
        return out("");
      }
      if (cmd[0] === "head") return existsSync(local(cmd[3])) ? out(readFileSync(local(cmd[3])).subarray(0, Number(cmd[2]))) : out("", 1, "no such file");
      if (cmd[0] !== "node") return out("", 127, "not found");
      if (fault.hang) return { output: () => new Promise(() => {}) };
      const home = disk;
      const r = await new Promise<{ code: number; out: Buffer; err: Buffer }>((yes) => {
        const p = spawn(process.execPath, ["--permission", `--allow-fs-read=${home}`, `--allow-fs-read=${dirname(fileURLToPath(NO_NETWORK))}`, `--allow-fs-write=${join(home, "work")}`, "--disable-warning=ExperimentalWarning", "--disable-warning=SecurityWarning", "--import", NO_NETWORK, local(cmd[1]), local(cmd[2])], { cwd: home, env: { ...o.env } });
        const a: Buffer[] = [], b: Buffer[] = [];
        p.stdout.on("data", (x) => a.push(x));
        p.stderr.on("data", (x) => b.push(x));
        p.on("close", (code) => yes({ code: code ?? 1, out: Buffer.concat(a), err: Buffer.concat(b) }));
      });
      clock.t += took.ms;
      return out(r.out, r.code, r.err.toString());
    },
  };
  return { box, starts, commands, idle, fault, took, files: () => (disk ? readdirSync(join(disk, "work"), { recursive: true }).map(String) : []), kill: gone };
}
export type StandInBox = ReturnType<typeof standInBox>;

export function memoryBucket(): Bucket & { objects: Map<string, { bytes: Uint8Array; meta: Record<string, string> }> } {
  const objects = new Map<string, { bytes: Uint8Array; meta: Record<string, string> }>();
  return {
    objects,
    async put(k, v, o) { objects.set(k, { bytes: v.slice(), meta: o.customMetadata }); },
    async get(k) { const x = objects.get(k); return x ? { arrayBuffer: async () => x.bytes.slice().buffer as ArrayBuffer } : null; },
    async list({ prefix }) { return { objects: [...objects].filter(([k]) => k.startsWith(prefix)).map(([key, v]) => ({ key, customMetadata: v.meta })), truncated: false }; },
    async delete(keys) { for (const k of keys) objects.delete(k); },
  };
}
export function memoryStorage() {
  const m = new Map<string, unknown>();
  return { get: async <T,>(k: string) => m.get(k) as T | undefined, put: async <T,>(k: string, v: T) => { m.set(k, structuredClone(v)); }, delete: async (k: string) => m.delete(k) };
}
